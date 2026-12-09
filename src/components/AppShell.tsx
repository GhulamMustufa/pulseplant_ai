"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Boxes, BrainCircuit, Gauge, Radio, Scale, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { BrandLogo } from "@/components/BrandLogo";
import { DemoControlBar } from "@/components/DemoControlBar";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: Gauge },
  { href: "/digital-twin", label: "Digital Twin", icon: Boxes },
  { href: "/equipment", label: "Equipment", icon: Activity },
  { href: "/diagnostics", label: "Diagnostics", icon: BrainCircuit },
  { href: "/maintenance", label: "Maintenance", icon: Wrench },
  { href: "/scenario-lab", label: "Scenario Lab", icon: Radio },
  { href: "/impact-analysis", label: "Impact Analysis", icon: Scale },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <a href="#main-content" className="skip-to-content">Skip to content</a>

      {/* Sidebar */}
      <aside className="sticky top-0 z-40 flex h-screen w-60 shrink-0 flex-col border-r border-border/80 bg-card/85 backdrop-blur-md">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 px-4 py-4">
          <BrandLogo size={32} className="h-8 w-8 shrink-0 rounded-lg object-contain" />
          <div className="min-w-0">
            <div className="text-sm font-bold leading-none">PulsePlant AI</div>
            <div className="mt-1 truncate text-[9px] uppercase tracking-[0.16em] text-muted-foreground">Meridian Tower · CHW-P-02</div>
          </div>
        </Link>

        {/* Navigation */}
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-2" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium transition ${
                  active
                    ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-border/60 px-4 py-3">
          <Badge variant="outline" className="text-[9px]">
            <Radio className="mr-1 h-3 w-3 text-emerald-500" /> Simulated 5G
          </Badge>
          <ThemeToggle />
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <DemoControlBar />
        {children}
      </div>
    </div>
  );
}
