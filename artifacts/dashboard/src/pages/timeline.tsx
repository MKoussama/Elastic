import { useState } from "react";
import { useGetTimeline, getGetTimelineQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Activity } from "lucide-react";

export function Timeline() {
  const [timeInput, setTimeInput] = useState("");
  const [searchTime, setSearchTime] = useState<string | null>(null);

  const { data, isLoading } = useGetTimeline(
    { incident_time: searchTime || new Date().toISOString() },
    { query: { enabled: !!searchTime, queryKey: getGetTimelineQueryKey({ incident_time: searchTime || new Date().toISOString() }) } }
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (timeInput.trim()) {
      setSearchTime(timeInput.trim());
    }
  };

  return (
    <div className="p-6 space-y-6 h-full flex flex-col">
      <div className="flex justify-between items-center shrink-0">
        <h1 className="text-2xl font-bold uppercase tracking-tight">Incident Timeline</h1>
      </div>

      <form onSubmit={handleSearch} className="flex gap-4 shrink-0">
        <Input 
          placeholder="Enter ISO Timestamp (e.g. 2023-10-01T12:00:00Z)" 
          className="font-mono rounded-none max-w-md"
          value={timeInput}
          onChange={(e) => setTimeInput(e.target.value)}
        />
        <Button type="submit" className="rounded-none font-mono uppercase tracking-wider">
          Generate Timeline
        </Button>
      </form>

      <Card className="rounded-none border-border flex-1 min-h-0 overflow-hidden flex flex-col">
        <CardContent className="p-0 overflow-auto h-full relative">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/50">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
          {!searchTime && !isLoading && (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground font-mono gap-4">
              <Activity className="h-12 w-12 opacity-20" />
              <p>Enter an incident timestamp to reconstruct events.</p>
            </div>
          )}
          {data && data.events.length > 0 && (
            <div className="p-6 space-y-8">
              <div className="border-l-2 border-primary/30 pl-6 ml-4 space-y-6">
                {data.events.map((event, idx) => (
                  <div key={event.id} className="relative">
                    <div className="absolute -left-[31px] top-1 h-3 w-3 rounded-full bg-background border-2 border-primary" />
                    <div className="bg-muted/30 p-4 border border-border">
                      <div className="flex justify-between items-start mb-2">
                        <div className="font-mono text-sm text-primary">{new Date(event.timestamp).toISOString()}</div>
                        <span className={`px-2 py-0.5 text-xs font-bold font-mono
                          ${event.severity === 'critical' ? 'text-destructive bg-destructive/10' : 
                            event.severity === 'high' ? 'text-chart-4 bg-chart-4/10' : 
                            'text-muted-foreground bg-muted'}`}>
                          {event.severity?.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-sm space-y-1">
                        <div className="font-bold text-foreground">{event.event_type || 'Unknown Event'}</div>
                        <div className="text-muted-foreground">{event.message}</div>
                        {(event.source_ip || event.destination_ip) && (
                          <div className="font-mono text-xs mt-2 text-muted-foreground pt-2 border-t border-border/50">
                            SRC: {event.source_ip || '-'} → DST: {event.destination_ip || '-'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
