# Olo — Multimodal RAG Chatbot

**AI Generalist | Applied AI Builder Assignment**

**Candidate:** Sakshi Tapare
**Date:** April 2026
**Time taken:** ~24 hours

---

## 🎯 Problem Statement

Design and build a **real AI workflow** (not theoretical) that demonstrates:
- How you think through a problem
- How you design a solution
- How you ship working software

I chose to build a **multimodal RAG chatbot** because it combines several core AI engineering skills:

- Document understanding (PDF text extraction)
- Vision understanding (images, screenshots, charts)
- Retrieval-Augmented Generation (grounding answers in user-provided content)
- Multi-turn conversation state
- Practical deployment on a real cloud platform

---

## 💡 Solution Overview

**Olo** is a chatbot that lets users upload PDFs and images, then ask natural-language questions about the content. It answers concisely, grounded in the uploaded material, and admits when information isn't present.

### Key capabilities

| Feature | How it works |
|---------|--------------|
| PDF Q&A | Client-side text extraction → injected into LLM system prompt |
| Image understanding | Base64 encoded → vision LLM describes and extracts text |
| Multi-turn chat | Full message history sent on each request |
| Smart routing | Uses text model when no images, vision model when images present |
| Fast responses | Groq inference at ~275 tokens/sec |

### User flow

```
1. User visits https://olo-chatbot-push.vercel.app
2. Clicks "Attach" → selects a PDF or image
   (for PDFs: text extraction runs in the browser, ~1 second)
3. Types a question: "Summarize the key findings"
4. Clicks Send
5. Olo responds in ~1-2 seconds, grounded in the uploaded content
6. User asks follow-ups with maintained context
```

---

## 🏗️ Architecture

### High-level flow

```
┌──────────────────────────┐
│  Browser                 │
│  ┌────────────────────┐  │
│  │ pdfjs-dist         │  │  ← PDF text extracted client-side
│  │ (worker on CDN)    │  │
│  └──────┬─────────────┘  │
│         │                │
│         ▼                │
│  ┌────────────────────┐  │
│  │ Extracted text +   │  │
│  │ base64 images      │  │
│  └──────┬─────────────┘  │
└─────────┼────────────────┘
          │ HTTPS POST /api/chat
          ▼
┌──────────────────────────┐
│  Next.js API Route       │
│  (Vercel Serverless)     │
│  ┌────────────────────┐  │
│  │ Build system       │  │  ← PDF text embedded in prompt
│  │ prompt             │  │
│  └──────┬─────────────┘  │
│         ▼                │
│  ┌────────────────────┐  │
│  │ Route to:          │  │
│  │ - text model, OR   │  │
│  │ - vision model     │  │
│  └──────┬─────────────┘  │
└─────────┼────────────────┘
          │ HTTPS
          ▼
┌──────────────────────────┐
│  Groq API                │
│  Llama 3.3 70B (text)    │
│  Llama 4 Scout (vision)  │
└──────────────────────────┘
```

### Why this architecture?

**Client-side PDF parsing** is the most important design choice. I initially tried server-side libraries (`unpdf`, `pdf-parse`) but hit Next.js 16 / Turbopack bundler incompatibilities. Moving parsing to the browser:

- Eliminates server-side bundling issues
- Reduces server CPU cost
- Gives users instant feedback ("Processing..." state)
- Works in serverless (no filesystem dependencies)

**No vector database** — Llama 3.3's 128K context window is large enough for typical documents (100+ pages). A vector DB (Pinecone, Upstash) would be the right upgrade for much larger document collections, but adds complexity not needed for the MVP.

**Smart model routing** — Vision models are slower and pricier. By routing text-only queries to Llama 3.3 (faster, cheaper) and only using Llama 4 Scout when images are attached, we get the best of both.

---

