"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  Sparkles,
  Plus,
  Search,
  MessageSquare,
  SlidersHorizontal,
  Sun,
  Moon,
  Paperclip,
  ArrowUp,
  Square,
  Copy,
  Check,
  User,
  PanelLeft,
  X,
  Code2,
  Database,
  ShieldCheck,
  Palette,
  AlertCircle,
  Loader2,
  Pencil,
  Trash2,
  RefreshCw,
} from "lucide-react";

const DEFAULT_MODEL_ID = "gpt-5.5";

type SessionItem = {
  id: string;
  title: string;
  model: string;
  updatedAt: string;
};

type DbMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
};

const SUGGESTIONS = [
  {
    icon: Code2,
    title: "Build a Streaming Route Handler",
    desc: "Clean app/api/chat/route.ts using Vercel AI SDK",
    prompt: "Write a clean streaming Route Handler in Next.js App Router using OpenAI",
  },
  {
    icon: Database,
    title: "Design a Chat History Schema",
    desc: "PostgreSQL tables for users, threads, and messages",
    prompt: "Suggest an optimal database schema for storing AI assistant chat history",
  },
  {
    icon: ShieldCheck,
    title: "API Key Security & Rate Limiting",
    desc: "Prevent abuse and runaway token usage in production",
    prompt: "What are the best security practices for protecting an OpenAI chat API in Next.js?",
  },
  {
    icon: Palette,
    title: "Upgrade Chatbot UX",
    desc: "Auto-scroll, code copy buttons, and stop generation",
    prompt: "How can I make the UX of my AI assistant feel polished and production-ready?",
  },
];

