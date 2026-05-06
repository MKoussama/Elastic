import { Router } from "express";
import { getAllEvents, filterEventsByTimeRange } from "../../lib/mockData";
import { GetThreatDetectionsQueryParams } from "@workspace/api-zod";

const router: Router = Router();

router.get("/threats/detections", async (req, res): Promise<void> => {
  const parsed = GetThreatDetectionsQueryParams.safeParse(req.query);
  const params = parsed.success
    ? parsed.data
    : { pattern: "all" as const, time_range: "last_24h" as const, threshold: 10 };

  const pattern = params.pattern ?? "all";
  const timeRange = params.time_range ?? "last_24h";
  const threshold = params.threshold ?? 10;

  const events = filterEventsByTimeRange(getAllEvents(), timeRange);
  const detections: object[] = [];

  if (pattern === "brute_force" || pattern === "all") {
    const authFailMap = new Map<string, number>();
    for (const ev of events) {
      if (ev.outcome === "failure" && ev.event_type === "authentication" && ev.source_ip) {
        authFailMap.set(ev.source_ip, (authFailMap.get(ev.source_ip) ?? 0) + 1);
      }
    }
    const bruteForceIps = [...authFailMap.entries()].filter(([, count]) => count >= threshold);

    if (bruteForceIps.length > 0) {
      bruteForceIps.sort((a, b) => b[1] - a[1]);
      detections.push({
        pattern: "brute_force",
        label: "Brute Force Attack",
        confidence: Math.min(bruteForceIps.length * 10, 100),
        affected_ips: bruteForceIps.slice(0, 10).map(([ip]) => ip),
        total_sources: bruteForceIps.length,
        severity: "high",
        max_attempts: bruteForceIps[0][1],
        max_ports_scanned: null,
      });
    }
  }

  if (pattern === "port_scan" || pattern === "all") {
    const portMap = new Map<string, Set<number>>();
    for (const ev of events) {
      if (ev.source_ip && ev.port != null) {
        if (!portMap.has(ev.source_ip)) portMap.set(ev.source_ip, new Set());
        portMap.get(ev.source_ip)!.add(ev.port);
      }
    }
    const scanners = [...portMap.entries()].filter(([, ports]) => ports.size >= threshold * 2);

    if (scanners.length > 0) {
      scanners.sort((a, b) => b[1].size - a[1].size);
      detections.push({
        pattern: "port_scan",
        label: "Port Scan Detected",
        confidence: Math.min(scanners.length * 15, 100),
        affected_ips: scanners.slice(0, 10).map(([ip]) => ip),
        total_sources: scanners.length,
        severity: "medium",
        max_ports_scanned: scanners[0][1].size,
        max_attempts: null,
      });
    }
  }

  if (pattern === "data_exfiltration" || pattern === "all") {
    const outboundMap = new Map<string, number>();
    for (const ev of events) {
      if (ev.event_type === "network" && ev.outcome === "success" && ev.source_ip) {
        outboundMap.set(ev.source_ip, (outboundMap.get(ev.source_ip) ?? 0) + 1);
      }
    }
    const exfil = [...outboundMap.entries()].filter(([, c]) => c >= threshold * 5);

    if (exfil.length > 0) {
      exfil.sort((a, b) => b[1] - a[1]);
      detections.push({
        pattern: "data_exfiltration",
        label: "Potential Data Exfiltration",
        confidence: Math.min(exfil.length * 12, 85),
        affected_ips: exfil.slice(0, 10).map(([ip]) => ip),
        total_sources: exfil.length,
        severity: "critical",
        max_attempts: exfil[0][1],
        max_ports_scanned: null,
      });
    }
  }

  if (pattern === "lateral_movement" || pattern === "all") {
    const hostMap = new Map<string, Set<string>>();
    for (const ev of events) {
      if (ev.source_ip && ev.host) {
        if (!hostMap.has(ev.source_ip)) hostMap.set(ev.source_ip, new Set());
        hostMap.get(ev.source_ip)!.add(ev.host);
      }
    }
    const movers = [...hostMap.entries()].filter(([, hosts]) => hosts.size >= 5);

    if (movers.length > 0) {
      movers.sort((a, b) => b[1].size - a[1].size);
      detections.push({
        pattern: "lateral_movement",
        label: "Lateral Movement Detected",
        confidence: Math.min(movers.length * 8, 75),
        affected_ips: movers.slice(0, 10).map(([ip]) => ip),
        total_sources: movers.length,
        severity: "high",
        max_attempts: movers[0][1].size,
        max_ports_scanned: null,
      });
    }
  }

  res.json({ detections, total: detections.length });
});

export default router;
