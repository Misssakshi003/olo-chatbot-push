'use client';

import { useRef, useState } from 'react';
import type { UploadedFile } from '@/lib/types';

type Props = {
  files: UploadedFile[];
  onFilesChange: (files: UploadedFile[]) => void;
  disabled?: boolean;
};

const MAX_SIZE = 20 * 1024 * 1024; // 20MB

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;

  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean)
      .join(' ');
    pages.push(pageText);
  }
  return pages.join('\n\n');
}

export default function FileUpload({ files, onFilesChange, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);

  async function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    const next: UploadedFile[] = [...files];

    setProcessing(true);
    try {
      for (const file of selected) {
        if (file.size > MAX_SIZE) {
          alert(`${file.name} is too large (max 20MB).`);
          continue;
        }

        const isPdf = file.type === 'application/pdf';
        const isImage = file.type.startsWith('image/');
        if (!isPdf && !isImage) {
          alert(`${file.name}: only PDFs and images supported.`);
          continue;
        }

        if (isPdf) {
          try {
            const extractedText = await extractPdfText(file);
            if (!extractedText.trim()) {
              alert(
                `${file.name} appears to be an image-based or scanned PDF with no extractable text.`,
              );
              continue;
            }
            next.push({ name: file.name, kind: 'pdf', extractedText });
          } catch (err) {
            console.error('PDF extraction failed:', err);
            alert(`Failed to parse ${file.name}. It may be password-protected or corrupted.`);
            continue;
          }
        } else {
          const data = await fileToBase64(file);
          next.push({ name: file.name, kind: 'image', mediaType: file.type, data });
        }
      }
      onFilesChange(next);
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function remove(idx: number) {
    onFilesChange(files.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={() => inputRef.current?.click()}
          disabled={disabled || processing}
          className="flex items-center gap-2 font-display font-bold uppercase tracking-widest text-xs border border-[var(--border)] hover:border-white/40 text-white px-4 py-2.5 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          <span className="text-lg leading-none">+</span>
          {processing ? 'Processing' : 'Attach'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,image/*"
          multiple
          onChange={handleSelect}
          className="hidden"
        />

        {files.map((f, i) => (
          <div
            key={i}
            className="flex items-center gap-2 bg-[var(--panel)] border border-[var(--border)] pl-3 pr-2 py-1.5 rounded-xl text-xs"
          >
            <span className="font-display font-bold uppercase tracking-wider text-[10px] text-[var(--muted)]">
              {f.kind === 'pdf' ? 'PDF' : 'IMG'}
            </span>
            <span className="text-white/80 max-w-[200px] truncate">{f.name}</span>
            <button
              onClick={() => remove(i)}
              disabled={disabled}
              className="text-[var(--muted)] hover:text-white disabled:opacity-50 w-5 h-5 flex items-center justify-center"
              aria-label="Remove file"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
