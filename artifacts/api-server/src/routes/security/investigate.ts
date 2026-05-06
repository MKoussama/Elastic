import { Router } from "express";
import { getAllEvents, filterEventsByTimeRange } from "../../lib/mockData";
import { InvestigateIpQueryParams } from "@workspace/api-zod";

const router: Router = Router();

const KNOWN_BAD_IPS = new Set([
  "185.220.101.45",
  "91.108.4.0",
  "103.21.244.0",
  "45.142.212.100",
  "194.165.16.72",
]);

const COUNTRY_MAP: Record<string, string> = {
  "185.220.101.45": "Germany",
  "45.33.32.156": "United States",
  "198.199.88.32": "United States",
  "103.21.244.0": "China",
  "91.108.4.0": "Russia",
  "194.165.16.72": "Netherlands",
  "45.142.212.100": "Romania",
  "162.247.74.201": "United States",
  "185.100.87.41": "Sweden",
  "23.129.64.201": "United States",
};

function calculateThreatScore(
  failedAuth: number,
  uniquePorts: number,
  isKnownBad: boolean,
  total: number
): { score: number; reasons: string[]; risk_level: string } {
  let score = 0;
  const reasons: string[] = [];

  if (failedAuth > 100) {
    score += 30;
    reasons.push(`Very high failed authentications: ${failedAuth}`);
  } else if (failedAuth > 10) {
    score += 15;
    reasons.push(`Elevated failed authentications: ${failedAuth}`);
  }

  if (uniquePorts > 50) {
    score += 25;
    reasons.push(`Port scan detected: ${uniquePorts} unique ports`);
  } else if (uniquePorts > 20) {
    score += 10;
    reasons.push(`Suspicious port diversity: ${uniquePorts} ports`);
  }

  if (isKnownBad) {
    score += 40;
    reasons.push("IP found in threat intelligence feeds");
  }

  if (total > 1000) {
    score += 5;
    reasons.push(`High connection volume: ${total} total connections`);
  }

  score = Math.min(score, 100);
  const risk_level =
    score >= 70 ? "critical" : score >= 40 ? "high" : score >= 20 ? "medium" : "low";

  return { score, reasons, risk_level };
}

router.get("/investigate/:ip", async (req, res): Promise<void> => {
  const rawIp = Array.isArray(req.params.ip) ? req.params.ip[0] : req.params.ip;
  const ip = rawIp;

  const parsed = InvestigateIpQueryParams.safeParse(req.query);
  const timeRange = parsed.success ? (parsed.data.time_range ?? "last_24h") : "last_24h";

  const all = getAllEvents();
  const filtered = filterEventsByTimeRange(all, timeRange);
  const ipEvents = filtered.filter((e) => e.source_ip === ip);

  if (ipEvents.length === 0 && !KNOWN_BAD_IPS.has(ip)) {
    const attackIps = [
      "185.220.101.45", "45.33.32.156", "198.199.88.32",
      "103.21.244.0", "91.108.4.0", "194.165.16.72",
      "45.142.212.100", "162.247.74.201", "185.100.87.41", "23.129.64.201",
    ];
    if (!attackIps.includes(ip)) {
      res.status(404).json({ error: "IP address not found in logs" });
      return;
    }
  }

  const failedAuth = ipEvents.filter(
    (e) => e.outcome === "failure" && e.event_type === "authentication"
  ).length;

  const portsSet = new Set(ipEvents.filter((e) => e.port != null).map((e) => e.port!));
  const uniquePorts = portsSet.size;
  const topPorts = [...portsSet].slice(0, 20);

  const isKnownBad = KNOWN_BAD_IPS.has(ip);

  const threat = calculateThreatScore(failedAuth, uniquePorts, isKnownBad, ipEvents.length);

  const hourMap = new Map<number, number>();
  for (const ev of ipEvents) {
    const hour = new Date(ev.timestamp).setMinutes(0, 0, 0);
    hourMap.set(hour, (hourMap.get(hour) ?? 0) + 1);
  }

  const activityTimeline = [...hourMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([ts, count]) => ({ time: new Date(ts).toISOString(), count }));

  res.json({
    ip,
    total_connections: ipEvents.length,
    failed_authentications: failedAuth,
    unique_ports: uniquePorts,
    top_ports: topPorts,
    is_known_bad: isKnownBad,
    threat_score: threat.score,
    risk_level: threat.risk_level,
    risk_reasons: threat.reasons,
    activity_timeline: activityTimeline,
  });
});

export default router;
