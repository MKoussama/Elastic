import { Link, useLocation } from "wouter";
import { Activity, ShieldAlert, Search, Crosshair, History, ActivitySquare } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Dashboard", icon: Activity },
  { href: "/logs", label: "Logs", icon: Search },
  { href: "/investigate", label: "Investigate", icon: Crosshair },
  { href: "/threats", label: "Threats", icon: ShieldAlert },
  { href: "/timeline", label: "Timeline", icon: History },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="flex flex-col w-64 border-r border-border bg-sidebar h-full">
      <div className="p-4 border-b border-border flex items-center gap-2">
        <ActivitySquare className="h-6 w-6 text-primary" />
        <span className="font-bold text-lg uppercase tracking-wider text-sidebar-foreground">ElasticSI</span>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location === link.href;
          return (
            <Link key={link.href} href={link.href}>
              <div
                className={cn(
                  "flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer",
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </div>
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-border">
        <div className="text-xs text-muted-foreground font-mono">
          SYS_STATUS: ONLINE
          <br />
          VERSION: 1.0.0
        </div>
      </div>
    </div>
  );
}
