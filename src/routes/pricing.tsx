import { createFileRoute, Link } from "@tanstack/react-router";
import { Fragment, useState, useMemo } from "react";
import { Check, Minus, Sparkles, X } from "lucide-react";
import { SiteNav } from "@/components/site/site-nav";
import { SiteFooter } from "@/components/site/site-footer";
import { Reveal } from "@/components/quesole/motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/quesole/seed";
import { useQuesole } from "@/lib/quesole/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — Quesole queue management plans" },
      {
        name: "description",
        content:
          "Starter, Growth and Enterprise plans for Quesole: QR walk-in queues, multi-desk routing, display boards and remote appointments. Compare every feature.",
      },
      { property: "og:title", content: "Quesole pricing — plans that scale with branch count" },
      {
        property: "og:description",
        content:
          "Compare Starter, Growth and Enterprise queue management plans feature by feature.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PricingPage,
});

/* Full (non-condensed) feature lists per plan. */
const FULL_FEATURES: Record<string, string[]> = {
  starter: [
    "QR walk-in queue (Method 1)",
    "1 branch · 3 desks",
    "Live customer token tracking page",
    "Printable QR signage generator",
    "Basic kiosk mode",
    "Daily operations report",
    "CSV export",
    "Email support (next business day)",
  ],
  standard: [
    "Everything in Starter",
    "Service-based multi-desk routing (Method 2)",
    "Up to 3 branches, 15 desks",
    "Alert rules & notification center",
    "Priority support (4h response)",
    "Staff performance reporting",
  ],
  advanced: [
    "Everything in Standard",
    "Now Serving display boards (Method 3)",
    "Branch comparison analytics & peak-hour heatmap",
    "Up to 10 branches, 50 desks",
    "Company branding (logo + accent colour)",
    "Dedicated support",
  ],
};

type Cell = boolean | string;
const COMPARISON: Array<{ group: string; rows: Array<{ label: string; cells: [Cell, Cell, Cell] }> }> = [
  {
    group: "Queuing methods",
    rows: [
      { label: "QR walk-in queue", cells: [true, true, true] },
      { label: "Multi-desk service routing", cells: [false, true, true] },
      { label: "Now Serving display board", cells: [false, true, true] },
      { label: "Remote appointments + OTP", cells: [false, false, true] },
    ],
  },
  {
    group: "Scale",
    rows: [
      { label: "Branches", cells: ["1", "8", "Unlimited"] },
      { label: "Desks", cells: ["3", "40", "Unlimited"] },
      { label: "Staff accounts", cells: ["5", "60", "Unlimited"] },
      { label: "Tokens per month", cells: ["Unlimited", "Unlimited", "Unlimited"] },
    ],
  },
  {
    group: "Operations",
    rows: [
      { label: "Operator console", cells: [true, true, true] },
      { label: "Kiosk mode", cells: [true, true, true] },
      { label: "Alert rules builder", cells: [false, true, true] },
      { label: "Command centre map", cells: [false, false, true] },
    ],
  },
  {
    group: "Insight & brand",
    rows: [
      { label: "Daily report", cells: [true, true, true] },
      { label: "Peak-hour heatmap", cells: [false, true, true] },
      { label: "Staff performance", cells: [false, true, true] },
      { label: "White-label branding", cells: [false, "Accent only", true] },
      { label: "Support", cells: ["Email", "Priority", "Dedicated CSM"] },
    ],
  },
];

