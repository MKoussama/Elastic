import { Router } from "express";
import { getAllEvents } from "../../lib/mockData";
import { GetTimelineQueryParams } from "@workspace/api-zod";

const router: Router = Router();

router.get("/timeline", async (req, res): Promise<void> => {
  const parsed = GetTimelineQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "incident_time is required" });
    return;
  }

  const { incident_time, window_minutes, source_ip, username } = parsed.data;
  const windowMs = (window_minutes ?? 60) * 60 * 1000;

  let incidentTs: number;
  try {
    incidentTs = new Date(incident_time).getTime();
    if (isNaN(incidentTs)) throw new Error("invalid date");
  } catch {
    res.status(400).json({ error: "Invalid incident_time format" });
    return;
  }

  const from = incidentTs - windowMs;
  const to = incidentTs + windowMs;

  let events = getAllEvents().filter((e) => {
    const ts = new Date(e.timestamp).getTime();
    return ts >= from && ts <= to;
  });

  if (source_ip) {
    events = events.filter((e) => e.source_ip === source_ip);
  }
  if (username) {
    events = events.filter((e) => e.user === username);
  }

  events = events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const affectedHosts = [...new Set(events.map((e) => e.host).filter(Boolean) as string[])];

  res.json({
    total_events: events.length,
    affected_hosts: affectedHosts,
    events: events.slice(0, 200),
  });
});

export default router;
