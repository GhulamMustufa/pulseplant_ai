"use client";

import Link from "next/link";
import { ArrowLeft, Radio, ShieldCheck, Waves } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { BrandLogo } from "@/components/BrandLogo";

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/80 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-1 h-4 w-4" /> Home
              </Button>
            </Link>
            <div className="flex items-center gap-2 font-bold">
              <BrandLogo size={24} className="h-6 w-6 rounded-md object-contain" />
              PulsePlant Overview
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10">
        <Badge variant="success" className="mb-4">AI NXT 2026 · Challenge 04</Badge>
        <h1 className="text-3xl font-bold tracking-tight">How PulsePlant Works</h1>
        <p className="mt-3 max-w-3xl leading-7 text-muted-foreground">
          A focused equipment-monitoring prototype for one commercial building chiller pump.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            [Radio, "Watch", "Temperature, vibration, power use, cooling demand and pump state."],
            [ShieldCheck, "Understand", "We explain changes and keep people in control of maintenance decisions."],
            [Waves, "Take action", "Schedule inspections, complete repairs and check whether readings improved."],
          ].map(([Icon, title, description]) => {
            const ItemIcon = Icon as typeof Radio;
            return (
              <Card key={title as string} className="glass">
                <CardHeader>
                  <ItemIcon className="mb-2 h-5 w-5 text-emerald-500" />
                  <CardTitle className="text-sm">{title as string}</CardTitle>
                  <CardDescription className="text-xs leading-5">{description as string}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base">Demo status</CardTitle>
            <CardDescription>
              Sensor readings and the 5G link are simulated unless real device and network tests are performed.
              The system is advisory and never controls the pump or electrical equipment.
            </CardDescription>
          </CardHeader>
        </Card>

        <Link href="/dashboard" className="mt-6 inline-flex">
          <Button variant="glow" className="bg-emerald-600 from-emerald-600 to-teal-600">
            Open building overview
          </Button>
        </Link>
      </main>
    </div>
  );
}