## 🧠 Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Frontend framework | Next.js 16 (App Router) | Modern React, SSR, API routes, zero-config deploy |
| Language | TypeScript | Type safety, better DX |
| UI styling | Tailwind CSS | Rapid prototyping, consistent design tokens |
| Fonts | Space Grotesk (display), Inter (body) | Bold, minimal, modern aesthetic |
| PDF parsing | `pdfjs-dist` (Mozilla's PDF.js) | Industry standard, works in browser |
| LLM provider | Groq | Free tier (no credit card), fastest inference |
| Text model | `llama-3.3-70b-versatile` | Best open-source model for RAG |
| Vision model | `meta-llama/llama-4-scout-17b-16e-instruct` | Multi-image support, fast |
| Hosting | Vercel | Native Next.js support, free tier, instant deploys |

### Why Groq over Claude / Gemini / OpenAI?

I evaluated all four providers during development:

- **Claude** — Excellent quality, native PDF support, but requires paid credits
- **Gemini** — Free tier, but my Google Cloud project had a `limit: 0` quota restriction
- **OpenAI** — Industry standard, but paid only
- **Groq** — Free tier, no credit card, ~5x faster than alternatives, runs open-source Llama models

Groq won on the constraint-fit axis: free + fast + reliable for a 24-hour build.

---

## 🎨 Design Decisions

### UI philosophy: minimal + bold

Instead of traditional chat bubbles, I used **big bold typography** on a dark background:

- User messages: **bold Space Grotesk, 20-24px** — stands out
- AI responses: **regular Inter, 16-18px** — comfortable to read
- Empty state: **80px display heading** — memorable, confident
- Accent color: **pure white** — minimalist contrast

The design reflects the product: a fast, confident assistant that gets to the point.

### Olo as a brand

Named the bot **Olo** — short (3 letters), memorable, works in big Space Grotesk, feels warm without being childish. The system prompt includes personality guidance so the bot identifies itself correctly.

---

## ⚠️ Limitations (Honest Assessment)

1. **Scanned PDFs don't work** — Image-based PDFs with no extractable text are rejected. Fix: add OCR (Tesseract or Groq vision).
2. **20 MB file size cap** — Browser base64 encoding is memory-bound. Fix: chunked upload to blob storage.
3. **No response streaming** — Answers arrive as one block. Fix: wire up Groq's streaming API (~30 min work).
4. **No chat history persistence** — Refresh clears the session. Fix: add Vercel KV or Postgres.
5. **No citations** — AI doesn't say which PDF page an answer came from. Fix: chunk + tag source positions in the context.
6. **Free tier limits** — 30 requests/min on Groq. Fix: upgrade to paid tier or implement request queue.

---

## 🔮 Future Improvements

If I had another week:

1. **Streaming responses** (30 min) — better UX for long answers
2. **Markdown rendering** (1 hr) — bold, bullets, tables, code blocks
3. **Citations** (3 hr) — chunk documents, track which chunks were used
4. **OCR for scanned PDFs** (2 hr) — Groq vision or Tesseract
5. **Vector DB integration** (1 day) — Upstash Vector for large document libraries
6. **Multi-format support** (1 day) — DOCX, PPTX, XLSX via `mammoth`, `pptxjs`, `xlsx` libraries
7. **Auth + persistence** (2 days) — Vercel Auth + KV for per-user history
8. **Mobile app** (3 days) — React Native wrapper

---

## 📊 What I Learned

Building this in 24 hours surfaced some real engineering lessons:

- **Bundler edge cases are real.** Next.js 16 + Turbopack doesn't play well with legacy Node PDF libraries. Moving parsing client-side was the correct architectural fix, not a workaround.
- **API quota limits vary wildly.** Google's "free tier" had `limit: 0` for my account — not all free tiers are equal.
- **Groq's LPU hardware is genuinely transformative.** ~5x faster than GPU-based inference from equivalent models. This changes what's possible for interactive UX.
- **Starting simple wins.** I was tempted to add a vector DB upfront. Skipping it kept the code 10x simpler and the MVP still works great.

---

## 🔗 Submission Links

| Item | Link |
|------|------|
| **Live demo** | https://olo-chatbot-push.vercel.app |
| **GitHub repo** | https://github.com/Misssakshi003/olo-chatbot-push |
| **Loom video** | *(to be added after recording)* |

---

## 🙏 Acknowledgements

- **Anthropic / Meta / Groq** for the open-source models
- **Vercel** for free Next.js hosting
- **Mozilla** for PDF.js (`pdfjs-dist`)
