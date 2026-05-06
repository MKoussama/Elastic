import { ChatMessage } from "@/api/chat";

function renderMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const lines = text.split("\n");
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith("```")) {
      const lang = line.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      nodes.push(
        <pre key={i} className="ai-message-pre">
          <code className={lang ? `language-${lang}` : ""}>{codeLines.join("\n")}</code>
        </pre>
      );
      i++;
      continue;
    }

    if (line.match(/^(\d+)\.\s/)) {
      const items: string[] = [];
      while (i < lines.length && lines[i].match(/^(\d+)\.\s/)) {
        items.push(lines[i].replace(/^\d+\.\s/, ""));
        i++;
      }
      nodes.push(
        <ol key={i} style={{ paddingLeft: 16, margin: "4px 0", listStyleType: "decimal" }}>
          {items.map((item, idx) => (
            <li key={idx} style={{ marginBottom: 2 }}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    if (line.startsWith("- ") || line.startsWith("• ")) {
      const items: string[] = [];
      while (i < lines.length && (lines[i].startsWith("- ") || lines[i].startsWith("• "))) {
        items.push(lines[i].slice(2));
        i++;
      }
      nodes.push(
        <ul key={i} style={{ paddingLeft: 16, margin: "4px 0", listStyleType: "disc" }}>
          {items.map((item, idx) => (
            <li key={idx} style={{ marginBottom: 2 }}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (line.trim() === "") {
      nodes.push(<br key={i} />);
    } else {
      nodes.push(<p key={i} style={{ margin: "2px 0" }}>{renderInline(line)}</p>);
    }
    i++;
  }

  return nodes;
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="ai-message-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

interface MessageBubbleProps {
  message: ChatMessage;
  onRetry?: () => void;
}

export function MessageBubble({ message, onRetry }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const time = message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  if (isUser) {
    return (
      <div className="flex justify-end chat-message-enter" style={{ marginBottom: 12 }}>
        <div style={{ maxWidth: "80%", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
          <div
            style={{
              background: "linear-gradient(135deg, #00d4ff, #0066ff)",
              color: "white",
              borderRadius: "16px 16px 4px 16px",
              padding: "10px 14px",
              fontSize: 13,
              lineHeight: 1.5,
              wordBreak: "break-word",
              whiteSpace: "pre-wrap",
            }}
          >
            {message.content}
          </div>
          <span style={{ fontSize: 10, color: "rgba(156,163,175,0.6)" }}>{time}</span>
        </div>
      </div>
    );
  }

  if (message.isError) {
    return (
      <div className="flex items-start gap-2 chat-message-enter" style={{ marginBottom: 12 }}>
        <div
          className="flex items-center justify-center rounded-full text-[10px] font-bold shrink-0 mt-0.5"
          style={{ width: 20, height: 20, background: "#ef4444", color: "white" }}
        >
          !
        </div>
        <div style={{ maxWidth: "85%", display: "flex", flexDirection: "column", gap: 4 }}>
          <div
            style={{
              background: "rgba(239,68,68,0.15)",
              border: "1px solid rgba(239,68,68,0.3)",
              color: "#fca5a5",
              borderRadius: "16px 16px 16px 4px",
              padding: "10px 14px",
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            {message.content}
          </div>
          {onRetry && (
            <button
              onClick={onRetry}
              style={{
                alignSelf: "flex-start",
                fontSize: 11,
                color: "#00d4ff",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 0,
                textDecoration: "underline",
              }}
            >
              Retry
            </button>
          )}
          <span style={{ fontSize: 10, color: "rgba(156,163,175,0.6)" }}>{time}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2 chat-message-enter" style={{ marginBottom: 12 }}>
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
      <div style={{ maxWidth: "85%", display: "flex", flexDirection: "column", gap: 4 }}>
        <div
          className="ai-message"
          style={{
            background: "rgba(31, 41, 55, 0.9)",
            border: "1px solid rgba(255,255,255,0.08)",
            color: "#f9fafb",
            borderRadius: "16px 16px 16px 4px",
            padding: "10px 14px",
            fontSize: 13,
            lineHeight: 1.6,
            wordBreak: "break-word",
          }}
        >
          {renderMarkdown(message.content)}
        </div>
        <span style={{ fontSize: 10, color: "rgba(156,163,175,0.6)" }}>{time}</span>
      </div>
    </div>
  );
}