const FAQ = [
  {
    q: "Can I change plans later?",
    a: "Yes. Raise an upgrade request from Billing; your platform administrator approves it and the new limits apply immediately — no re-onboarding, no downtime for live queues.",
  },
  {
    q: "Is there a setup fee?",
    a: "No. Every plan includes guided onboarding, QR signage templates and branch configuration. You only pay the subscription.",
  },
  {
    q: "What counts as a branch?",
    a: "One physical location with its own queue, desks and display board. Multiple counters inside one location are desks, not branches.",
  },
  {
    q: "Do I pay per customer served?",
    a: "No. Pricing is by branches and desks. Tokens, appointments and customer notifications are unlimited on every tier.",
  },
  {
    q: "Can different branches use different queuing methods?",
    a: "Yes. Each branch is configured independently — a two-counter city office can run the simple QR queue while your flagship runs service routing with a display board.",
  },
  {
    q: "What happens if we exceed our branch or desk limit?",
    a: "Nothing breaks. The console flags the overage, prompts an upgrade and keeps serving existing queues until the request is approved.",
  },
  {
    q: "Do you offer annual billing?",
    a: "Yes — switch the toggle above. Annual billing saves roughly two months compared with paying monthly.",
  },
  {
    q: "Is this demo using real data?",
    a: "No. This environment runs on a realistic simulated dataset so you can experience every role end to end before connecting live operations.",
  },
];

