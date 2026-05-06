import { useGetThreatDetections, getGetThreatDetectionsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ShieldAlert, Crosshair, Network, Database } from "lucide-react";

export function Threats() {
  const { data, isLoading } = useGetThreatDetections(undefined, {
    query: { queryKey: getGetThreatDetectionsQueryKey() }
  });

  return (
    <div className="p-6 space-y-6 h-full flex flex-col">
      <div className="flex justify-between items-center shrink-0">
        <h1 className="text-2xl font-bold uppercase tracking-tight">Active Threats</h1>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center flex-1">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-auto">
          {data?.detections.map((threat, i) => (
            <Card key={i} className="rounded-none border-border border-l-4" style={{ borderLeftColor: threat.severity === 'critical' ? 'hsl(var(--destructive))' : threat.severity === 'high' ? 'hsl(var(--chart-4))' : 'hsl(var(--chart-2))' }}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg font-mono uppercase tracking-wide flex items-center gap-2">
                    {threat.pattern === 'brute_force' ? <ShieldAlert className="h-5 w-5" /> :
                     threat.pattern === 'port_scan' ? <Network className="h-5 w-5" /> :
                     threat.pattern === 'data_exfiltration' ? <Database className="h-5 w-5" /> :
                     <Crosshair className="h-5 w-5" />}
                    {threat.label}
                  </CardTitle>
                  <span className="font-mono text-sm bg-muted px-2 py-1">CONF: {Math.round(threat.confidence * 100)}%</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground uppercase font-mono">Affected IPs</div>
                    <div className="font-mono text-sm text-primary">
                      {threat.affected_ips.slice(0, 3).join(", ")}
                      {threat.affected_ips.length > 3 && ` +${threat.affected_ips.length - 3} more`}
                    </div>
                  </div>
                  {threat.total_sources && (
                    <div className="space-y-1">
                      <div className="text-xs text-muted-foreground uppercase font-mono">Total Sources</div>
                      <div className="font-mono text-sm">{threat.total_sources}</div>
                    </div>
                  )}
                  {threat.max_attempts && (
                    <div className="space-y-1">
                      <div className="text-xs text-muted-foreground uppercase font-mono">Max Attempts</div>
                      <div className="font-mono text-sm text-destructive">{threat.max_attempts}</div>
                    </div>
                  )}
                  {threat.max_ports_scanned && (
                    <div className="space-y-1">
                      <div className="text-xs text-muted-foreground uppercase font-mono">Ports Scanned</div>
                      <div className="font-mono text-sm text-chart-4">{threat.max_ports_scanned}</div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {data?.detections.length === 0 && (
            <div className="col-span-full p-8 text-center text-muted-foreground font-mono">
              No active threats detected in current window.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