export default function ChatPage() {
  const [input, setInput] = useState("");
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState(
    "You are Nova, a concise and accurate AI assistant specializing in Next.js and OpenAI."
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loadingSessionId, setLoadingSessionId] = useState<string | null>(null);

  // Dynamic Provider & Model states (API key is never stored in localStorage)
  const [customBaseUrl, setCustomBaseUrl] = useState("");
  const [customApiKey, setCustomApiKey] = useState("");
  const [modelName, setModelName] = useState(DEFAULT_MODEL_ID);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [providerStatus, setProviderStatus] = useState<string | null>(null);

  // Auto-dismissing error state
  const [visibleError, setVisibleError] = useState<string | null>(null);

  // Rename & Delete states
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const prevBusyRef = useRef(false);

  const customBaseUrlRef = useRef(customBaseUrl);
  const modelNameRef = useRef(modelName);
  const systemPromptRef = useRef(systemPrompt);
  const sessionIdRef = useRef(sessionId);

  useEffect(() => {
    customBaseUrlRef.current = customBaseUrl;
  }, [customBaseUrl]);

  useEffect(() => {
    modelNameRef.current = modelName;
  }, [modelName]);

  useEffect(() => {
    systemPromptRef.current = systemPrompt;
  }, [systemPrompt]);

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  const { messages, sendMessage, setMessages, status, stop, error } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      headers: () => {
        const headers: Record<string, string> = {};
        const base =
          customBaseUrlRef.current.trim() ||
          (typeof window !== "undefined"
            ? localStorage.getItem("nova_base_url")?.trim() || ""
            : "");

        if (base) headers["x-base-url"] = base;
        return headers;
      },
      body: () => ({
        model:
          modelNameRef.current.trim() ||
          (typeof window !== "undefined"
            ? localStorage.getItem("nova_model")?.trim() || DEFAULT_MODEL_ID
            : DEFAULT_MODEL_ID),
        system: systemPromptRef.current,
        sessionId: sessionIdRef.current,
      }),
    }),
  });

  const isBusy = status === "submitted" || status === "streaming";

  // Auto-hide API error banner after 5 seconds
  useEffect(() => {
    if (!error) {
      setVisibleError(null);
      return;
    }

    setVisibleError(
      error.message || "Check your server terminal and /api/chat route."
    );

    const timer = setTimeout(() => {
      setVisibleError(null);
    }, 5000);

    return () => clearTimeout(timer);
  }, [error]);

  // Auto-hide provider status notice after 5 seconds
  useEffect(() => {
    if (!providerStatus) return;

    const timer = setTimeout(() => {
      setProviderStatus(null);
    }, 5000);

    return () => clearTimeout(timer);
  }, [providerStatus]);

  const fetchSessions = useCallback(async (query = "", selectLatest = false) => {
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/sessions?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      const list: SessionItem[] = Array.isArray(data.sessions)
        ? data.sessions
        : [];
      setSessions(list);

      if (selectLatest && list.length > 0) {
        setSessionId((prev) => prev ?? list[0].id);
      }
    } catch (err) {
      console.error("Failed to fetch sessions:", err);
    }
  }, []);

  useEffect(() => {
    fetchSessions(searchQuery, false);
  }, [fetchSessions, searchQuery]);

  useEffect(() => {
    if (prevBusyRef.current && !isBusy) {
      fetchSessions(searchQuery, true);
    }
    prevBusyRef.current = isBusy;
  }, [isBusy, fetchSessions, searchQuery]);

  useEffect(() => {
    try {
      // Remove any legacy API key from localStorage
      localStorage.removeItem("nova_api_key");

      const savedTheme = localStorage.getItem("nova-theme");
      if (savedTheme === "light") setDarkMode(false);
      if (savedTheme === "dark") setDarkMode(true);

      const savedBase = localStorage.getItem("nova_base_url") || "";
      if (savedBase) setCustomBaseUrl(savedBase);

      const savedModel = localStorage.getItem("nova_model") || DEFAULT_MODEL_ID;
      setModelName(savedModel);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    try {
      localStorage.setItem("nova-theme", darkMode ? "dark" : "light");
    } catch {}
  }, [darkMode]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status, visibleError]);

  async function saveProviderSettings() {
    const cleanBase = customBaseUrl.trim();
    const cleanKey = customApiKey.trim();
    const cleanModel = modelName.trim() || DEFAULT_MODEL_ID;

    try {
      localStorage.removeItem("nova_api_key");
      localStorage.setItem("nova_base_url", cleanBase);
      localStorage.setItem("nova_model", cleanModel);
    } catch {}

    setModelName(cleanModel);

    try {
      if (cleanKey) {
        const res = await fetch("/api/provider-key", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apiKey: cleanKey }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setProviderStatus(data?.error || "Failed to save API key.");
          return;
        }
        setCustomApiKey("");
      }

      setProviderStatus("Provider settings saved.");
    } catch (err) {
      setProviderStatus(
        err instanceof Error ? err.message : "Failed to save provider settings."
      );
    }
  }

  async function handleFetchModels() {
    setIsFetchingModels(true);
    setProviderStatus(null);

    const cleanBase = customBaseUrl.trim();
    const cleanKey = customApiKey.trim();

    try {
      if (cleanKey) {
        const keyRes = await fetch("/api/provider-key", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apiKey: cleanKey }),
        });
        if (keyRes.ok) {
          setCustomApiKey("");
        }
      }

      const res = await fetch("/api/models", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(cleanBase ? { "x-base-url": cleanBase } : {}),
        },
        body: JSON.stringify({
          baseUrl: cleanBase,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setProviderStatus(data?.error || "Failed to fetch models.");
        return;
      }

      const modelsList: string[] = Array.isArray(data?.models) ? data.models : [];
      setAvailableModels(modelsList);

      if (modelsList.length > 0 && !modelsList.includes(modelName.trim())) {
        setModelName(modelsList[0]);
        try {
          localStorage.setItem("nova_model", modelsList[0]);
        } catch {}
      }

      setProviderStatus(`${modelsList.length} model(s) loaded.`);
    } catch (err) {
      setProviderStatus(
        err instanceof Error ? err.message : "Network error while fetching models."
      );
    } finally {
      setIsFetchingModels(false);
    }
  }

  async function handleSelectSession(targetId: string) {
    if (isBusy || editingSessionId === targetId) return;
    if (targetId === sessionId) {
      setSidebarOpen(false);
      return;
    }

    setLoadingSessionId(targetId);
    setVisibleError(null);
    try {
      const res = await fetch(`/api/sessions/${targetId}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        if (res.status === 404) {
          setSessions((prev) => prev.filter((s) => s.id !== targetId));
        }
        return;
      }
      const data = await res.json();
      const dbMessages: DbMessage[] = Array.isArray(data.session?.messages)
        ? data.session.messages
        : [];

      const uiMessages: UIMessage[] = dbMessages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({
          id: m.id,
          role: m.role as "user" | "assistant",
          parts: [{ type: "text", text: m.content }],
        }));

      setSessionId(targetId);
      setMessages(uiMessages);
      setSidebarOpen(false);
    } catch (err) {
      console.error("Failed to open session:", err);
    } finally {
      setLoadingSessionId(null);
    }
  }

  function startRenaming(e: React.MouseEvent, item: SessionItem) {
    e.stopPropagation();
    setEditingSessionId(item.id);
    setEditingTitle(item.title || "");
  }

  function cancelRenaming(e?: React.MouseEvent) {
    e?.stopPropagation();
    setEditingSessionId(null);
    setEditingTitle("");
  }

  async function saveRename(e: React.MouseEvent | React.FormEvent, targetId: string) {
    e.stopPropagation();
    e.preventDefault();

    const trimmed = editingTitle.trim();
    if (!trimmed) {
      cancelRenaming();
      return;
    }

    try {
      const res = await fetch(`/api/sessions/${targetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });

      if (res.ok) {
        const data = await res.json();
        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetId ? { ...s, title: data.session?.title ?? trimmed } : s
          )
        );
      }
    } catch (err) {
      console.error("Failed to rename session:", err);
    } finally {
      setEditingSessionId(null);
      setEditingTitle("");
    }
  }

  async function handleDeleteSession(e: React.MouseEvent, targetId: string) {
    e.stopPropagation();
    if (deletingSessionId) return;

    const confirmed = window.confirm("Are you sure you want to delete this chat?");
    if (!confirmed) return;

    setDeletingSessionId(targetId);
    try {
      const res = await fetch(`/api/sessions/${targetId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.id !== targetId));
        if (sessionId === targetId) {
          if (isBusy) stop();
          setSessionId(null);
          setMessages([]);
          setVisibleError(null);
        }
        if (editingSessionId === targetId) {
          setEditingSessionId(null);
          setEditingTitle("");
        }
      }
    } catch (err) {
      console.error("Failed to delete session:", err);
    } finally {
      setDeletingSessionId(null);
    }
  }

  function handleSend(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    setVisibleError(null);
    const activeModel = modelName.trim() || DEFAULT_MODEL_ID;
    sendMessage(
      { text: trimmed },
      {
        headers: {
          ...(customBaseUrl.trim() ? { "x-base-url": customBaseUrl.trim() } : {}),
        },
        body: { model: activeModel, system: systemPrompt, sessionId },
      }
    );
    setInput("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    handleSend(input);
  }

  function handleCopy(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  const activeModelDisplay = modelName.trim() || DEFAULT_MODEL_ID;

  return (
    <div
      className={`relative flex h-screen w-full overflow-hidden transition-colors duration-200 ${
        darkMode ? "bg-[#090D17] text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r backdrop-blur-xl transition-all duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } ${
          darkMode
            ? "border-white/10 bg-[#111827]/95"
            : "border-slate-200 bg-white/95"
        }`}
      >
        <div
          className={`flex items-center justify-between border-b p-4 ${
            darkMode ? "border-white/10" : "border-slate-200"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-white shadow-lg shadow-indigo-500/25">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">Nova AI</div>
              <div
                className={`text-[11px] ${
                  darkMode ? "text-slate-400" : "text-slate-500"
                }`}
              >
                Next.js + OpenAI
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className={`rounded-lg p-1.5 lg:hidden ${
              darkMode
                ? "text-slate-400 hover:bg-white/10"
                : "text-slate-500 hover:bg-slate-100"
            }`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2.5 p-3">
          <button
            type="button"
            onClick={() => {
              if (isBusy) stop();
              setMessages([]);
              setSessionId(null);
              setEditingSessionId(null);
              setVisibleError(null);
              setSidebarOpen(false);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2.5 text-sm font-medium text-white shadow-md shadow-indigo-600/20 transition hover:from-indigo-500 hover:to-violet-500"
          >
            <Plus className="h-4 w-4" />
            <span>New Chat</span>
          </button>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500 ${
                darkMode
                  ? "border-white/10 bg-white/5 text-slate-100 placeholder:text-slate-500"
                  : "border-slate-200 bg-slate-100/80 text-slate-900 placeholder:text-slate-400"
              }`}
            />
          </div>
        </div>

        <div className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Previous Chats
        </div>
        <div className="no-scrollbar flex-1 space-y-1 overflow-y-auto px-2.5">
          {sessions.length === 0 ? (
            <div
              className={`rounded-xl px-3 py-4 text-center text-xs ${
                darkMode ? "text-slate-500" : "text-slate-400"
              }`}
            >
              No saved chats yet.
            </div>
          ) : (
            sessions.map((item) => {
              const isActive = item.id === sessionId;
              const isLoadingThis = loadingSessionId === item.id;
              const isEditingThis = editingSessionId === item.id;
              const isDeletingThis = deletingSessionId === item.id;

              return (
                <div
                  key={item.id}
                  onClick={() => handleSelectSession(item.id)}
                  className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition ${
                    isActive
                      ? darkMode
                        ? "bg-indigo-500/20 font-semibold text-indigo-200"
                        : "bg-indigo-50 font-semibold text-indigo-700"
                      : darkMode
                      ? "text-slate-300 hover:bg-white/5"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {isEditingThis ? (
                    <form
                      onSubmit={(e) => saveRename(e, item.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="flex min-w-0 flex-1 items-center gap-1"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") cancelRenaming();
                        }}
                        className={`min-w-0 flex-1 rounded-lg border px-2 py-1 text-xs outline-none focus:border-indigo-500 ${
                          darkMode
                            ? "border-white/20 bg-slate-900 text-slate-100"
                            : "border-slate-300 bg-white text-slate-900"
                        }`}
                      />
                      <button
                        type="submit"
                        title="Save"
                        className="rounded-md p-1 text-emerald-500 hover:bg-emerald-500/15"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={cancelRenaming}
                        title="Cancel"
                        className="rounded-md p-1 text-slate-400 hover:bg-white/10"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  ) : (
                    <>
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        {isLoadingThis ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-400" />
                        ) : (
                          <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-75" />
                        )}
                        <span className="truncate">{item.title || "New Chat"}</span>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => startRenaming(e, item)}
                          title="Rename chat"
                          className={`rounded-md p-1 transition ${
                            darkMode
                              ? "text-slate-400 hover:bg-white/10 hover:text-slate-100"
                              : "text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                          }`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteSession(e, item.id)}
                          disabled={isDeletingThis}
                          title="Delete chat"
                          className={`rounded-md p-1 transition ${
                            darkMode
                              ? "text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                              : "text-slate-500 hover:bg-rose-100 hover:text-rose-600"
                          }`}
                        >
                          {isDeletingThis ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-400" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div
          className={`border-t p-3 ${
            darkMode ? "border-white/10" : "border-slate-200"
          }`}
        >
          <div
            className={`rounded-xl border p-3 ${
              darkMode
                ? "border-white/10 bg-white/5"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex shrink-0 items-center gap-1.5 font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Streaming Ready
              </span>
              <span
                className={`truncate rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                  darkMode
                    ? "bg-indigo-500/20 text-indigo-300"
                    : "bg-indigo-100 text-indigo-700"
                }`}
              >
                {activeModelDisplay}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Panel */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header
          className={`under-header-glow z-20 flex h-16 shrink-0 items-center justify-between border-b px-4 transition-colors ${
            darkMode
              ? "border-indigo-400/25 bg-[#090D17]/75"
              : "border-indigo-500/20 bg-white/80"
          }`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className={`rounded-xl p-2 lg:hidden ${
                darkMode
                  ? "text-slate-300 hover:bg-white/10"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <PanelLeft className="h-5 w-5" />
            </button>

            {/* Active Model Badge */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Change Model / API Settings"
              className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-semibold shadow-sm transition ${
                darkMode
                  ? "border-white/10 bg-white/5 text-slate-100 hover:bg-white/10"
                  : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400" />
              <span>{activeModelDisplay}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`rounded-xl border p-2 transition ${
                darkMode
                  ? "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
              title="Assistant & API Settings"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className={`rounded-xl border p-2 transition ${
                darkMode
                  ? "border-white/10 bg-white/5 text-amber-300 hover:bg-white/10"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
              }`}
              title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label="Toggle Theme"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Messages */}
        <main className="no-scrollbar flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto flex max-w-3xl flex-col gap-5">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-white shadow-lg shadow-indigo-500/30">
                  <Sparkles className="h-8 w-8" />
                </div>
                <h1 className="mb-2 bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 bg-clip-text text-3xl font-extrabold text-transparent">
                  How can I help you today?
                </h1>
                <p
                  className={`mb-8 max-w-md text-sm ${
                    darkMode ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  Choose a starter prompt below or type your question to start streaming.
                </p>
                <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  {SUGGESTIONS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => handleSend(item.prompt)}
                        className={`group flex items-start gap-3 rounded-2xl border p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-400 ${
                          darkMode
                            ? "border-white/10 bg-[#111827]/85"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition group-hover:bg-indigo-500 group-hover:text-white ${
                            darkMode
                              ? "bg-indigo-500/15 text-indigo-300"
                              : "bg-indigo-50 text-indigo-600"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-sm font-bold">{item.title}</div>
                          <div
                            className={`mt-1 text-xs ${
                              darkMode ? "text-slate-400" : "text-slate-500"
                            }`}
                          >
                            {item.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const textContent = (m.parts || [])
                  .filter((p) => p.type === "text")
                  .map((p) => p.text)
                  .join("");
                const isUser = m.role === "user";

                return (
                  <div key={m.id} className="flex gap-3">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        isUser
                          ? darkMode
                            ? "bg-white/10 text-slate-200"
                            : "bg-slate-200 text-slate-700"
                          : "bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-white shadow-md shadow-indigo-500/20"
                      }`}
                    >
                      {isUser ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`mb-1 text-[11px] font-semibold ${
                          darkMode ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        {isUser ? "You" : "Nova AI"}
                      </div>
                      <div
                        className={`whitespace-pre-wrap rounded-2xl rounded-tl-sm border px-4 py-3 text-sm leading-7 ${
                          isUser
                            ? darkMode
                              ? "inline-block border-indigo-500/30 bg-indigo-500/15 text-slate-100"
                              : "inline-block border-indigo-200 bg-indigo-50 text-slate-900"
                            : darkMode
                            ? "border-white/10 bg-[#111827]/90 text-slate-100 shadow-sm"
                            : "border-slate-200 bg-white text-slate-800 shadow-sm"
                        }`}
                      >
                        {textContent}
                      </div>
                      {!isUser && !isBusy && textContent && (
                        <button
                          type="button"
                          onClick={() => handleCopy(m.id, textContent)}
                          className={`mt-1.5 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition ${
                            darkMode
                              ? "text-slate-400 hover:bg-white/10 hover:text-slate-200"
                              : "text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"
                          }`}
                        >
                          {copiedId === m.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {/* Loading Indicator */}
            {status === "submitted" && (
              <div className="flex items-center gap-2.5 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                <span>Waiting for {activeModelDisplay}...</span>
              </div>
            )}

            {/* Auto-dismissing Error Banner */}
            {visibleError && (
              <div
                className={`flex items-start justify-between gap-2.5 rounded-2xl border p-4 text-xs transition-opacity duration-300 ${
                  darkMode
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                    : "border-rose-200 bg-rose-50 text-rose-700"
                }`}
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold">API Request Failed</div>
                    <div className="mt-1 wrap-break-word font-mono text-[11px]">
                      {visibleError}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setVisibleError(null)}
                  aria-label="Dismiss error"
                  className="rounded-lg p-1 opacity-70 transition hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </main>

        {/* Composer */}
        <footer
          className={`border-t px-4 py-4 backdrop-blur-xl transition-colors ${
            darkMode
              ? "border-white/10 bg-[#090D17]/85"
              : "border-slate-200 bg-white/85"
          }`}
        >
          <form
            onSubmit={handleSubmit}
            className={`mx-auto flex max-w-3xl flex-col rounded-2xl border shadow-lg focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 ${
              darkMode
                ? "border-white/15 bg-[#111827]"
                : "border-slate-300 bg-white"
            }`}
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(input);
                }
              }}
              placeholder="Ask anything... (Enter to send, Shift+Enter for new line)"
              disabled={isBusy}
              className={`no-scrollbar max-h-40 w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm outline-none ${
                darkMode
                  ? "text-slate-100 placeholder:text-slate-500"
                  : "text-slate-900 placeholder:text-slate-400"
              }`}
            />
            <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
              <span className="inline-flex items-center gap-1 px-2 text-xs text-slate-400">
                <Paperclip className="h-3.5 w-3.5" />
                <span>{input.length} chars</span>
              </span>
              <div className="flex items-center gap-2">
                {isBusy ? (
                  <button
                    type="button"
                    onClick={() => stop()}
                    className="flex items-center gap-1.5 rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/25"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-40"
                    aria-label="Send message"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </form>
        </footer>
      </div>

      {/* Settings Modal */}
      {settingsOpen && (
        <div
          onClick={() => setSettingsOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border p-5 shadow-2xl ${
              darkMode
                ? "border-white/10 bg-[#111827] text-slate-100"
                : "border-slate-200 bg-white text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Assistant & API Settings</h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className={`rounded-lg p-1 text-slate-400 ${
                  darkMode ? "hover:bg-white/10" : "hover:bg-slate-100"
                }`}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3" dir="ltr">
              <div>
                <label
                  className={`mb-1 block text-xs font-semibold ${
                    darkMode ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  Base URL
                </label>
                <input
                  type="text"
                  value={customBaseUrl}
                  onChange={(e) => setCustomBaseUrl(e.target.value)}
                  placeholder="https://1xai.ir/v1"
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-indigo-500 ${
                    darkMode
                      ? "border-white/10 bg-white/5 text-slate-100 placeholder:text-slate-500"
                      : "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400"
                  }`}
                />
              </div>

              <div>
                <label
                  className={`mb-1 block text-xs font-semibold ${
                    darkMode ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  API Key
                </label>
                <input
                  type="password"
                  autoComplete="off"
                  value={customApiKey}
                  onChange={(e) => setCustomApiKey(e.target.value)}
                  placeholder="sk-..."
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-indigo-500 ${
                    darkMode
                      ? "border-white/10 bg-white/5 text-slate-100 placeholder:text-slate-500"
                      : "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400"
                  }`}
                />
              </div>

              <div>
                <label
                  className={`mb-1 block text-xs font-semibold ${
                    darkMode ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  Model ID
                </label>
                <input
                  type="text"
                  list="provider-models-list"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder={DEFAULT_MODEL_ID}
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-indigo-500 ${
                    darkMode
                      ? "border-white/10 bg-white/5 text-slate-100 placeholder:text-slate-500"
                      : "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400"
                  }`}
                />
                <datalist id="provider-models-list">
                  {availableModels.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={saveProviderSettings}
                  className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
                >
                  Save Provider
                </button>
                <button
                  type="button"
                  onClick={handleFetchModels}
                  disabled={isFetchingModels}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                    darkMode
                      ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isFetchingModels ? "animate-spin" : ""}`}
                  />
                  <span>{isFetchingModels ? "Loading..." : "Fetch Models"}</span>
                </button>
              </div>

              {providerStatus && (
                <p
                  className={`text-xs ${
                    darkMode ? "text-indigo-300" : "text-indigo-600"
                  }`}
                >
                  {providerStatus}
                </p>
              )}
            </div>

            <div
              className={`border-t pt-3 ${
                darkMode ? "border-white/10" : "border-slate-200"
              }`}
            >
              <label
                className={`mb-1.5 block text-xs font-semibold ${
                  darkMode ? "text-slate-300" : "text-slate-600"
                }`}
              >
                System Prompt
              </label>
              <textarea
                rows={3}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                className={`w-full rounded-xl border p-3 text-xs leading-6 outline-none focus:border-indigo-500 ${
                  darkMode
                    ? "border-white/10 bg-white/5 text-slate-100"
                    : "border-slate-200 bg-slate-50 text-slate-900"
                }`}
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  await saveProviderSettings();
                  setSettingsOpen(false);
                }}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}