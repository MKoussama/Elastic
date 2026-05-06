import { useState, useRef, useEffect, useCallback } from "react";
import { MessageCircle, X, ChevronDown, Shield, Trash2, Send } from "lucide-react";
import { ChatMessage, streamChat } from "@/api/chat";
import { MessageBubble } from "./MessageBubble";
import { TypingIndicator } from "./TypingIndicator";

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "👋 Hello! I'm your Security AI Assistant powered by Azure OpenAI.\n\nI can help you:\n- 🔍 Analyze security logs and events\n- 🛡️ Investigate suspicious IPs\n- 🎯 Detect attack patterns\n- 📊 Summarize threat statistics\n- 🚨 Explain critical alerts\n\nAsk me anything about your security data!",
  timestamp: new Date(),
};

const QUICK_ACTIONS = [
  { label: "📊 Security Overview", query: "Give me a summary of the current security status" },
  { label: "🔴 Critical Alerts", query: "Show me the critical alerts from the last 24 hours" },
  { label: "🎯 Brute Force?", query: "Are there any brute force attacks detected?" },
  { label: "📈 Top Threats", query: "Who are the top threat actors right now?" },
];

let idCounter = 0;
function makeId() {
  return `msg-${Date.now()}-${++idCounter}`;
}

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [hasUserSent, setHasUserSent] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastRetryRef = useRef<{ messages: ChatMessage[] } | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      setIsClosing(false);
      setHasUnread(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === "C") {
        e.preventDefault();
        handleToggle();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen]);

  const handleToggle = useCallback(() => {
    if (isOpen) {
      setIsClosing(true);
      setTimeout(() => {
        setIsOpen(false);
        setIsVisible(false);
        setIsClosing(false);
      }, 200);
    } else {
      setIsOpen(true);
    }
  }, [isOpen]);

  const sendMessage = useCallback(
    async (content: string, history?: ChatMessage[]) => {
      const trimmed = content.trim();
      if (!trimmed || isTyping) return;

      setHasUserSent(true);
      setInput("");
      setShowClearConfirm(false);

      const userMsg: ChatMessage = {
        id: makeId(),
        role: "user",
        content: trimmed,
        timestamp: new Date(),
      };

      const currentMessages = history ?? messages;
      const newMessages = [...currentMessages, userMsg];
      setMessages(newMessages);

      const aiMsgId = makeId();
      setIsTyping(true);

      const contextMessages = newMessages.slice(-20);
      lastRetryRef.current = { messages: newMessages };

      let firstToken = true;

      await streamChat(
        contextMessages,
        (token) => {
          if (firstToken) {
            firstToken = false;
            setIsTyping(false);
            setMessages((prev) => [
              ...prev,
              { id: aiMsgId, role: "assistant", content: token, timestamp: new Date() },
            ]);
          } else {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === aiMsgId ? { ...m, content: m.content + token } : m
              )
            );
          }
        },
        () => {
          setIsTyping(false);
          if (!isOpen) setHasUnread(true);
        },
        (error) => {
          setIsTyping(false);
          setMessages((prev) => [
            ...prev,
            {
              id: makeId(),
              role: "assistant",
              content: error.includes("not configured")
                ? "⚠️ Azure OpenAI not configured. Contact your administrator."
                : "Sorry, I couldn't connect to the AI service. Please try again.",
              timestamp: new Date(),
              isError: true,
            },
          ]);
          if (!isOpen) setHasUnread(true);
        }
      );
    },
    [messages, isTyping, isOpen]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const clearConversation = () => {
    setMessages([WELCOME_MESSAGE]);
    setHasUserSent(false);
    setIsTyping(false);
    setShowClearConfirm(false);
  };

  const charCount = input.length;

  return (
    <>
      {isVisible && (
        <div
          className={isClosing ? "chat-close" : "chat-open"}
          style={{
            position: "fixed",
            bottom: 84,
            right: 24,
            width: 380,
            height: 520,
            background: "rgba(10, 14, 26, 0.97)",
            border: "1px solid rgba(0, 212, 255, 0.25)",
            borderRadius: 16,
            backdropFilter: "blur(20px)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.6), 0 0 40px rgba(0,212,255,0.08)",
            display: "flex",
            flexDirection: "column",
            zIndex: 9999,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 16px",
              background: "rgba(0, 212, 255, 0.05)",
              borderBottom: "1px solid rgba(0, 212, 255, 0.15)",
              flexShrink: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Shield size={16} style={{ color: "#00d4ff" }} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#f9fafb" }}>Security AI</div>
                <div style={{ fontSize: 10, color: "rgba(156,163,175,0.7)" }}>Powered by Azure OpenAI</div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    background: "#22c55e",
                    boxShadow: "0 0 6px #22c55e",
                    animation: "pulseGreen 2s infinite",
                  }}
                />
                <span style={{ fontSize: 11, color: "#86efac" }}>Online</span>
              </div>

              {showClearConfirm ? (
                <div style={{ display: "flex", gap: 4 }}>
                  <button
                    onClick={clearConversation}
                    style={{ fontSize: 10, color: "#ef4444", background: "none", border: "none", cursor: "pointer", padding: "2px 6px", borderRadius: 4, border: "1px solid rgba(239,68,68,0.3)" }}
                  >
                    Clear
                  </button>
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    style={{ fontSize: 10, color: "#9ca3af", background: "none", border: "none", cursor: "pointer", padding: "2px 6px" }}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowClearConfirm(true)}
                  title="Clear conversation"
                  style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(156,163,175,0.5)", display: "flex", alignItems: "center", padding: 4 }}
                >
                  <Trash2 size={13} />
                </button>
              )}

              <button
                onClick={handleToggle}
                title="Minimize"
                style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(156,163,175,0.6)", display: "flex", alignItems: "center", padding: 4 }}
              >
                <ChevronDown size={16} />
              </button>

              <button
                onClick={handleToggle}
                title="Close"
                style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(156,163,175,0.6)", display: "flex", alignItems: "center", padding: 4 }}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div
            className="chat-messages"
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                onRetry={
                  msg.isError && lastRetryRef.current
                    ? () => {
                        const prev = lastRetryRef.current;
                        if (!prev) return;
                        const withoutError = messages.filter((m) => m.id !== msg.id);
                        const lastUser = [...withoutError].reverse().find((m) => m.role === "user");
                        if (lastUser) {
                          const withoutLast = withoutError.filter((m) => m.id !== lastUser.id);
                          sendMessage(lastUser.content, withoutLast);
                        }
                      }
                    : undefined
                }
              />
            ))}

            {isTyping && <TypingIndicator />}

            {!hasUserSent && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                {QUICK_ACTIONS.map((action) => (
                  <button
                    key={action.label}
                    onClick={() => sendMessage(action.query)}
                    style={{
                      fontSize: 11,
                      padding: "5px 10px",
                      borderRadius: 20,
                      border: "1px solid rgba(0,212,255,0.3)",
                      background: "rgba(0,212,255,0.05)",
                      color: "#00d4ff",
                      cursor: "pointer",
                      transition: "all 0.15s",
                    }}
                    onMouseOver={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background = "rgba(0,212,255,0.15)";
                    }}
                    onMouseOut={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background = "rgba(0,212,255,0.05)";
                    }}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div
            style={{
              padding: "12px 16px",
              borderTop: "1px solid rgba(0,212,255,0.1)",
              flexShrink: 0,
              background: "rgba(10,14,26,0.8)",
            }}
          >
            {charCount > 400 && (
              <div style={{ fontSize: 10, color: charCount >= 500 ? "#ef4444" : "#9ca3af", textAlign: "right", marginBottom: 4 }}>
                {charCount}/500
              </div>
            )}
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, 500))}
                onKeyDown={handleKeyDown}
                placeholder="Ask about your security data..."
                rows={1}
                style={{
                  flex: 1,
                  background: "rgba(31, 41, 55, 0.6)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 10,
                  padding: "9px 12px",
                  color: "#f9fafb",
                  fontSize: 13,
                  resize: "none",
                  outline: "none",
                  fontFamily: "inherit",
                  lineHeight: 1.4,
                  maxHeight: 80,
                  overflowY: "auto",
                  transition: "border-color 0.2s, box-shadow 0.2s",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = "rgba(0, 212, 255, 0.5)";
                  e.currentTarget.style.boxShadow = "0 0 0 2px rgba(0,212,255,0.1)";
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || isTyping}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background:
                    !input.trim() || isTyping
                      ? "rgba(75,85,99,0.5)"
                      : "linear-gradient(135deg, #00d4ff, #0066ff)",
                  border: "none",
                  cursor: !input.trim() || isTyping ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  transition: "background 0.2s",
                }}
              >
                <Send size={15} style={{ color: "white" }} />
              </button>
            </div>
            <div style={{ fontSize: 10, color: "rgba(107,114,128,0.6)", textAlign: "center", marginTop: 6 }}>
              Enter to send · Shift+Enter for new line · Ctrl+Shift+C to toggle
            </div>
          </div>
        </div>
      )}

      <button
        onClick={handleToggle}
        title="Security AI Assistant"
        className={!isOpen && hasUnread ? "pulse-ring" : ""}
        style={{
          position: "fixed",
          bottom: 24,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #00d4ff, #0066ff)",
          border: "none",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 4px 24px rgba(0,212,255,0.35)",
          zIndex: 10000,
          transition: "transform 0.2s, box-shadow 0.2s",
        }}
        onMouseOver={(e) => {
          (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.08)";
          (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 6px 32px rgba(0,212,255,0.5)";
        }}
        onMouseOut={(e) => {
          (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
          (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 4px 24px rgba(0,212,255,0.35)";
        }}
      >
        {isOpen ? (
          <ChevronDown size={22} style={{ color: "white" }} />
        ) : (
          <MessageCircle size={24} style={{ color: "white" }} />
        )}
        {!isOpen && hasUnread && (
          <div
            style={{
              position: "absolute",
              top: 6,
              right: 6,
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: "#ef4444",
              border: "2px solid #0a0e1a",
            }}
          />
        )}
      </button>

      <style>{`
        @keyframes pulseGreen {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @media (max-width: 768px) {
          .chat-widget-window {
            width: calc(100vw - 16px) !important;
            height: 90vh !important;
            bottom: 80px !important;
            right: 8px !important;
            left: 8px !important;
          }
        }
      `}</style>
    </>
  );
}
