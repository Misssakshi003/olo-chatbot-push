# 🤖 Olo — Multimodal RAG Chatbot

> **Live demo:** [olo-chatbot-push.vercel.app](https://olo-chatbot-push.vercel.app)
> **Tech:** Next.js 16 · TypeScript · Groq (Llama 3.3 / Llama 4 Scout) · Tailwind CSS

**Olo** is a minimal, fast chatbot that reads your **PDFs and images** and answers natural-language questions about them. Built in 24 hours as part of the AI Generalist | Applied AI Builder assignment.

![Olo hero](./docs/hero.png)
*Drop a doc, ask anything.*

---

## ✨ Features

- 📄 **PDF understanding** — extracts text from any PDF (research papers, contracts, docs)
- 🖼️ **Image understanding** — vision model describes and extracts text from images
- 💬 **Multi-turn conversation** — ask follow-up questions, maintains context
- ⚡ **Fast responses** — Groq inference runs at ~275 tokens/second
- 🎨 **Minimal dark UI** — big, bold typography with Space Grotesk
- 🔒 **Privacy-friendly** — PDF parsing happens in your browser, not the server

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│   Browser (Next.js + React + Tailwind)                  │
│                                                         │
│   ┌───────────────┐      ┌────────────────────┐        │
│   │  FileUpload   │──┬──▶│  pdfjs-dist        │        │
│   │  component    │  │   │  (extract text)    │        │
│   └───────────────┘  │   └────────────────────┘        │
│                      │                                  │
│                      └──▶  base64 (for images)          │
│                                    │                    │
└────────────────────────────────────┼────────────────────┘
                                     │
                                     │ POST /api/chat
                                     ▼
┌─────────────────────────────────────────────────────────┐
│   Next.js API Route (/app/api/chat/route.ts)            │
│                                                         │
│   • PDF text → system prompt                            │
│   • Images → Groq vision model (Llama 4 Scout)          │
│   • Text Q&A → Groq text model (Llama 3.3 70B)          │
└─────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────┐
│   Groq LLM API (https://api.groq.com)                   │
│   Returns: streaming-speed completions                  │
└─────────────────────────────────────────────────────────┘
```

### Why this design?

| Decision | Reasoning |
|----------|-----------|
| **Client-side PDF parsing** | Reduces server load, avoids Turbopack bundling issues, faster perceived UX |
| **Groq (not OpenAI/Claude)** | Generous free tier, no credit card, fastest inference available |
| **No vector database** | Llama 3.3 has 128K context — enough for typical documents. A vector DB is the natural next step for very large corpora |
| **Smart model routing** | Llama 3.3 for text-only (faster, cheaper); Llama 4 Scout only when images are attached |
| **Next.js on Vercel** | Zero-config deployment, automatic edge caching, env var management |

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- A free Groq API key — [get one here](https://console.groq.com/keys)

### Local development

```bash
# 1. Clone the repo
git clone https://github.com/Misssakshi003/olo-chatbot-push.git
cd olo-chatbot-push

# 2. Install dependencies
npm install

# 3. Add your API key
cp .env.local.example .env.local
# Edit .env.local and paste your Groq API key

# 4. Run the dev server
npm run dev

# 5. Open http://localhost:3000
```

### Deploy to Vercel

1. Push to your own GitHub repo
2. Import at [vercel.com/new](https://vercel.com/new)
3. Add environment variable: `GROQ_API_KEY`
4. Click Deploy

---

## 📂 Project Structure

```
olo-chatbot-push/
├── app/
│   ├── page.tsx              # Home page
│   ├── layout.tsx            # Root layout (fonts, metadata)
│   ├── globals.css           # Dark theme styles
│   └── api/
│       └── chat/
│           └── route.ts      # Backend API — calls Groq
├── components/
│   ├── ChatUI.tsx            # Main chat interface
│   └── FileUpload.tsx        # PDF/image upload + client-side parsing
├── lib/
│   ├── groq.ts               # Groq SDK client + model config
│   └── types.ts              # TypeScript types
├── next.config.js            # Next.js configuration
├── tailwind.config.ts        # Tailwind config
└── README.md                 # This file
```

---

## 🧠 Models in Use

| Purpose | Model | Context Window | Why |
|---------|-------|----------------|-----|
| Text Q&A + PDF | `llama-3.3-70b-versatile` | 128K tokens | Best free open-source model for RAG |
| Image understanding | `meta-llama/llama-4-scout-17b-16e-instruct` | 128K, multi-image | State-of-the-art vision |

Both models are served by **Groq**, which runs inference on custom LPU hardware for ~275 tokens/second response times.

---

## 🛠️ Tech Stack

| Layer | Technology | Why |
|-------|------------|-----|
| **Frontend** | Next.js 16 (App Router), React 18, TypeScript | Modern React with SSR/RSC, great DX |
| **Styling** | Tailwind CSS | Utility-first, fast iteration |
| **Typography** | Space Grotesk (display), Inter (body) | Bold + minimal aesthetic |
| **PDF Parsing** | `pdfjs-dist` (Mozilla's PDF.js) | Client-side, no server bundle issues |
| **LLM** | Groq SDK (`groq-sdk`) | OpenAI-compatible, very fast |
| **Hosting** | Vercel | Zero-config Next.js deploys |

---

## ⚠️ Limitations

- **Max file size**: 20 MB per file (client-side base64 encoding limit)
- **Scanned PDFs**: Image-based PDFs without extractable text are rejected (would need OCR)
- **Rate limits**: Free Groq tier allows 30 requests/min, 14,400/day — plenty for demo
- **No streaming yet**: Responses arrive as one block (SDK supports streaming, just not wired up)
- **No persistence**: Chat history is in-memory only; refresh = new session

---

## 🔭 Possible Improvements

- [ ] **Stream responses** token-by-token (better UX for long answers)
- [ ] **OCR fallback** for scanned PDFs using Tesseract or Groq vision
- [ ] **Vector DB** (Pinecone/Upstash) for document collections exceeding 128K tokens
- [ ] **Chat history persistence** via Vercel KV or Postgres
- [ ] **Citations UI** showing which PDF page/section an answer came from
- [ ] **User auth** for private, per-user document libraries
- [ ] **DOCX / PPTX / XLSX** support via client-side parsers
- [ ] **Markdown rendering** for AI responses (bold, tables, code blocks)

---

## 📊 Example Use Cases

Olo works well for:
- 📄 Summarizing research papers or long PDFs
- 📋 Asking questions about contracts, reports, or technical documentation
- 🖼️ Extracting text from screenshots or photos of documents
- 📊 Describing charts, diagrams, or scanned images
- 🎓 Studying from uploaded lecture notes or slides

---

## 🧑‍💻 Author

**Sakshi Tapare** — Built for AI Generalist | Applied AI Builder assignment (April 2026)

---

## 📝 License

MIT — free to use, modify, and distribute.
