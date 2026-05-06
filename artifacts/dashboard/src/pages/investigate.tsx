import { useState } from "react";
import { useInvestigateIp, getInvestigateIpQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Search, AlertTriangle, Activity, Lock } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from "recharts";

export function Investigate() {
  const [ipInput, setIpInput] = useState("");
  const [searchIp, setSearchIp] = useState("");

  const { data, isLoading } = useInvestigateIp(
    searchIp, 
    undefined, 
    { query: { enabled: !!searchIp, queryKey: getInvestigateIpQueryKey(searchIp) } }
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (ipInput.trim()) {
      setSearchIp(ipInput.trim());
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold uppercase tracking-tight">IP Investigation</h1>
      </div>

      <form onSubmit={handleSearch} className="flex gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Enter IP Address (e.g. 192.168.1.1)" 
            className="pl-9 font-mono rounded-none"
            value={ipInput}
            onChange={(e) => setIpInput(e.target.value)}
          />
        </div>
        <Button type="submit" className="rounded-none font-mono uppercase tracking-wider">
          Analyze
        </Button>
      </form>

      {isLoading && (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {data && !isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="rounded-none border-border col-span-1">
            <CardHeader>
              <CardTitle className="text-sm font-mono uppercase text-muted-foreground">Threat Score</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-6">
              <div className="relative w-40 h-40 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="transparent" stroke="hsl(var(--muted))" strokeWidth="8" />
                  <circle cx="50" cy="50" r="40" fill="transparent" 
                    stroke={data.threat_score > 80 ? "hsl(var(--destructive))" : data.threat_score > 50 ? "hsl(var(--chart-4))" : "hsl(var(--primary))"} 
                    strokeWidth="8" 
                    strokeDasharray={`${(data.threat_score / 100) * 251.2} 251.2`} 
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-4xl font-bold font-mono">{data.threat_score}</span>
                  <span className={`text-xs font-bold uppercase mt-1 ${data.threat_score > 80 ? "text-destructive" : data.threat_score > 50 ? "text-chart-4" : "text-primary"}`}>
                    {data.risk_level}
                  </span>
                </div>
              </div>
              
              <div className="mt-8 w-full space-y-2">
                <h4 className="text-xs font-mono text-muted-foreground uppercase">Risk Reasons</h4>
                <ul className="space-y-1">
                  {data.risk_reasons.map((r, i) => (
                    <li key={i} className="text-sm flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                      <span>{r}</span>
                    </li>
                  ))}
                  {data.risk_reasons.length === 0 && <li className="text-sm text-muted-foreground">No critical risks identified.</li>}
                </ul>
              </div>
            </CardContent>
          </Card>

          <div className="col-span-2 flex flex-col gap-6">
            <div className="grid grid-cols-3 gap-4">
              <MetricBox title="Total Connections" val={data.total_connections} icon={Activity} />
              <MetricBox title="Failed Auth" val={data.failed_authentications} icon={Lock} />
              <MetricBox title="Unique Ports" val={data.unique_ports} icon={Activity} />
            </div>

            <Card className="rounded-none border-border flex-1 min-h-[300px]">
              <CardHeader>
                <CardTitle className="text-sm font-mono uppercase text-muted-foreground">Activity Timeline</CardTitle>
              </CardHeader>
              <CardContent className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.activity_timeline}>
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))" }} />
                    <Area type="step" dataKey="count" stroke="hsl(var(--chart-4))" fillOpacity={0.2} fill="hsl(var(--chart-4))" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricBox({ title, val, icon: Icon }: any) {
  return (
    <div className="border border-border bg-card p-4 flex items-center justify-between">
      <div>
        <div className="text-xs font-mono text-muted-foreground uppercase">{title}</div>
        <div className="text-2xl font-bold mt-1 font-mono">{val}</div>
      </div>
      <Icon className="h-8 w-8 text-muted-foreground opacity-50" />
    </div>
  );
}
