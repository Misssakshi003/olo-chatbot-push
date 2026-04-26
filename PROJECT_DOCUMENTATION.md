# Olo — Multimodal RAG Chatbot

**AI Generalist | Applied AI Builder Assignment**

| | |
|---|---|
| **Candidate** | Sakshi Tapare |
| **Email** | taparesakshi@gmail.com |
| **Date** | April 2026 |
| **Time taken** | ~24 hours |
| **Live demo** | https://olo-chatbot-push.vercel.app |
| **Repository** | https://github.com/Misssakshi003/olo-chatbot-push |

---

## 1. Problem Statement

The assignment asked candidates to design and build a real, working AI workflow rather than describe one in theory. The brief emphasized three things: how the candidate thinks, how they design a solution, and how they ship it.

I chose to build a multimodal Retrieval-Augmented Generation (RAG) chatbot because the problem combines several core skills relevant to applied AI work:

- Document ingestion and text extraction (PDFs)
- Vision-language understanding (images, screenshots, charts)
- Grounding model responses in user-provided context
- Multi-turn conversation state management
- Practical deployment to a publicly accessible cloud platform

The result is **Olo** — a chatbot that lets a user upload PDFs and images and ask natural-language questions about them.

---

## 2. Solution Overview

Olo is a single-page web application. Users upload one or more documents, ask a question, and receive an answer grounded in the uploaded content.

### 2.1 User flow

1. User opens https://olo-chatbot-push.vercel.app
2. User clicks **Attach** and selects a PDF or image
   - For PDFs: text is extracted in the browser using pdfjs-dist (~1 second)
   - For images: file is read as base64
3. User types a question and clicks **Send**
4. The model responds in 1 to 2 seconds, grounded in the uploaded content
5. User can ask follow-up questions; conversation context is maintained

### 2.2 Capabilities

| Capability | How it works |
|---|---|
| PDF question answering | Client-side text extraction is injected into the LLM system prompt |
| Image understanding | Base64-encoded images are sent to the vision LLM as content blocks |
| Multi-turn conversation | The full message history is included in each API request |
| Smart model routing | Text-only queries use the text model; image queries use the vision model |
| Fast responses | Groq inference runs at approximately 275 tokens per second |

---

## 3. Architecture

### 3.1 High-level diagram

```
+----------------------------------------------------------+
|  Browser (Next.js + React + Tailwind)                    |
|                                                          |
|  +-----------------+      +--------------------------+   |
|  |  FileUpload     |----->|  pdfjs-dist              |   |
|  |  component      |      |  (extract text in browser)|   |
|  +-----------------+      +--------------------------+   |
|                                                          |
|                           Extracted text + base64 images |
+--------------------------------+-------------------------+
                                 |
                                 | HTTPS POST /api/chat
                                 v
+----------------------------------------------------------+
|  Next.js API Route (Vercel serverless function)          |
|                                                          |
|  - PDF text injected into system prompt                  |
|  - Routes request to text or vision model                |
+--------------------------------+-------------------------+
                                 |
                                 | HTTPS
                                 v
+----------------------------------------------------------+
|  Groq API                                                |
|                                                          |
|  - llama-3.3-70b-versatile  (text)                       |
|  - meta-llama/llama-4-scout-17b-16e-instruct  (vision)   |
+----------------------------------------------------------+
```

### 3.2 Why this design

**Client-side PDF parsing** is the most important architectural decision in the project.

I initially tried server-side parsing with `unpdf` and `pdf-parse`. Both failed in the Next.js 16 / Turbopack runtime environment due to bundler resolution issues with deep package paths and missing JavaScript polyfills. Rather than add fragile workarounds, I moved parsing to the browser using Mozilla's `pdfjs-dist` library.

This decision delivered four benefits:

- It eliminated all server-side bundling problems
- It reduced server CPU and memory cost
- It gave the user instant feedback through a "Processing..." UI state
- It works seamlessly in serverless deployment (no filesystem dependencies)

**No vector database.** Llama 3.3 has a 128K-token context window, which is sufficient for typical documents (research papers, contracts, technical manuals). Embedding the extracted text directly in the system prompt is simpler, faster, and avoids an external dependency. A vector database would be the correct upgrade for very large document collections, but it adds complexity that the MVP does not need.

**Smart model routing.** Vision models are slower and more expensive. Routing text-only queries to Llama 3.3 (faster, cheaper) and reserving Llama 4 Scout for image-bearing queries gives users the best of both.

---

