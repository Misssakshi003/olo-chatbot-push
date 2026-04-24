# Multimodal RAG Chatbot

A chatbot that extracts information from **PDFs and images** and answers user questions — built with Next.js, Groq (Llama 3 + Llama 4 Scout vision), and Vercel.

## What it does

- Upload one or more PDFs or images (JPG/PNG/GIF/WebP)
- Ask natural-language questions about the content
- PDFs are parsed server-side (via `unpdf`), then fed as context to Llama 3.3 70B
- Images are sent to Llama 4 Scout vision model
- Multi-turn conversation keeps context across questions
- **Lightning fast** — Groq inference runs at 200+ tokens/sec

## Architecture

```
Browser (Next.js + Tailwind)
    │
    ├── FileUpload → base64-encode PDFs/images client-side
    │
    └── POST /api/chat → Next.js API route (server)
            │
            ├── PDF files → unpdf.extractText() → text string
            │
            └── Groq SDK
                  ├── If images attached → llama-4-scout (vision)
                  └── Otherwise → llama-3.3-70b-versatile (text)
                        with PDF text in the system prompt
```

**Why Groq?** Truly free tier (no credit card), very fast inference, and access to state-of-the-art open-source models (Llama 3.3 70B, Llama 4 Scout with vision).

**Why no vector DB?** Llama 3.3 has a 128K context window — plenty for typical document Q&A. For much larger document collections, a retrieval layer (Pinecone, Upstash Vector) would be the natural next step.

## Local setup

1. Get a **free** Groq API key at **[console.groq.com/keys](https://console.groq.com/keys)** (no credit card needed)

2. Set it up:

```bash
cp .env.local.example .env.local
# paste your GROQ_API_KEY into .env.local

npm install
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000)

## Deploy to Vercel

1. Push this folder to a new GitHub repo
2. Import the repo at [vercel.com/new](https://vercel.com/new)
3. Add environment variable: `GROQ_API_KEY` = your key
4. Deploy

You'll get a live URL like `your-chatbot.vercel.app`.

## File layout

```
app/
  ├── page.tsx              # home page
  ├── layout.tsx            # root layout
  ├── globals.css           # tailwind + custom styles
  └── api/chat/route.ts     # backend — PDF extraction + Groq call
components/
  ├── ChatUI.tsx            # main chat interface
  └── FileUpload.tsx        # PDF/image upload with preview
lib/
  ├── groq.ts               # SDK client + model IDs
  └── types.ts              # shared TypeScript types
```

## Models used

| Purpose | Model | Context | Speed |
|---------|-------|---------|-------|
| Text + PDF Q&A | `llama-3.3-70b-versatile` | 128K | ~275 tok/s |
| Image understanding | `meta-llama/llama-4-scout-17b-16e-instruct` | 128K, multi-image | ~500 tok/s |

## Limitations

- **Max file size**: 20 MB per file
- **Free tier**: 30 requests/min, 14,400/day — plenty for demo
- **PDFs parsed as text only** — complex layouts, charts, or scanned PDFs may lose structure. For scanned/image-based PDFs, consider adding OCR (Tesseract or Groq vision).
- **Request size**: Vercel serverless requests max ~4.5 MB after base64 encoding

## Possible improvements

- Stream responses token-by-token (Groq supports streaming)
- Add OCR fallback for scanned PDFs
- Add a vector DB (Pinecone / Upstash) for large document collections
- Persist chat history in a database (Vercel KV)
- Add citations UI showing which page/section each answer came from
- User authentication for per-user document libraries

## Stack

- **Framework**: Next.js 16 (App Router)
- **LLM**: Groq (Llama 3.3 70B + Llama 4 Scout vision)
- **PDF parsing**: `unpdf` (serverless-friendly)
- **UI**: React 18 + Tailwind CSS
- **Hosting**: Vercel
- **Language**: TypeScript
