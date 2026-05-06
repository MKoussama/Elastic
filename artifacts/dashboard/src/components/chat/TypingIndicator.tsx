export function TypingIndicator() {
  return (
    <div className="flex items-start gap-2 chat-message-enter">
      <div
        className="flex items-center justify-center rounded-full text-[10px] font-bold shrink-0 mt-0.5"
        style={{
          width: 20,
          height: 20,
          background: "linear-gradient(135deg, #00d4ff, #0066ff)",
          color: "white",
        }}
      >
        AI
      </div>
      <div
        className="flex flex-col gap-1"
        style={{ maxWidth: "85%" }}
      >
        <div
          className="flex items-center gap-2 px-4 py-3 rounded-2xl rounded-tl-sm"
          style={{
            background: "rgba(31, 41, 55, 0.9)",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div className="flex items-center gap-1">
            <div
              className="typing-dot rounded-full"
              style={{ width: 6, height: 6, background: "#00d4ff" }}
            />
            <div
              className="typing-dot rounded-full"
              style={{ width: 6, height: 6, background: "#00d4ff" }}
            />
            <div
              className="typing-dot rounded-full"
              style={{ width: 6, height: 6, background: "#00d4ff" }}
            />
          </div>
          <span className="text-xs" style={{ color: "rgba(156,163,175,0.8)" }}>
            Analyzing security data...
          </span>
        </div>
      </div>
    </div>
  );
}
