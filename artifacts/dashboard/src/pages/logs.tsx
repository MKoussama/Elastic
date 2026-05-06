import { useState } from "react";
import { useSearchLogs, getSearchLogsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Loader2, Search as SearchIcon } from "lucide-react";

export function Logs() {
  const [q, setQ] = useState("");
  const [severity, setSeverity] = useState<any>(null);
  
  const { data, isLoading } = useSearchLogs(
    { q, severity: severity === "all" ? null : severity },
    { query: { queryKey: getSearchLogsQueryKey({ q, severity: severity === "all" ? null : severity }) } }
  );

  return (
    <div className="p-6 space-y-6 flex flex-col h-full">
      <div className="flex justify-between items-center shrink-0">
        <h1 className="text-2xl font-bold uppercase tracking-tight">Security Logs</h1>
      </div>

      <div className="flex gap-4 shrink-0">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search logs by IP, event type, message..." 
            className="pl-9 font-mono rounded-none"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select value={severity || "all"} onValueChange={(val) => setSeverity(val)}>
          <SelectTrigger className="w-48 rounded-none">
            <SelectValue placeholder="Severity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Severities</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="rounded-none border-border flex-1 min-h-0 overflow-hidden flex flex-col">
        <div className="overflow-auto flex-1 p-0">
          {isLoading ? (
            <div className="flex items-center justify-center h-40">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : (
            <table className="w-full text-sm text-left font-mono">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50 sticky top-0">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Source IP</th>
                  <th className="px-4 py-3">Dest IP</th>
                  <th className="px-4 py-3">Event Type</th>
                  <th className="px-4 py-3">Message</th>
                </tr>
              </thead>
              <tbody>
                {data?.events.map((event) => (
                  <tr key={event.id} className="border-b border-border hover:bg-muted/30">
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{new Date(event.timestamp).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold
                        ${event.severity === 'critical' ? 'bg-destructive/20 text-destructive' : 
                          event.severity === 'high' ? 'bg-chart-4/20 text-chart-4' : 
                          event.severity === 'medium' ? 'bg-chart-2/20 text-chart-2' : 
                          'bg-primary/20 text-primary'}`}>
                        {event.severity?.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-primary">{event.source_ip || "-"}</td>
                    <td className="px-4 py-3 text-primary">{event.destination_ip || "-"}</td>
                    <td className="px-4 py-3">{event.event_type || "-"}</td>
                    <td className="px-4 py-3 truncate max-w-[300px]" title={event.message || ""}>{event.message || "-"}</td>
                  </tr>
                ))}
                {data?.events.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No logs found</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
