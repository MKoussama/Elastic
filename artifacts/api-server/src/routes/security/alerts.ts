import { Router } from "express";
import { getAllEvents, filterEventsByTimeRange } from "../../lib/mockData";
import { GetTopAttackersQueryParams, GetRecentAlertsQueryParams } from "@workspace/api-zod";

const router: Router = Router();

const ATTACK_IPS_SET = new Set([
  "185.220.101.45", "45.33.32.156", "198.199.88.32", "103.21.244.0",
  "91.108.4.0", "194.165.16.72", "45.142.212.100", "162.247.74.201",
  "185.100.87.41", "23.129.64.201",
]);

const COUNTRY_MAP: Record<string, string> = {
  "185.220.101.45": "Germany", "45.33.32.156": "United States",
  "198.199.88.32": "United States", "103.21.244.0": "China",
  "91.108.4.0": "Russia", "194.165.16.72": "Netherlands",
  "45.142.212.100": "Romania", "162.247.74.201": "United States",
  "185.100.87.41": "Sweden", "23.129.64.201": "United States",
};

router.get("/alerts/top-attackers", async (req, res): Promise<void> => {
  const parsed = GetTopAttackersQueryParams.safeParse(req.query);
  const timeRange = parsed.success ? (parsed.data.time_range ?? "last_24h") : "last_24h";
  const limit = parsed.success ? (parsed.data.limit ?? 10) : 10;

  const events = filterEventsByTimeRange(getAllEvents(), timeRange);

  const attackerMap = new Map<string, number>();
  for (const ev of events) {
    if (ev.source_ip && ATTACK_IPS_SET.has(ev.source_ip)) {
      attackerMap.set(ev.source_ip, (attackerMap.get(ev.source_ip) ?? 0) + 1);
    }
  }

  const result = [...attackerMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([ip, count]) => ({
      ip,
      count,
      country: COUNTRY_MAP[ip] ?? null,
      risk_level: count > 200 ? "critical" : count > 100 ? "high" : "medium",
    }));

  res.json(result);
});

router.get("/alerts/recent", async (req, res): Promise<void> => {
  const parsed = GetRecentAlertsQueryParams.safeParse(req.query);
  const limit = parsed.success ? (parsed.data.limit ?? 20) : 20;

  const events = getAllEvents()
    .filter((e) => e.severity === "critical" || e.severity === "high")
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);

  res.json(events);
});

export default router;
