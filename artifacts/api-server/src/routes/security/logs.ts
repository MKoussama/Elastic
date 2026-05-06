import { Router } from "express";
import { getAllEvents, filterEventsByTimeRange } from "../../lib/mockData";
import { SearchLogsQueryParams } from "@workspace/api-zod";

const router: Router = Router();

router.get("/logs/search", async (req, res): Promise<void> => {
  const parsed = SearchLogsQueryParams.safeParse(req.query);
  const params = parsed.success
    ? parsed.data
    : { q: "", time_range: "last_24h" as const, severity: undefined, size: 50 };

  const timeRange = params.time_range ?? "last_24h";
  const query = (params.q ?? "").toLowerCase();
  const severity = params.severity ?? null;
  const size = params.size ?? 50;

  let events = filterEventsByTimeRange(getAllEvents(), timeRange);

  if (severity) {
    events = events.filter((e) => e.severity === severity);
  }

  if (query) {
    events = events.filter(
      (e) =>
        e.source_ip?.includes(query) ||
        e.destination_ip?.includes(query) ||
        e.event_type?.toLowerCase().includes(query) ||
        e.message?.toLowerCase().includes(query) ||
        e.user?.toLowerCase().includes(query) ||
        e.country?.toLowerCase().includes(query) ||
        e.host?.toLowerCase().includes(query)
    );
  }

  events = events.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const total = events.length;
  const paged = events.slice(0, size);

  res.json({ total, events: paged });
});

export default router;
