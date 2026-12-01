# ✨ Nova AI

A modern, full-stack streaming AI assistant built with **Next.js (App Router)**, **React**, **Tailwind CSS**, **Vercel AI SDK**, and **Prisma ORM**, featuring persistent chat history and a responsive sidebar interface.

---

## 🚀 Key Features

- **Real-Time Streaming:** Token-by-token responses powered by Vercel AI SDK (`streamText` & `useChat`) with instant stop-generation support.
- **Persistent Chat History:** Automatically saves chat threads (`ChatSession`) and individual messages (`ChatMessage`) in a database via Prisma ORM.
- **Sidebar Session Management:** Browse previous conversations, filter chats via live search, switch seamlessly between threads, and start a fresh chat anytime.
- **Customizable System Prompt:** Modify the assistant's instructions and persona on the fly from the settings modal.
- **Polished Developer UX:** Dark and light themes with `localStorage` persistence, one-click message copying, starter prompt cards, and smooth auto-scrolling.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 16 (App Router) & React 19
- **Styling & Icons:** Tailwind CSS 4 & Lucide React
- **AI Integration:** Vercel AI SDK (`ai`, `@ai-sdk/react`, `@ai-sdk/openai`) with OpenAI-compatible endpoints
- **Database & ORM:** Prisma ORM 7 (`@prisma/client`, `@prisma/adapter-better-sqlite3`, SQLite)
- **Language:** TypeScript 5

---

## 📁 Project Structure

```text
├── app/
│   ├── api/
│   │   ├── chat/
│   │   │   └── route.ts          # Streaming chat endpoint & message persistence
│   │   └── sessions/
│   │       ├── route.ts          # List and search saved chat sessions
│   │       └── [id]/
│   │           └── route.ts      # Retrieve messages for a specific session
│   └── page.tsx                  # Main chat interface, sidebar, and settings modal
├── lib/
│   └── prisma.ts                 # Singleton PrismaClient instance with SQLite adapter
├── prisma/
│   ├── schema.prisma             # Database models (ChatSession, ChatMessage)
│   └── migrations/               # Database migration history
├── prisma.config.ts              # Prisma 7 datasource configuration
├── .env                          # Environment variables (excluded from Git)
└── package.json
```

---

## ⚙️ Environment Variables

Create a `.env` file in the root of your project and configure the following variables:

```env
DATABASE_URL="file:./dev.db"
OPENAI_API_KEY="your_api_key_here"
OPENAI_BASE_URL="your_base_url_here"
```

> **Security Note:** Never commit `.env` or `.env.local` files containing real API keys or credentials to version control.

---

## 📦 Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Run Migrations & Generate Prisma Client

```bash
npx prisma migrate dev --name init
npx prisma generate
```

### 3. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to start chatting.

---

## 🗄️ Useful Prisma Commands

- **Open visual database browser:**
  ```bash
  npx prisma studio
  ```
- **Regenerate Prisma Client after schema updates:**
  ```bash
  npx prisma generate
  ```
- **Reset local development database:**
  ```bash
  npx prisma migrate reset
  ```

---

## 🗺️ Roadmap

- [ ] Rich Markdown rendering & syntax-highlighted code blocks with per-block copy buttons
- [ ] Multi-model switcher in the header
- [ ] Authentication & user-scoped conversation history