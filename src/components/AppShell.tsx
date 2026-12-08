"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BrainCircuit, Gauge, Radio, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { BrandLogo } from "@/components/BrandLogo";
import { DemoControlBar } from "@/components/DemoControlBar";

const navItems = [
  { href: "/dashboard", label: "Building Overview", icon: Gauge },
  { href: "/equipment", label: "Pump Details", icon: Activity },
  { href: "/diagnostics", label: "What's Happening?", icon: BrainCircuit },
  { href: "/maintenance", label: "Maintenance Tasks", icon: Wrench },
  { href: "/scenario-lab", label: "Live Monitor & Demo", icon: Radio },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-card/85 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo size={32} className="h-8 w-8 shrink-0 rounded-lg object-contain" />
            <div className="hidden sm:block">
              <div className="text-sm font-bold leading-none">PulsePlant AI</div>
              <div className="mt-1 text-[9px] uppercase tracking-[0.16em] text-muted-foreground">Meridian Tower · CHW-P-02</div>
            </div>
          </Link>

          <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Primary navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-medium transition ${
                    active
                      ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="ml-2 flex items-center gap-2">
            <Badge variant="outline" className="hidden xl:inline-flex">
              <Radio className="mr-1 h-3 w-3 text-emerald-500" /> Simulated 5G
            </Badge>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <DemoControlBar />
      {children}
    </div>
  );
}
