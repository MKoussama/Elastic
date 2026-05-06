import { Router } from "express";
import { getAllEvents, filterEventsByTimeRange } from "../../lib/mockData";
import { AzureOpenAI } from "openai";

const router: Router = Router();

const SYSTEM_PROMPT = `You are an expert cybersecurity analyst assistant integrated with an Elasticsearch Security Intelligence platform.

Your role:
- Analyze security questions from SOC analysts
- Interpret security log data, threat scores, and attack patterns
- Provide actionable recommendations and investigation steps
- Explain security events in clear, concise language
- Help with incident response and threat hunting queries

When given data context, analyze it and provide insights.
Always structure your responses with:
1. Quick summary (1-2 sentences)
2. Key findings (bullet points)
3. Recommended actions (numbered steps)

Keep responses concise but complete. Use security terminology accurately.
Format code or queries in markdown code blocks.`;

function buildSecurityContext(userMessage: string): string {
  const msgLower = userMessage.toLowerCase();
  const allEvents = getAllEvents();
  const events24h = filterEventsByTimeRange(allEvents, "last_24h");
  const parts: string[] = [];

  const ATTACK_IPS = new Set([
    "185.220.101.45", "45.33.32.156", "198.199.88.32", "103.21.244.0",
    "91.108.4.0", "194.165.16.72", "45.142.212.100", "162.247.74.201",
    "185.100.87.41", "23.129.64.201",
  ]);

  if (
    msgLower.includes("stats") ||
    msgLower.includes("overview") ||
    msgLower.includes("summary") ||
    msgLower.includes("dashboard") ||
    msgLower.includes("total") ||
    msgLower.includes("how many") ||
    msgLower.includes("security status")
  ) {
    const severityDist: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 };
    const attackerMap = new Map<string, number>();
    const typeMap = new Map<string, number>();
    let blocked = 0;

    for (const ev of events24h) {
      if (ev.severity) severityDist[ev.severity] = (severityDist[ev.severity] ?? 0) + 1;
      if (ev.outcome === "blocked") blocked++;
      if (ev.source_ip) attackerMap.set(ev.source_ip, (attackerMap.get(ev.source_ip) ?? 0) + 1);
      if (ev.event_type) typeMap.set(ev.event_type, (typeMap.get(ev.event_type) ?? 0) + 1);
    }

    const topAttackers = [...attackerMap.entries()]
      .filter(([ip]) => ATTACK_IPS.has(ip))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([ip, count]) => `${ip} (${count} events)`);

    const topTypes = [...typeMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([type, count]) => `${type}: ${count}`);

    parts.push(`DASHBOARD STATS (last 24h):
- Total events: ${events24h.length}
- Critical: ${severityDist.critical}, High: ${severityDist.high}, Medium: ${severityDist.medium}, Low: ${severityDist.low}
- Blocked connections: ${blocked}
- Top attackers: ${topAttackers.join(", ")}
- Top event types: ${topTypes.join(", ")}`);
  }

  if (
    msgLower.includes("brute force") ||
    msgLower.includes("brute-force") ||
    msgLower.includes("failed login") ||
    msgLower.includes("auth failure") ||
    msgLower.includes("authentication")
  ) {
    const authFailures = events24h.filter((e) => e.outcome === "failure" && e.event_type === "authentication");
    const byIp = new Map<string, number>();
    for (const ev of authFailures) {
      if (ev.source_ip) byIp.set(ev.source_ip, (byIp.get(ev.source_ip) ?? 0) + 1);
    }
    const topIps = [...byIp.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const recent = authFailures.slice(-3).map((e) => ({
      timestamp: e.timestamp,
      source_ip: e.source_ip,
      user: e.user,
    }));
    parts.push(`AUTHENTICATION FAILURES (last 24h):
- Total failed attempts: ${authFailures.length}
- Top source IPs: ${topIps.map(([ip, c]) => `${ip} (${c} attempts)`).join(", ")}
- Recent events: ${JSON.stringify(recent)}`);
  }

  if (
    msgLower.includes("critical") ||
    msgLower.includes("urgent") ||
    msgLower.includes("high severity") ||
    msgLower.includes("critical alert")
  ) {
    const criticals = events24h.filter((e) => e.severity === "critical");
    const recent = criticals.slice(-5).map((e) => ({
      timestamp: e.timestamp,
      source_ip: e.source_ip,
      event_type: e.event_type,
      host: e.host,
    }));
    parts.push(`CRITICAL ALERTS (last 24h):
- Total critical events: ${criticals.length}
- Recent critical events: ${JSON.stringify(recent)}`);
  }

  if (
    msgLower.includes("threat") ||
    msgLower.includes("top attacker") ||
    msgLower.includes("threat actor") ||
    msgLower.includes("top threat")
  ) {
    const attackerMap = new Map<string, number>();
    for (const ev of events24h) {
      if (ev.source_ip && ATTACK_IPS.has(ev.source_ip)) {
        attackerMap.set(ev.source_ip, (attackerMap.get(ev.source_ip) ?? 0) + 1);
      }
    }
    const top = [...attackerMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    parts.push(`TOP THREAT ACTORS (last 24h):
${top.map(([ip, count]) => `- ${ip}: ${count} events, risk: ${count > 200 ? "critical" : count > 100 ? "high" : "medium"}`).join("\n")}`);
  }

  const ipPattern = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
  const ips = userMessage.match(ipPattern);
  if (ips) {
    const ip = ips[0];
    const ipEvents = filterEventsByTimeRange(allEvents, "last_7d").filter((e) => e.source_ip === ip);
    const failures = ipEvents.filter((e) => e.outcome === "failure").length;
    const blocked = ipEvents.filter((e) => e.outcome === "blocked").length;
    const ports = new Set(ipEvents.map((e) => e.port).filter(Boolean));
    const types = new Map<string, number>();
    for (const ev of ipEvents) {
      if (ev.event_type) types.set(ev.event_type, (types.get(ev.event_type) ?? 0) + 1);
    }
    parts.push(`IP INVESTIGATION for ${ip} (last 7d):
- Total connections: ${ipEvents.length}
- Failed authentications: ${failures}
- Blocked attempts: ${blocked}
- Unique ports targeted: ${ports.size}
- Is known attacker: ${ATTACK_IPS.has(ip) ? "YES" : "No"}
- Event types: ${[...types.entries()].map(([t, c]) => `${t}(${c})`).join(", ")}`);
  }

  return parts.join("\n\n");
}

function getAzureClient(): AzureOpenAI | null {
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? "2024-06-01";

  if (!apiKey || !endpoint) return null;

  return new AzureOpenAI({ apiKey, endpoint, apiVersion });
}

router.post("/chat", async (req, res): Promise<void> => {
  const { messages } = req.body as {
    messages: Array<{ role: "user" | "assistant"; content: string }>;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

  const client = getAzureClient();
  if (!client) {
    res.status(503).json({ error: "Azure OpenAI not configured. Contact your administrator." });
    return;
  }

  const userMessage = messages[messages.length - 1]?.content ?? "";
  const securityContext = buildSecurityContext(userMessage);

  let systemContent = SYSTEM_PROMPT;
  if (securityContext) {
    systemContent += `\n\nCURRENT SECURITY DATA CONTEXT:\n${securityContext}\n\nUse this real data to answer the analyst's question accurately.`;
  }

  const deployment = process.env.AZURE_CHAT_DEPLOYMENT ?? "gpt-4o-mini";

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  try {
    const stream = await client.chat.completions.create({
      model: deployment,
      messages: [
        { role: "system", content: systemContent },
        ...messages,
      ],
      max_tokens: 800,
      temperature: 0.3,
      stream: true,
    });

    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content;
      if (token) {
        res.write(`data: ${JSON.stringify({ token })}\n\n`);
      }
    }
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
    res.end();
  }
});

export default router;