## 4. Technology Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js 16 (App Router) | Modern React, server-side rendering, native API routes, zero-config deployment |
| Language | TypeScript | Type safety, better developer experience |
| Styling | Tailwind CSS | Utility-first, rapid iteration |
| Display font | Space Grotesk | Bold, modern, geometric sans-serif |
| Body font | Inter | Highly readable at small sizes |
| PDF parsing | pdfjs-dist (Mozilla) | Industry standard, runs in the browser |
| LLM provider | Groq | Free tier, no credit card required, fastest inference available |
| Text model | llama-3.3-70b-versatile | Best open-source model for grounded RAG |
| Vision model | meta-llama/llama-4-scout-17b-16e-instruct | Multi-image support, fast |
| Hosting | Vercel | Native Next.js support, free tier, automatic deployments |

### 4.1 Why Groq over Claude, Gemini, or OpenAI

I evaluated four LLM providers during development:

- **Anthropic Claude** — Excellent quality and native PDF support, but requires paid credits
- **Google Gemini** — Has a free tier, but my Google Cloud project had a `limit: 0` quota restriction on `gemini-2.0-flash` that blocked usage
- **OpenAI** — The industry standard, but paid only and requires a credit card
- **Groq** — Free tier, no credit card, ~5x faster than the alternatives, and runs open-source Llama models

Groq won on the constraint axis: it was free, fast, and reliable enough to ship a working demo within the 24-hour deadline.

---

## 5. Design Decisions

### 5.1 UI philosophy

Instead of using traditional rounded chat bubbles, the interface uses big, bold typography on a dark background:

- User messages: bold Space Grotesk, 20-24px — visually prominent
- AI responses: regular Inter, 16-18px — comfortable for longer text
- Empty state: 80px display heading — confident and memorable
- Accent color: pure white — minimalist contrast

The visual treatment reflects the product positioning: a fast, confident assistant that gets to the point.

### 5.2 Naming and personality

The chatbot is named **Olo** — short (three letters), memorable, and renders well in large display type. The system prompt includes personality guidance so the bot identifies itself correctly when asked who it is.

---

## 6. Limitations

The following are honest limitations of the current implementation:

1. **Scanned PDFs are not supported.** Image-based PDFs without an extractable text layer are rejected at upload time. Adding OCR (Tesseract or running pages through the vision model) would resolve this.

2. **Maximum file size is 20 MB per file.** This is a constraint of browser-side base64 encoding. Chunked upload to blob storage would lift it.

3. **Responses do not stream.** Answers arrive as a single block. The Groq SDK supports streaming; wiring it up is approximately 30 minutes of work.

4. **No chat history persistence.** A page refresh resets the session. A database such as Vercel KV or Postgres would solve this.

5. **No source citations.** The model does not indicate which page or section an answer came from. Implementing this requires chunking documents and tracking which chunks were used in each response.

6. **Free tier rate limits.** Groq's free tier allows 30 requests per minute and 14,400 per day. This is sufficient for demos but not for production scale.

---

## 7. Future Improvements

Given an additional week, I would prioritize the following enhancements in order:

| Priority | Feature | Estimated effort |
|---|---|---|
| 1 | Streaming responses | 30 minutes |
| 2 | Markdown rendering for AI output | 1 hour |
| 3 | Source citations with page references | 3 hours |
| 4 | OCR fallback for scanned PDFs | 2 hours |
| 5 | Vector database integration (Upstash Vector) | 1 day |
| 6 | Multi-format support (DOCX, PPTX, XLSX) | 1 day |
| 7 | Authentication and persistence | 2 days |
| 8 | Mobile app (React Native) | 3 days |

---

## 8. Lessons Learned

Building this project in 24 hours surfaced several engineering insights worth recording:

**Bundler edge cases are real and worth designing around.** Next.js 16 with Turbopack does not play well with legacy Node-only PDF parsing libraries. Moving parsing to the client was the correct architectural fix, not a workaround.

**API quota limits vary widely between providers.** Google's "free tier" returned `limit: 0` for my account on the model I needed. Not all free tiers behave the same way; this is worth verifying early.

**Groq's LPU hardware is genuinely transformative for interactive UX.** It runs open-source models at roughly 5x the throughput of equivalent GPU-based inference. This changes what is feasible in real-time chat applications.

**Starting simple wins.** I was tempted to add a vector database from the start. Skipping it kept the codebase substantially simpler and the MVP still works well for the target use case. The right time to add complexity is when the simple version is no longer sufficient.

---

## 9. Submission Links

| Item | URL |
|---|---|
| Live demo | https://olo-chatbot-push.vercel.app |
| GitHub repository | https://github.com/Misssakshi003/olo-chatbot-push |
| Loom walkthrough | *(included separately)* |

---

## 10. Acknowledgements

- **Meta** for the Llama 3.3 and Llama 4 Scout open-source models
- **Groq** for free, fast inference infrastructure
- **Vercel** for free Next.js hosting
- **Mozilla** for PDF.js (`pdfjs-dist`)
- **Anthropic** for Claude, which assisted in development
