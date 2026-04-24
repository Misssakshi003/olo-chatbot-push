import { NextRequest, NextResponse } from 'next/server';
import type Groq from 'groq-sdk';
import { groq, TEXT_MODEL, VISION_MODEL } from '@/lib/groq';
import type { ChatRequest } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

const SYSTEM_PROMPT = `You are Olo, a sharp and friendly AI assistant that answers questions about documents and images the user has uploaded.

Guidelines:
- Ground every answer in the provided content. Quote or reference specific sections when relevant.
- If the answer isn't in the provided documents/images, say so clearly instead of guessing.
- For images, describe what you see and extract any text, tables, or data visible.
- For PDFs, cite section titles when helpful.
- Be concise but thorough. Use markdown formatting for lists, tables, and code.
- If asked who you are, introduce yourself as Olo — a multimodal AI that reads documents and images.`;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequest;
    const { messages, files } = body;

    if (!messages?.length) {
      return NextResponse.json({ error: 'No messages provided' }, { status: 400 });
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: 'GROQ_API_KEY is not set. Add it to .env.local and restart the server.' },
        { status: 500 },
      );
    }

    const pdfs = files.filter((f) => f.kind === 'pdf');
    const images = files.filter((f) => f.kind === 'image');

    const pdfContext = pdfs.length
      ? '\n\nDocuments:\n' +
        pdfs
          .map((p) => `=== PDF: ${p.name} ===\n${p.extractedText}\n=== end of ${p.name} ===`)
          .join('\n\n')
      : '';

    const hasImages = images.length > 0;
    const model = hasImages ? VISION_MODEL : TEXT_MODEL;

    const apiMessages: Groq.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: SYSTEM_PROMPT + pdfContext },
    ];

    messages.forEach((m, idx) => {
      if (m.role === 'user' && idx === 0 && hasImages) {
        const content: Groq.Chat.ChatCompletionContentPart[] = [
          { type: 'text', text: m.content },
          ...images.map(
            (img): Groq.Chat.ChatCompletionContentPart => ({
              type: 'image_url',
              image_url: { url: `data:${img.mediaType};base64,${img.data}` },
            }),
          ),
        ];
        apiMessages.push({ role: 'user', content });
      } else {
        apiMessages.push({ role: m.role, content: m.content });
      }
    });

    const completion = await groq.chat.completions.create({
      model,
      messages: apiMessages,
      temperature: 0.3,
      max_completion_tokens: 2048,
    });

    const answer = completion.choices[0]?.message?.content ?? '';

    return NextResponse.json({
      answer,
      usage: completion.usage,
      model,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Chat API error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
