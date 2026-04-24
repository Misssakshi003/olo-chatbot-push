'use client';

import { useState, useRef, useEffect } from 'react';
import FileUpload from './FileUpload';
import type { ChatMessage, UploadedFile } from '@/lib/types';

export default function ChatUI() {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  async function send() {
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    if (files.length === 0 && messages.length === 0) {
      setError('Upload at least one PDF or image to get started.');
      return;
    }

    setError(null);
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages, files }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Request failed');

      setMessages([...nextMessages, { role: 'assistant', content: data.answer }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setError(msg);
      setMessages(nextMessages);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setMessages([]);
    setFiles([]);
    setError(null);
    setInput('');
  }

  const isEmpty = messages.length === 0;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="px-6 md:px-12 py-6 flex items-center justify-between border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
          <span className="font-display font-bold text-lg tracking-tight">Olo</span>
        </div>
        {(messages.length > 0 || files.length > 0) && (
          <button
            onClick={reset}
            className="text-xs uppercase tracking-widest text-[var(--muted)] hover:text-white transition"
          >
            Reset
          </button>
        )}
      </header>

      <main ref={scrollRef} className="flex-1 overflow-y-auto">
        {isEmpty ? (
          <div className="min-h-full flex flex-col items-center justify-center px-6 md:px-12 py-16">
            <h1 className="font-display font-bold text-5xl md:text-7xl lg:text-8xl leading-[0.95] text-center max-w-5xl">
              Hi, I&apos;m Olo.
              <br />
              <span className="text-[var(--muted)]">Drop a doc, ask anything.</span>
            </h1>
            <p className="mt-8 text-[var(--muted)] text-lg max-w-xl text-center">
              Upload PDFs or images and have a conversation with them.
              Powered by Llama 3.3 and Llama 4 Scout vision.
            </p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto px-6 md:px-12 py-10 space-y-8">
            {messages.map((m, i) => (
              <div key={i} className="space-y-2">
                <div className="text-xs uppercase tracking-widest text-[var(--muted)] font-semibold">
                  {m.role === 'user' ? 'You' : 'Olo'}
                </div>
                <div
                  className={`text-base md:text-lg leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'font-display text-white font-bold text-xl md:text-2xl'
                      : 'text-[var(--text)] font-normal'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="space-y-2">
                <div className="text-xs uppercase tracking-widest text-[var(--muted)] font-semibold">
                  Olo
                </div>
                <div className="flex gap-2 pt-2">
                  <span className="w-2 h-2 bg-white rounded-full animate-bounce" />
                  <span
                    className="w-2 h-2 bg-white rounded-full animate-bounce"
                    style={{ animationDelay: '0.15s' }}
                  />
                  <span
                    className="w-2 h-2 bg-white rounded-full animate-bounce"
                    style={{ animationDelay: '0.3s' }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="border border-red-900/50 bg-red-950/30 text-red-300 text-sm rounded-2xl px-5 py-4">
                {error}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
        <div className="max-w-3xl mx-auto px-6 md:px-12 py-5 space-y-4">
          <FileUpload files={files} onFilesChange={setFiles} disabled={loading} />

          <div className="flex items-end gap-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Ask Olo anything..."
              rows={1}
              disabled={loading}
              className="flex-1 bg-[var(--panel)] border border-[var(--border)] rounded-2xl px-5 py-4 text-base font-medium placeholder:text-[var(--muted)] focus:outline-none focus:border-white/40 resize-none disabled:opacity-50"
              style={{ maxHeight: '160px' }}
            />
            <button
              onClick={send}
              disabled={loading || !input.trim()}
              className="font-display font-bold uppercase tracking-widest text-xs bg-white text-black px-6 py-4 rounded-2xl hover:bg-white/90 disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              Send
            </button>
          </div>

          {isEmpty && error && (
            <div className="text-xs text-red-400">{error}</div>
          )}
        </div>
      </footer>
    </div>
  );
}
