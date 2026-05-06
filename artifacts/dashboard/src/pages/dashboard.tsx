import { useGetDashboardStats, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, ShieldAlert, Crosshair, ShieldX, Loader2 } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar } from "recharts";

export function Dashboard() {
  const { data: stats, isLoading } = useGetDashboardStats(undefined, {
    query: {
      queryKey: getGetDashboardStatsQueryKey()
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold uppercase tracking-tight">Overview</h1>
        <div className="text-xs text-muted-foreground">AUTO-REFRESH: ON</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard title="Total Events" value={stats.total_events} icon={Activity} />
        <MetricCard title="Critical Alerts" value={stats.critical_alerts} icon={ShieldAlert} valueColor="text-destructive" />
        <MetricCard title="Unique Attackers" value={stats.unique_attackers} icon={Crosshair} />
        <MetricCard title="Blocked Connections" value={stats.blocked_connections} icon={ShieldX} valueColor="text-chart-3" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 rounded-none border-border">
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase text-muted-foreground">Events Over Time</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.events_over_time}>
                <defs>
                  <linearGradient id="colorEvents" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                <RechartsTooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", color: "hsl(var(--foreground))" }} />
                <Area type="monotone" dataKey="count" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorEvents)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-none border-border">
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase text-muted-foreground">Severity Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={Object.entries(stats.severity_distribution).map(([key, val]) => ({ name: key, value: val }))} layout="vertical">
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                <RechartsTooltip cursor={{ fill: "hsl(var(--muted))" }} contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))" }} />
                <Bar dataKey="value" fill="hsl(var(--chart-2))" radius={[0, 2, 2, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
      
      <Card className="rounded-none border-border">
        <CardHeader>
          <CardTitle className="text-sm font-mono uppercase text-muted-foreground">Top Attackers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50">
                <tr>
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3">Count</th>
                  <th className="px-4 py-3">Country</th>
                  <th className="px-4 py-3">Risk Level</th>
                </tr>
              </thead>
              <tbody>
                {stats.top_attackers.map((atk, idx) => (
                  <tr key={idx} className="border-b border-border hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-primary">{atk.ip}</td>
                    <td className="px-4 py-3">{atk.count}</td>
                    <td className="px-4 py-3">{atk.country || "-"}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${atk.risk_level === 'critical' ? 'bg-destructive/20 text-destructive' : atk.risk_level === 'high' ? 'bg-chart-4/20 text-chart-4' : 'bg-muted text-muted-foreground'}`}>
                        {atk.risk_level || "UNKNOWN"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, valueColor = "text-foreground" }: any) {
  return (
    <Card className="rounded-none border-border">
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-xs font-mono uppercase text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${valueColor}`}>{value.toLocaleString()}</div>
      </CardContent>
    </Card>
  );
}
