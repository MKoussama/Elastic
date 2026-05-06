import { Router } from "express";
import { getAllEvents, filterEventsByTimeRange } from "../../lib/mockData";
import { GetDashboardStatsQueryParams } from "@workspace/api-zod";

const router: Router = Router();

router.get("/dashboard/stats", async (req, res): Promise<void> => {
  const parsed = GetDashboardStatsQueryParams.safeParse(req.query);
  const timeRange = parsed.success ? (parsed.data.time_range ?? "last_24h") : "last_24h";

  const events = filterEventsByTimeRange(getAllEvents(), timeRange);

  const severityDist: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  const attackerMap = new Map<string, number>();
  const typeMap = new Map<string, number>();
  const countryMap = new Map<string, number>();
  const hourMap = new Map<number, number>();
  let criticalAlerts = 0;
  let blockedConnections = 0;

  for (const ev of events) {
    if (ev.severity) severityDist[ev.severity] = (severityDist[ev.severity] ?? 0) + 1;
    if (ev.severity === "critical" || ev.severity === "high") criticalAlerts++;
    if (ev.outcome === "blocked") blockedConnections++;
    if (ev.source_ip) attackerMap.set(ev.source_ip, (attackerMap.get(ev.source_ip) ?? 0) + 1);
    if (ev.event_type) typeMap.set(ev.event_type, (typeMap.get(ev.event_type) ?? 0) + 1);
    if (ev.country) countryMap.set(ev.country, (countryMap.get(ev.country) ?? 0) + 1);
    const hour = new Date(ev.timestamp).setMinutes(0, 0, 0);
    hourMap.set(hour, (hourMap.get(hour) ?? 0) + 1);
  }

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

  const topAttackers = [...attackerMap.entries()]
    .filter(([ip]) => ATTACK_IPS_SET.has(ip))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([ip, count]) => ({
      ip,
      count,
      country: COUNTRY_MAP[ip] ?? null,
      risk_level: count > 200 ? "critical" : count > 100 ? "high" : "medium",
    }));

  const topAttackTypes = [...typeMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([type, count]) => ({ type, count }));

  const topCountries = [...countryMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([country, count]) => ({ country, count }));

  const eventsOverTime = [...hourMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([ts, count]) => ({
      time: new Date(ts).toISOString(),
      count,
    }));

  const uniqueAttackers = new Set(
    events.filter((e) => e.source_ip && ATTACK_IPS_SET.has(e.source_ip)).map((e) => e.source_ip)
  ).size;

  res.json({
    total_events: events.length,
    critical_alerts: criticalAlerts,
    unique_attackers: uniqueAttackers,
    blocked_connections: blockedConnections,
    severity_distribution: severityDist,
    events_over_time: eventsOverTime,
    top_attackers: topAttackers,
    top_attack_types: topAttackTypes,
    top_countries: topCountries,
  });
});

export default router;
