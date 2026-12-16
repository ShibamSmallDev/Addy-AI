import { useEffect, useRef, useState } from "react";
import {
  X,
  Copy,
  RefreshCw,
  Pencil,
  Send,
  Check,
  MessageSquare,
  Plus,
  Search,
  PanelLeft,
  Mic,
  Sparkles,
  Bot,
  User,
  Trash2,
  Clock,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { formatDate, formatDuration } from "../lib/sessionFormat";

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: number;
}

interface SessionSummary {
  id: string;
  title: string;
  startTime: number;
  endTime: number | null;
  mode: string;
  messageCount: number;
  summary: string | null;
}

interface TextChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  onSend: (text: string) => void;
  onRegenerate: () => void;
  onEditMessage: (id: string, newText: string) => void;
  onNewSession: () => void;
  isStreaming: boolean;
  sessions: SessionSummary[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onRefreshSessions: () => void;
}

export function TextChatPanel({
  isOpen,
  onClose,
  messages,
  onSend,
  onRegenerate,
  onEditMessage,
  onNewSession,
  isStreaming,
  sessions,
  activeSessionId,
  onSelectSession,
  onRefreshSessions,
}: TextChatPanelProps) {
  const [input, setInput] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showRail, setShowRail] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSummary, setShowSummary] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (isOpen) onRefreshSessions();
  }, [isOpen, onRefreshSessions]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  const filteredSessions = sessions.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) ||
      (s.summary || "").toLowerCase().includes(q) ||
      formatDate(s.startTime).toLowerCase().includes(q)
    );
  });

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      /* ignore */
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    onSend(trimmed);
  };

  const handleEditSave = (id: string) => {
    const trimmed = editText.trim();
    if (!trimmed) return;
    onEditMessage(id, trimmed);
    setEditingId(null);
    setEditText("");
  };

  const startEdit = (msg: ChatMessage) => {
    setEditingId(msg.id);
    setEditText(msg.text);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText("");
  };

  const formatBubbleTime = (ts: number) => {
    if (!ts) return "";
    try {
      return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, x: "100%" }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: "100%" }}
          transition={{ type: "spring", damping: 28, stiffness: 280 }}
          className="fixed inset-y-0 right-0 w-full sm:w-[680px] z-50 flex bg-[#09090f]/95 backdrop-blur-2xl border-l border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.85)] overflow-hidden font-sans text-slate-200"
        >
          {/* Left Session Rail */}
          <div
            className={`${
              showRail ? "flex" : "hidden"
            } sm:flex flex-col w-52 sm:w-60 shrink-0 border-r border-white/10 bg-[#07070c]/90 backdrop-blur-xl h-full overflow-hidden relative z-20`}
          >
            {/* Rail Header */}
            <div className="p-3.5 border-b border-white/10 shrink-0 relative z-10 space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <MessageSquare size={14} className="text-white/70" />
                  <span className="text-xs font-semibold text-white/90 font-display">
                    Conversations
                  </span>
                </div>
                <button
                  onClick={() => setShowRail(false)}
                  className="p-1 rounded-md hover:bg-white/5 text-slate-400 hover:text-white transition cursor-pointer sm:hidden"
                  title="Hide Sidebar"
                >
                  <X size={13} />
                </button>
              </div>

              {/* New Chat Button */}
              <button
                onClick={() => {
                  onNewSession();
                  setSearchQuery("");
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-cyan-500/35 text-slate-200 hover:text-white text-[12px] font-medium transition-all duration-200 shadow-sm hover:shadow-[0_0_15px_rgba(34,211,238,0.12)] cursor-pointer group"
              >
                <Plus size={14} className="text-cyan-400 group-hover:rotate-90 transition-transform duration-300" />
                <span>New Conversation</span>
              </button>

              {/* Search Box */}
              <div className="relative">
                <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-white/10 bg-black/40 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60 focus:bg-black/60 transition-all font-mono"
                  placeholder="Search chats..."
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
                  >
                    <X size={10} />
                  </button>
                )}
              </div>
            </div>

            {/* Session List */}
            <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-1 scrollbar-thin relative z-10">
              {filteredSessions.length === 0 && (
                <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                  <MessageSquare size={22} className="text-slate-600 mb-2 opacity-50" />
                  <p className="text-[11px] text-slate-500 font-mono">
                    {searchQuery ? "No matching chats" : "No conversation history"}
                  </p>
                  <p className="text-[10px] text-slate-600 mt-1">
                    {searchQuery ? "Try a different keyword" : "Start a new session to begin"}
                  </p>
                </div>
              )}

              {filteredSessions.map((s) => {
                const isActive = activeSessionId === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => onSelectSession(s.id)}
                    className={`w-full text-left p-2.5 rounded-xl transition-all duration-200 text-[11px] relative cursor-pointer group ${
                      isActive
                        ? "bg-cyan-500/10 border border-cyan-500/25 shadow-[0_0_15px_rgba(34,211,238,0.08)]"
                        : "hover:bg-white/[0.04] border border-transparent hover:border-white/5"
                    }`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]" />
                    )}
                    <div
                      className={`truncate font-medium transition-colors ${
                        isActive ? "text-cyan-200" : "text-slate-300 group-hover:text-white"
                      }`}
                    >
                      {s.title}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 text-[9px] text-slate-400 font-mono">
                      {s.mode === "voice" ? (
                        <span className="flex items-center gap-0.5 text-emerald-400">
                          <Mic size={9} />
                          <span>voice</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-0.5 text-amber-400">
                          <MessageSquare size={9} />
                          <span>text</span>
                        </span>
                      )}
                      <span>·</span>
                      <span>{s.messageCount} msgs</span>
                      <span>·</span>
                      <span className="truncate">{formatDate(s.startTime)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Chat Panel */}
          <div className="flex-1 flex flex-col min-w-0 bg-[#0b0b12]/75 relative">
            {/* Main Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0 bg-black/25 backdrop-blur-md relative z-10">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowRail(!showRail)}
                  className="p-1.5 rounded-lg border border-white/10 hover:border-white/20 bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-white transition cursor-pointer"
                  title="Toggle conversation list"
                >
                  <PanelLeft size={14} />
                </button>
                <div>
                  <h2 className="text-sm font-semibold text-white tracking-wide flex items-center gap-2">
                    <span className="truncate max-w-[240px] sm:max-w-[320px]">
                      {activeSession?.title || "Conversation"}
                    </span>
                  </h2>
                  <p className="text-[10px] text-white/40 font-mono mt-0.5 flex items-center gap-1.5">
                    {activeSession ? (
                      <>
                        <Clock size={10} className="text-cyan-400/60" />
                        <span>
                          {activeSession.messageCount} msgs ·{" "}
                          {formatDuration(activeSession.startTime, activeSession.endTime)}
                        </span>
                      </>
                    ) : (
                      <span>{messages.length} messages active</span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    if (confirm("Clear messages and start a fresh session?")) onNewSession();
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-white/10 hover:border-cyan-500/30 bg-white/[0.03] hover:bg-cyan-500/10 text-white/60 hover:text-cyan-300 text-[10px] font-mono transition-all cursor-pointer flex items-center gap-1"
                  title="Start New Session"
                >
                  <Plus size={11} />
                  <span>NEW</span>
                </button>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg border border-white/10 hover:border-white/20 bg-white/[0.03] hover:bg-white/[0.08] text-white/50 hover:text-white transition-all cursor-pointer"
                  title="Close Drawer"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Active Session Context Banner */}
            {activeSession?.summary && showSummary && (
              <div className="px-5 pt-3 relative z-10 shrink-0">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-white/70">
                      Session summary
                    </span>
                    <button
                      onClick={() => setShowSummary(false)}
                      className="p-1 rounded text-slate-400 hover:text-white transition cursor-pointer"
                      title="Dismiss"
                    >
                      <X size={12} />
                    </button>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 line-clamp-2 leading-relaxed font-sans">
                    {activeSession.summary}
                  </p>
                </div>
              </div>
            )}

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 scrollbar-thin relative z-10">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center py-16">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500/15 via-purple-500/10 to-transparent border border-white/10 flex items-center justify-center mb-3 shadow-[0_0_30px_rgba(34,211,238,0.12)]">
                    <Sparkles size={24} className="text-cyan-300 animate-pulse" />
                  </div>
                  <h3 className="text-sm font-display font-medium text-white tracking-wide">
                    Addy High-Fidelity Assistant
                  </h3>
                  <p className="text-[11px] text-slate-400 max-w-xs mt-1 font-sans">
                    Ask questions, trigger desktop automation, review system logs, or resume previous chats.
                  </p>
                  <div className="mt-4 flex gap-2">
                    <span className="text-[10px] font-mono text-cyan-400/80 bg-cyan-500/10 px-2.5 py-1 rounded-full border border-cyan-500/20">
                      Markdown ready
                    </span>
                    <span className="text-[10px] font-mono text-purple-400/80 bg-purple-500/10 px-2.5 py-1 rounded-full border border-purple-500/20">
                      OS Control linked
                    </span>
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {editingId === msg.id ? (
                    /* Inline message editing */
                    <div className="w-full max-w-[85%] bg-slate-900/90 border border-cyan-500/35 rounded-2xl p-3.5 shadow-[0_0_25px_rgba(34,211,238,0.12)]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold">
                          Edit Message
                        </span>
                        <span className="text-[9px] font-mono text-slate-500">Esc to cancel</span>
                      </div>
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleEditSave(msg.id);
                          } else if (e.key === "Escape") {
                            cancelEdit();
                          }
                        }}
                        className="w-full bg-black/60 border border-white/10 rounded-xl p-3 text-xs text-white font-sans resize-none focus:outline-none focus:border-cyan-400/60 min-h-[85px] leading-relaxed"
                        autoFocus
                      />
                      <div className="flex justify-end gap-2 mt-2.5">
                        <button
                          onClick={cancelEdit}
                          className="px-3 py-1.5 text-[11px] font-mono text-slate-400 hover:text-white transition-colors rounded-lg hover:bg-white/5 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleEditSave(msg.id)}
                          className="px-3 py-1.5 text-[11px] font-mono text-cyan-200 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-[0_0_12px_rgba(34,211,238,0.2)]"
                        >
                          <Check size={12} />
                          <span>Save & Update</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Render Message Bubble */
                    <div
                      className={`max-w-[85%] sm:max-w-[78%] group flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      {/* Addy label */}
                      {msg.role === "model" && (
                        <div className="flex items-center gap-1.5 mb-1 ml-1">
                          <span className="text-[11px] font-medium text-white/55">
                            Addy
                          </span>
                        </div>
                      )}

                      {/* Chat bubble body */}
                      <div
                        className={`px-4 py-2.5 text-[13px] leading-relaxed transition-colors duration-150 relative ${
                          msg.role === "user"
                            ? "bg-white/12 border border-white/15 text-white rounded-2xl rounded-tr-sm"
                            : "bg-white/[0.05] border border-white/10 text-slate-100 rounded-2xl rounded-tl-sm"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                      </div>

                      {/* Footer: Timestamp & Action Buttons */}
                      <div
                        className={`flex items-center gap-2 mt-1 px-1 ${
                          msg.role === "user" ? "flex-row-reverse" : "flex-row"
                        }`}
                      >
                        {msg.timestamp > 0 && (
                          <span className="text-[10px] text-white/35 font-mono">
                            {formatBubbleTime(msg.timestamp)}
                          </span>
                        )}

                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <button
                            onClick={() => handleCopy(msg.text, msg.id)}
                            className="p-1 rounded-md hover:bg-white/10 text-white/40 hover:text-white transition-colors cursor-pointer"
                            title="Copy text"
                          >
                            {copiedId === msg.id ? (
                              <Check size={11} className="text-emerald-400" />
                            ) : (
                              <Copy size={11} />
                            )}
                          </button>

                          {msg.role === "user" && (
                            <button
                              onClick={() => startEdit(msg)}
                              className="p-1 rounded-md hover:bg-white/10 text-white/40 hover:text-cyan-300 transition-colors cursor-pointer"
                              title="Edit message"
                            >
                              <Pencil size={11} />
                            </button>
                          )}

                          {msg.role === "model" && (
                            <button
                              onClick={onRegenerate}
                              disabled={isStreaming}
                              className="p-1 rounded-md hover:bg-white/10 text-white/40 hover:text-purple-300 transition-colors disabled:opacity-30 cursor-pointer"
                              title="Regenerate response"
                            >
                              <RefreshCw size={11} className={isStreaming ? "animate-spin" : ""} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {/* Streaming Indicator */}
              {isStreaming && (
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-500/30 to-indigo-600/30 border border-purple-400/30 flex items-center justify-center text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.3)] shrink-0 mt-0.5">
                    <Sparkles size={11} className="text-purple-300 animate-spin" />
                  </div>
                  <div className="bg-purple-950/35 border border-purple-500/20 rounded-2xl rounded-tl-sm px-4 py-3 shadow-[0_4px_24px_rgba(168,85,247,0.08)] backdrop-blur-md">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce shadow-[0_0_8px_rgba(34,211,238,0.6)]"
                        style={{ animationDelay: "0ms" }}
                      />
                      <span
                        className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce shadow-[0_0_8px_rgba(34,211,238,0.6)]"
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className="w-2 h-2 rounded-full bg-purple-400 animate-bounce shadow-[0_0_8px_rgba(168,85,247,0.6)]"
                        style={{ animationDelay: "300ms" }}
                      />
                      <span className="text-[10px] font-mono text-slate-400 ml-1.5">
                        Addy is thinking...
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Input Bar: Sleek Floating Capsule */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-white/10 p-4 shrink-0 bg-gradient-to-t from-[#02050e] via-[#02050e]/90 to-transparent backdrop-blur-xl relative z-20"
            >
              <div className="flex items-center gap-2 bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-white/10 focus-within:border-cyan-400/50 focus-within:shadow-[0_0_30px_rgba(34,211,238,0.18)] transition-all px-4 py-2.5">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={isStreaming ? "Addy is responding..." : "Message Addy AI..."}
                  disabled={isStreaming}
                  className="flex-1 bg-transparent text-[13px] text-white placeholder-slate-500 focus:outline-none disabled:opacity-50 font-sans"
                />

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[9px] font-mono text-slate-500 hidden sm:inline-block">
                    Enter ↵
                  </span>
                  <button
                    type="submit"
                    disabled={!input.trim() || isStreaming}
                    className={`h-8 w-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                      input.trim() && !isStreaming
                        ? "bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-[0_0_15px_rgba(34,211,238,0.4)] hover:brightness-110 active:scale-95"
                        : "bg-white/5 text-slate-500 border border-white/5 opacity-50 cursor-not-allowed"
                    }`}
                    title="Send message"
                  >
                    <Send size={13} className={input.trim() && !isStreaming ? "translate-x-0.5" : ""} />
                  </button>
                </div>
              </div>
            </form>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
