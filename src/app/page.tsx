"use client";

import Link from "next/link";
import { Activity, ArrowRight, CheckCircle2, Gauge, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { BrandLogo } from "@/components/BrandLogo";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-card/85 px-5 py-3.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <BrandLogo size={36} className="h-9 w-9 rounded-lg object-contain" />
            <div>
              <div className="font-bold tracking-tight">PulsePlant AI</div>
              <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Building maintenance</div>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="#how-it-works" className="hidden text-sm text-muted-foreground hover:text-foreground sm:block">
              How it works
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-7xl px-5 py-16 sm:py-20 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.12fr_0.88fr]">
            <div>
              <Badge variant="success" className="mb-5 px-3 py-1">
                <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                Made for building maintenance teams
              </Badge>
              <h1 className="max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
                Equipment intelligence that thinks{" "}
                <span className="text-emerald-500">— in real time.</span>
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                PulsePlant AI streams live equipment data, runs context-aware detection on every reading,
                and explains what's happening in plain English. Watch a chiller pump develop a fault — the
                detection engine reasons through each step and predicts when inspection is needed.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/dashboard">
                  <Button variant="glow" size="lg" className="w-full bg-emerald-600 from-emerald-600 to-teal-600 sm:w-auto">
                    Explore Live Demo <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="#how-it-works">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">See How It Works</Button>
                </Link>
              </div>
            </div>

            <Card className="overflow-hidden border-emerald-500/20 p-1 shadow-2xl shadow-emerald-950/10">
              <div className="rounded-[calc(var(--radius)-2px)] border border-border/60 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-muted-foreground">Meridian Commercial Tower</div>
                    <div className="mt-1 font-semibold">Chiller pump P2</div>
                  </div>
                  <Badge variant="warning">Needs attention</Badge>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-2">
                  {[
                    ["Temperature", "39.2°C"],
                    ["Vibration", "3.4 mm/s"],
                    ["Power", "20.6 kW"],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-border bg-background/40 p-3">
                      <div className="text-[10px] text-muted-foreground">{label}</div>
                      <div className="mt-1 text-sm font-bold">{value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
                  <div className="flex gap-3">
                    <Activity className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <div>
                      <div className="text-sm font-semibold">Readings keep rising</div>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        Vibration is higher than usual. PulsePlant suggests checking the pump coupling and bearings.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 text-[10px] text-muted-foreground">
                  Simulated equipment readings · For demonstration only
                </div>
              </div>
            </Card>
          </div>
        </section>

        <section className="border-y border-border bg-card/30 py-14">
          <div className="mx-auto max-w-7xl px-5">
            <div className="grid gap-8 md:grid-cols-2 md:items-center">
              <div>
                <Badge variant="secondary" className="mb-4">The problem</Badge>
                <h2 className="text-3xl font-bold tracking-tight">Small equipment problems can become big disruptions.</h2>
              </div>
              <p className="text-base leading-7 text-muted-foreground">
                Pumps can develop problems gradually. Changes in vibration, temperature and power use can provide early
                warning signs. Missing those signs can lead to unexpected breakdowns and disruptive repairs.
                Maintenance teams need clear information to decide what to inspect.
              </p>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-16">
          <div className="mb-8">
            <Badge variant="secondary" className="mb-4">How it works</Badge>
            <h2 className="text-3xl font-bold tracking-tight">From reading to repair, in four clear steps</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["STREAM", "Live data flows", "Sensor readings arrive automatically — no manual buttons."],
              ["REASON", "Detection engine thinks", "Each reading is evaluated: data quality, ambient context, trend analysis."],
              ["PREDICT", "See what's coming", "Trend projections estimate when thresholds will be crossed."],
              ["ACT", "Human-in-the-loop", "Create inspection tasks, complete repairs, verify recovery."],
            ].map(([step, title, description], index) => (
              <Card key={step} className="glass">
                <CardHeader>
                  <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/12 text-xs font-bold text-emerald-500">
                    {index + 1}
                  </div>
                  <CardDescription className="text-[10px] font-bold tracking-[0.18em] text-emerald-500">{step}</CardDescription>
                  <CardTitle className="text-lg">{title}</CardTitle>
                  <CardDescription className="text-sm leading-6">{description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-card/30 py-16">
          <div className="mx-auto max-w-7xl px-5">
            <div className="mb-8">
              <Badge variant="secondary" className="mb-4">What makes it different</Badge>
              <h2 className="text-3xl font-bold tracking-tight">Useful findings, not just warnings</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {[
                ["Context-aware findings", "PulsePlant checks heat, startup changes and power interruptions before flagging a possible equipment problem."],
                ["Clear reasons, not just warnings", "See the readings behind each finding and understand why it matters."],
                ["From alert to repair", "Move from a warning to an inspection, maintenance task and repair check."],
                ["Honest about missing data", "If a sensor stops reporting, PulsePlant tells you instead of pretending the equipment is healthy."],
              ].map(([title, description]) => (
                <Card key={title}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" /> {title}
                    </CardTitle>
                    <CardDescription className="text-sm leading-6">{description}</CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-16">
          <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
            <div>
              <Badge variant="secondary" className="mb-4">Inside the product</Badge>
              <h2 className="text-3xl font-bold tracking-tight">A clear view of one chiller pump</h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                The MVP includes a building overview, pump readings and history, plain-language findings,
                maintenance tasks and a live demonstration console. Data is simulated and clearly labelled.
              </p>
            </div>
            <Card className="border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Example building overview</CardTitle>
                <CardDescription>Live demonstration components</CardDescription>
              </CardHeader>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ["Pump condition", "Needs attention", "text-amber-500"],
                  ["Latest reading", "14:32:18", "text-foreground"],
                  ["Connection", "Simulated", "text-sky-500"],
                ].map(([label, value, color]) => (
                  <div key={label} className="rounded-lg border border-border p-4">
                    <div className="text-xs text-muted-foreground">{label}</div>
                    <div className={`mt-1 font-semibold ${color}`}>{value}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </section>

        <section className="border-t border-border bg-card/30 py-16">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-center">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Make equipment maintenance more proactive.</h2>
              <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
                Explore how PulsePlant helps teams spot changes, understand potential problems and take action.
              </p>
            </div>
            <Link href="/dashboard">
              <Button variant="glow" size="lg" className="bg-emerald-600 from-emerald-600 to-teal-600">
                Explore Live Demo <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