function PricingPage() {
  const [annual, setAnnual] = useState(false);
  const { state } = useQuesole();

  const dynamicPlans = useMemo(() => {
    if (state.packages && state.packages.length > 0) {
      const active = state.packages.filter((p) => p.is_active);
      if (active.length > 0) {
        return active
          .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
          .map((pkg) => {
            const isRecommended = Boolean(
              pkg.badge?.toLowerCase().includes("popular") ||
              pkg.name.toLowerCase().includes("standard")
            );
            const mPrice = Number(pkg.price_monthly || 0);
            const yPrice = Number(pkg.price_yearly || mPrice * 10);
            const flags = pkg.feature_flags || {};
            const isPool = pkg.allocation_scope === "total_pool";
            const scopeSuffix = isPool ? " (Shared Pool)" : "";
            const branchesCount = Math.max(1, pkg.max_branches || 1);
            const featureList: { label: string; included: boolean }[] = [
              { label: `${branchesCount} Physical Location${branchesCount > 1 ? "s" : ""}`, included: true },
              { label: `${pkg.max_users} Operator Counter Seats${scopeSuffix}`, included: (pkg.max_users || 0) > 0 },
              { label: `${pkg.max_services || pkg.max_users} Service Routing Queues${scopeSuffix}`, included: (pkg.max_services || 0) > 0 },
              {
                label: pkg.max_kiosks > 0
                  ? `${pkg.max_kiosks} Touch Kiosk Terminal${pkg.max_kiosks > 1 ? "s" : ""}${scopeSuffix}`
                  : "Touch Kiosk Terminals",
                included: Boolean(pkg.max_kiosks > 0 || flags["has_kiosk"]),
              },
              {
                label: pkg.max_displays > 0
                  ? `${pkg.max_displays} Live Waiting Display${pkg.max_displays > 1 ? "s" : ""}${scopeSuffix}`
                  : 'Live "Now Serving" Waiting Displays',
                included: Boolean(pkg.max_displays > 0 || flags["has_live_display"]),
              },
              {
                label: pkg.max_kot_terminals > 0
                  ? `${pkg.max_kot_terminals} KOT Kitchen / Prep Terminal${pkg.max_kot_terminals > 1 ? "s" : ""}${scopeSuffix}`
                  : "Kitchen / Order Ticket (KOT) Stations",
                included: Boolean(pkg.max_kot_terminals > 0 || flags["has_kot"]),
              },
              {
                label: "Online Appointment Booking & OTP",
                included: Boolean(flags["online_appointments"] ?? true),
              },
              {
                label: "Instant Walk-in QR Code Queue",
                included: Boolean(flags["qr_code_queue"] ?? true),
              },
              {
                label: "SMS & WhatsApp Customer Notifications",
                included: Boolean(flags["sms_notifications"] || flags["whatsapp_notifications"]),
              },
              {
                label: "Peak-Hour Analytics & Heatmaps",
                included: Boolean(flags["advanced_analytics"]),
              },
              {
                label: "White-Label & Custom Branding",
                included: Boolean(flags["custom_branding"]),
              },
            ];

            const features = featureList.filter(f => f.included).map(f => f.label);

            return {
              id: String(pkg.id),
              name: pkg.name,
              tagline: pkg.description || "Scalable enterprise queue orchestration platform.",
              badge: pkg.badge || (isRecommended ? "Recommended" : undefined),
              monthly: mPrice,
              annual: yPrice,
              recommended: isRecommended,
              features,
              featureList,
            };
          });
      }
    }
    return PLANS.map((p) => ({
      ...p,
      badge: p.recommended ? "Recommended" : undefined,
      features: FULL_FEATURES[p.id] || p.features,
    }));
  }, [state.packages]);

  return (
    <div className="min-h-screen bg-background">
      <SiteNav />
      <main className="pt-24">
        {/* Header + toggle */}
        <section className="bg-pearl">
          <div className="mx-auto w-full max-w-[1728px] w-[98%] px-4 py-16 text-center lg:px-6 lg:py-20">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                <Sparkles className="h-3.5 w-3.5" /> Pricing
              </span>
              <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-bold leading-[1.05] sm:text-5xl lg:text-6xl">
                Plans that scale with your branch count.
              </h1>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Every plan includes unlimited tokens, the operator console and the live customer
                tracking page. You only pay for the locations and counters you actually run.
              </p>

              <div className="mt-8 inline-flex items-center gap-1 rounded-full border border-border bg-surface p-1">
                {[
                  { id: false, label: "Monthly" },
                  { id: true, label: "Annual · save up to 25%" },
                ].map((o) => (
                  <button
                    key={String(o.id)}
                    onClick={() => setAnnual(o.id)}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
                      annual === o.id
                        ? "bg-brand text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Plan cards */}
        <section className="bg-pearl">
          <div className={cn("mx-auto grid w-full max-w-[1728px] w-[98%] gap-6 px-4 pb-16 lg:items-start lg:px-6 lg:pb-24", dynamicPlans.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
            {dynamicPlans.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.06} className={cn(p.recommended && "lg:-mt-6")}>
                <div
                  className={cn(
                    "relative flex h-full flex-col rounded-3xl border p-7 transition-all duration-300",
                    p.recommended
                      ? "border-primary/40 bg-surface shadow-[var(--shadow-glow,0_24px_70px_-30px_rgba(99,91,255,0.55))]"
                      : "border-border bg-surface hover:shadow-md",
                  )}
                  style={
                    p.recommended
                      ? {
                        backgroundImage:
                          "radial-gradient(120% 60% at 50% 0%, color-mix(in oklab, var(--violet) 10%, transparent), transparent 60%), linear-gradient(var(--surface), var(--surface))",
                      }
                      : undefined
                  }
                >
                  {(p.badge || p.recommended) ? (
                    <span className="absolute -top-3 left-7 rounded-full bg-brand px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-primary-foreground shadow-xs animate-pulse">
                      {p.badge || "Recommended"}
                    </span>
                  ) : null}
                  <h2 className="font-display text-xl font-bold">{p.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{p.tagline}</p>
                  <div className="mt-5 flex items-end gap-1">
                    <span className="font-display text-4xl font-bold tabular-nums">
                      ₹{(annual ? p.annual : p.monthly).toLocaleString("en-IN")}
                    </span>
                    <span className="pb-1.5 text-sm text-muted-foreground">
                      /{annual ? "year" : "month"}
                    </span>
                  </div>
                  <div className="mt-6 space-y-4">
                    {/* Included Features */}
                    <ul className="grid gap-2.5 text-sm">
                      {((p as any).featureList
                        ? ((p as any).featureList as any[]).filter((f) => f.included)
                        : p.features.map((f: string) => ({ label: f, included: true }))
                      ).map((item: any, idx: number) => (
                        <li key={`inc-${idx}`} className="flex gap-2 items-center">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500 font-bold" />
                          <span className="text-xs sm:text-sm text-foreground font-medium">
                            {item.label}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {/* Unprovided Features (NO line-through, clean subtle presentation) */}
                    {(p as any).featureList &&
                      ((p as any).featureList as any[]).filter((f) => !f.included).length > 0 && (
                        <div className="pt-3 border-t border-border/50 space-y-2">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">
                            Not Included
                          </div>
                          <ul className="grid gap-2 text-sm">
                            {((p as any).featureList as any[])
                              .filter((f) => !f.included)
                              .map((item: any, idx: number) => (
                                <li key={`unp-${idx}`} className="flex gap-2 items-center opacity-70">
                                  <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
                                  <span className="text-xs sm:text-sm text-muted-foreground font-normal">
                                    {item.label}
                                  </span>
                                </li>
                              ))}
                          </ul>
                        </div>
                      )}
                  </div>
                  <div className="mt-7 pt-1 grow flex items-end">
                    <Button
                      asChild
                      size="lg"
                      variant={p.recommended ? "brand" : "outline"}
                      className="w-full cursor-pointer hover:scale-102 active:scale-98 transition-all"
                    >
                      <Link to="/signup" search={{ package: p.name, duration: annual ? "yearly" : "monthly" } as any}>
                        Choose {p.name}
                      </Link>
                    </Button>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Comparison table */}
        <section className="bg-ice-tint">
          <div className="mx-auto w-full max-w-[1728px] w-[98%] px-4 py-16 lg:px-6 lg:py-24">
            <Reveal className="mb-8 max-w-2xl">
              <h2 className="text-3xl font-bold sm:text-4xl">Compare every line item.</h2>
              <p className="mt-3 text-muted-foreground">
                The full feature matrix, so procurement never has to ask a follow-up question.
              </p>
            </Reveal>
            <Reveal>
              <div className="overflow-x-auto rounded-3xl border border-border bg-surface">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Feature
                      </th>
                      {PLANS.map((p) => (
                        <th key={p.id} className="px-5 py-4 text-center font-display text-base font-bold">
                          {p.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARISON.map((g) => (
                      <Fragment key={g.group}>
                        <tr className="bg-accent/40">
                          <td
                            colSpan={4}
                            className="px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary"
                          >
                            {g.group}
                          </td>
                        </tr>
                        {g.rows.map((r) => (
                          <tr key={r.label} className="border-b border-border/60 last:border-0">
                            <td className="px-5 py-3.5 text-muted-foreground">{r.label}</td>
                            {r.cells.map((c, idx) => (
                              <td key={idx} className="px-5 py-3.5 text-center">
                                {typeof c === "string" ? (
                                  <span className="font-medium">{c}</span>
                                ) : c ? (
                                  <Check className="mx-auto h-4 w-4 text-emerald" />
                                ) : (
                                  <Minus className="mx-auto h-4 w-4 text-muted-foreground/50" />
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </Reveal>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-pearl">
          <div className="mx-auto grid w-full max-w-[1728px] w-[98%] gap-10 px-4 py-16 lg:grid-cols-[38fr_62fr] lg:px-6 lg:py-24">
            <Reveal>
              <h2 className="text-3xl font-bold sm:text-4xl">Everything else you're wondering.</h2>
              <p className="mt-3 text-muted-foreground">
                Still stuck? The live demo answers most of it faster than a sales call.
              </p>
              <Button asChild variant="outline" size="lg" className="mt-6">
                <Link to="/app">Open the live demo</Link>
              </Button>
            </Reveal>
            <Reveal>
              <div className="rounded-3xl border border-border bg-surface px-6 py-2">
                <Accordion type="single" collapsible>
                  {FAQ.map((f) => (
                    <AccordionItem key={f.q} value={f.q}>
                      <AccordionTrigger className="text-left text-base font-semibold">
                        {f.q}
                      </AccordionTrigger>
                      <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                        {f.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Final CTA band */}
        <section className="mx-auto w-full max-w-[1728px] w-[98%] px-4 pb-20 lg:px-6">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2rem] bg-brand px-8 py-14 text-center text-primary-foreground">
              <h2 className="font-display text-3xl font-bold sm:text-4xl">Still deciding?</h2>
              <p className="mx-auto mt-3 max-w-xl text-sm opacity-90 sm:text-base">
                Start a free 14-day trial on any plan. Configure a branch, print a QR code and watch
                your first token move in under five minutes.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg" variant="coral">
                  <Link to="/signup">Start your free trial</Link>
                </Button>
                <Button asChild size="lg" variant="glass">
                  <Link to="/app">Book a demo walkthrough</Link>
                </Button>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
