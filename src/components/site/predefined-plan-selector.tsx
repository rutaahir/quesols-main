import { useState, useMemo, useEffect } from "react";
import {
  Check,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Monitor,
  Smartphone,
  Tv,
  Utensils,
  Layers,
  Sliders,
  Building2,
  Calendar,
  Percent,
  Tag,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Package } from "@/lib/quesole/types";
import { motion } from "framer-motion";

interface PredefinedPlanSelectorProps {
  branches: Array<{
    name: string;
    city: string;
    address?: string | undefined;
    mode?: "SERVICE_BASED" | "NON_SERVICE_BASED" | undefined;
    channel_type?: "ONSITE_ONLY" | "ONLINE_ONLY" | "HYBRID" | undefined;
  }>;
  packages: Package[];
  companyName?: string | undefined;
  initialPackageName?: string | undefined;
  initialDurationMonths?: number | undefined;
  onChooseCustomPlan: () => void;
  onSubmit: (configData: any) => void;
  onBack: () => void;
}

export function PredefinedPlanSelector({
  branches,
  packages,
  companyName = "Your Company",
  initialPackageName,
  initialDurationMonths = 1,
  onChooseCustomPlan,
  onSubmit,
  onBack,
}: PredefinedPlanSelectorProps) {
  // Filter active packages and sort by display_order
  const activePackages = useMemo(() => {
    const list = packages.filter((p) => p.is_active);
    return list.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
  }, [packages]);

  // Determine fallback default package (prefer "Standard" or first active)
  const defaultPkg = useMemo(() => {
    if (initialPackageName) {
      const match = activePackages.find(
        (p) => p.name.toLowerCase() === initialPackageName.toLowerCase()
      );
      if (match) return match;
    }
    const standard = activePackages.find((p) => p.name.toLowerCase().includes("standard"));
    return standard || activePackages[0] || null;
  }, [activePackages, initialPackageName]);

  // Billing Cycle: "monthly" (1 month) or "yearly" (12 months)
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    initialDurationMonths === 12 ? "yearly" : "monthly"
  );

  // Selected package for each branch: branchIndex -> Package
  const [branchSelections, setBranchSelections] = useState<Record<number, Package>>(() => {
    const initial: Record<number, Package> = {};
    branches.forEach((_, idx) => {
      if (defaultPkg) initial[idx] = defaultPkg;
    });
    return initial;
  });

  // Keep branchSelections synchronized if branches change or defaultPkg loads
  useEffect(() => {
    if (!defaultPkg) return;
    setBranchSelections((prev) => {
      const updated = { ...prev };
      branches.forEach((_, idx) => {
        if (!updated[idx]) {
          updated[idx] = defaultPkg;
        }
      });
      return updated;
    });
  }, [branches, defaultPkg]);

  const handleSelectPackageForBranch = (branchIndex: number, pkg: Package) => {
    setBranchSelections((prev) => ({
      ...prev,
      [branchIndex]: pkg,
    }));
  };

  const handleApplyToAllBranches = (pkg: Package) => {
    const updated: Record<number, Package> = {};
    branches.forEach((_, idx) => {
      updated[idx] = pkg;
    });
    setBranchSelections(updated);
  };

  // Pricing calculations
  const isAnnual = billingCycle === "yearly";
  const durationMonths = isAnnual ? 12 : 1;

  const calculation = useMemo(() => {
    let monthlySubtotal = 0;
    let actualSubtotal = 0;
    let totalDesks = 0;
    let totalServices = 0;
    let totalKiosks = 0;
    let totalDisplays = 0;
    let totalKot = 0;

    branches.forEach((_, idx) => {
      const pkg = branchSelections[idx] || defaultPkg;
      if (!pkg) return;
      const mPrice = Number(pkg.price_monthly || 0);
      const yPrice = Number(pkg.price_yearly || mPrice * 12);

      monthlySubtotal += mPrice;
      actualSubtotal += isAnnual ? yPrice : mPrice;

      totalDesks += Number(pkg.max_users || 0);
      totalServices += Number(pkg.max_services || 0);
      totalKiosks += Number(pkg.max_kiosks || 0);
      totalDisplays += Number(pkg.max_displays || 0);
      totalKot += Number(pkg.max_kot_terminals || 0);
    });

    const isPool = (branchSelections[0] || defaultPkg)?.allocation_scope === "total_pool";
    if (isPool && defaultPkg) {
      // In shared pool mode, the pool quotas represent the total ceiling for the entire company
      totalDesks = Number(defaultPkg.max_users || 0);
      totalServices = Number(defaultPkg.max_services || 0);
      totalKiosks = Number(defaultPkg.max_kiosks || 0);
      totalDisplays = Number(defaultPkg.max_displays || 0);
      totalKot = Number(defaultPkg.max_kot_terminals || 0);
    }

    const fullYearCost = monthlySubtotal * 12;
    const annualSavings = isAnnual && fullYearCost > actualSubtotal ? fullYearCost - actualSubtotal : 0;
    const taxRate = 0.18; // 18% GST standard
    const taxAmount = Math.round(actualSubtotal * taxRate);
    const grandTotal = actualSubtotal + taxAmount;

    return {
      monthlySubtotal,
      actualSubtotal,
      annualSavings,
      taxAmount,
      grandTotal,
      totalDesks,
      totalServices,
      totalKiosks,
      totalDisplays,
      totalKot,
    };
  }, [branches, branchSelections, defaultPkg, isAnnual]);

  const handleProceed = () => {
    // Build mapped branches
    const mappedBranches = branches.map((b, idx) => {
      const pkg = branchSelections[idx] || defaultPkg;
      const flags = pkg?.feature_flags || {};

      return {
        name: b.name,
        branchName: b.name,
        city: b.city,
        address: b.address || "",
        mode: b.mode || "SERVICE_BASED",
        channel_type: b.channel_type || "HYBRID",
        operatorQty: Number(pkg?.max_users || 1),
        operator_qty: Number(pkg?.max_users || 1),
        serviceQty: Number(pkg?.max_services || 1),
        service_qty: Number(pkg?.max_services || 1),
        kioskQty: Number(pkg?.max_kiosks || 0),
        kiosk_qty: Number(pkg?.max_kiosks || 0),
        displayQty: Number(pkg?.max_displays || 0),
        kotQty: Number(pkg?.max_kot_terminals || 0),
        tokenDeliverySelections: ["SCREEN_ONLY"],
        token_delivery_selections: ["SCREEN_ONLY"],
        activeMethods: ["1", "2"],
        allocations: {
          operator_screens: Number(pkg?.max_users || 1),
          services: Number(pkg?.max_services || 1),
          paper_roll_screens: Number(pkg?.max_kiosks || 0),
          live_displays: Number(pkg?.max_displays || 0),
          kot: Number(pkg?.max_kot_terminals || 0),
        },
        serviceAssignments: {},
        addons: {
          operator_screens: 0,
          paper_roll_screens: 0,
          services: 0,
          printed_qr: 0,
          online_appointments: Boolean(flags.online_appointments),
          qr_code_queue: Boolean(flags.qr_code_queue),
          sms_notifications: Boolean(flags.sms_notifications),
          whatsapp_notifications: Boolean(flags.whatsapp_notifications),
          advanced_analytics: Boolean(flags.advanced_analytics),
          custom_branding: Boolean(flags.custom_branding),
        },
        packageName: pkg?.name || "Standard",
        package_id: pkg?.id,
      };
    });

    // Itemized aggregates across all branches
    const itemizedSelections: Record<string, number> = {
      branches: branches.length,
      operator_screens: calculation.totalDesks,
      services: calculation.totalServices,
      paper_roll_screens: calculation.totalKiosks,
      live_displays: calculation.totalDisplays,
      kot: calculation.totalKot,
    };

    const quote = {
      quote_id: `QUOTE-PREDEF-${Date.now()}`,
      is_predefined_package: true,
      raw_total: calculation.monthlySubtotal,
      discount_percent: isAnnual ? Math.round((calculation.annualSavings / (calculation.monthlySubtotal * 12 || 1)) * 100) : 0,
      discount_amount: calculation.annualSavings,
      total: calculation.actualSubtotal,
      gst_percent: 18,
      gst_amount: calculation.taxAmount,
      grand_total: calculation.grandTotal,
      currency: "INR",
      duration_months: durationMonths,
      billing_cycle: billingCycle,
      subtotal: calculation.actualSubtotal,
      discount: calculation.annualSavings,
      tax: calculation.taxAmount,
      tax_rate: 18,
      itemized: {
        branches_subtotal: 0,
        operators_subtotal: 0,
        services_subtotal: 0,
        kiosks_subtotal: 0,
        qr_subtotal: 0,
        delivery_subtotal: 0,
        online_subtotal: 0,
        other_features_subtotal: 0,
        plans: branches.map((b, idx) => {
          const pkg = branchSelections[idx] || defaultPkg;
          const price = isAnnual ? Number(pkg?.price_yearly || 0) : Number(pkg?.price_monthly || 0);
          return {
            branch: b.name,
            package: pkg?.name || "Standard",
            price,
            desks: pkg?.max_users,
            services: pkg?.max_services,
            kiosks: pkg?.max_kiosks,
            displays: pkg?.max_displays,
            kot: pkg?.max_kot_terminals,
          };
        }),
      },
    };

    onSubmit({
      solution: "ONSITE_ONLINE",
      branches: mappedBranches,
      durationMonths,
      totalPrice: calculation.grandTotal,
      quote,
      companyAddons: {},
      itemizedSelections,
      is_predefined_package: true,
      plan_selection_mode: "predefined",
      portalName: companyName,
      primaryColor: "#6366F1",
      displayAddress: branches[0]?.address || branches[0]?.city || "",
      enabledCustomerFields: ["name", "email", "phone"],
      enabledBookingFields: ["date_slot", "message"],
      enabledNotificationChannels: ["email"],
      companySlug: companyName.toLowerCase().replace(/[^a-z0-9]/g, "-"),
    });
  };

  return (
    <div className="space-y-8 text-left">
      {/* ── HEADER & BILLING TOGGLE ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 border-b border-border/50 pb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand/10 text-brand text-xs font-bold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            Phase 2 of 3 · Plan Selection
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            Select a Plan for Your Branches
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Choose a turnkey package tailored for each branch, or customize allocations directly.
          </p>
        </div>

        {/* Monthly vs Yearly Billing Switcher */}
        <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
          <div className="inline-flex items-center rounded-2xl bg-muted/60 p-1.5 border border-border/70 shadow-inner">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={cn(
                "rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer",
                billingCycle === "monthly"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Billed Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("yearly")}
              className={cn(
                "rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                billingCycle === "yearly"
                  ? "bg-brand text-white shadow-sm shadow-brand/20"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span>Billed Annually</span>
              <span className="text-[10px] bg-emerald-500 text-white px-2 py-0.5 rounded-full font-black uppercase">
                Save up to 25%
              </span>
            </button>
          </div>
          {isAnnual && calculation.annualSavings > 0 && (
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              🎉 Saving ₹{calculation.annualSavings.toLocaleString("en-IN")} per year
            </span>
          )}
        </div>
      </div>

      {/* ── CUSTOM PLAN CALLOUT BANNER ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-brand/10 to-transparent border border-indigo-500/25">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-foreground">
              Need custom desk counts, token printers, or special hardware?
            </div>
            <div className="text-xs text-muted-foreground">
              You can itemize your own custom package per branch with our dynamic plan builder.
            </div>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={onChooseCustomPlan}
          className="rounded-xl text-xs font-bold border-indigo-500/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 shrink-0 gap-1.5 cursor-pointer"
        >
          <Sliders className="h-3.5 w-3.5" /> Choose Custom Plan
        </Button>
      </div>

      {/* ── BRANCHES PLAN SELECTOR ── */}
      <div className="space-y-8">
        {branches.map((branch, bIdx) => {
          const selectedPkg = branchSelections[bIdx] || defaultPkg;

          return (
            <div
              key={bIdx}
              className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 space-y-5 shadow-xs"
            >
              {/* Branch Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/50 pb-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-brand/10 text-brand flex items-center justify-center font-bold text-sm shrink-0 border border-brand/20">
                    {bIdx + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-foreground">
                        {branch.name}
                      </h3>
                      <span className="text-[11px] font-medium text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-md">
                        {branch.city}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      Selected: <strong className="text-foreground">{selectedPkg?.name || "Standard"}</strong> (₹{isAnnual ? Number(selectedPkg?.price_yearly || 0).toLocaleString("en-IN") + "/yr" : Number(selectedPkg?.price_monthly || 0).toLocaleString("en-IN") + "/mo"})
                    </div>
                  </div>
                </div>

                {branches.length > 1 && selectedPkg && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleApplyToAllBranches(selectedPkg)}
                    className="text-xs font-bold text-brand hover:text-brand hover:bg-brand/10 rounded-xl cursor-pointer self-start sm:self-auto"
                  >
                    Apply "{selectedPkg.name}" to all {branches.length} branches
                  </Button>
                )}
              </div>

              {/* Package Cards for this Branch */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {activePackages.map((pkg) => {
                  const isSelected = selectedPkg?.id === pkg.id;
                  const flags = pkg.feature_flags || {};
                  const price = isAnnual ? Number(pkg.price_yearly) : Number(pkg.price_monthly);

                  return (
                    <div
                      key={pkg.id}
                      onClick={() => handleSelectPackageForBranch(bIdx, pkg)}
                      className={cn(
                        "relative rounded-2xl border p-4 sm:p-5 transition-all duration-200 flex flex-col justify-between gap-4 cursor-pointer select-none",
                        isSelected
                          ? "border-brand bg-gradient-to-b from-brand/10 via-brand/5 to-transparent ring-2 ring-brand/20 shadow-md shadow-brand/10"
                          : "border-border/70 bg-background hover:border-brand/40 hover:bg-muted/20"
                      )}
                    >
                      {/* Top Checkbox Pill & Badge */}
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={cn(
                            "h-5 w-5 rounded-full flex items-center justify-center transition-all",
                            isSelected
                              ? "bg-brand text-white shadow-xs"
                              : "border-2 border-border/80 bg-background"
                          )}
                        >
                          {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                        </div>

                        {pkg.badge && (
                          <span
                            className={cn(
                              "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border",
                              isSelected
                                ? "bg-brand text-white border-brand"
                                : "bg-muted text-muted-foreground border-border/60"
                            )}
                          >
                            {pkg.badge}
                          </span>
                        )}
                      </div>

                      {/* Package Title & Price */}
                      <div className="space-y-1">
                        <h4 className="font-display font-black text-base text-foreground">
                          {pkg.name}
                        </h4>
                        <p className="text-xs text-muted-foreground line-clamp-2 min-h-[32px]">
                          {pkg.description || "Turnkey queue package."}
                        </p>

                        <div className="pt-2 flex items-baseline gap-1">
                          <span className="text-2xl font-black text-foreground">
                            ₹{price.toLocaleString("en-IN")}
                          </span>
                          <span className="text-xs text-muted-foreground font-medium">
                            /{isAnnual ? "yr" : "mo"}
                          </span>
                        </div>
                      </div>

                      {/* Quotas */}
                      <div className="space-y-1.5 pt-2 border-t border-border/50 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <Building2 className="h-3 w-3 text-emerald-500" /> Locations
                          </span>
                          <strong className="text-foreground">{pkg.max_branches || 1}</strong>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <Monitor className="h-3 w-3 text-brand" /> Desks
                          </span>
                          <strong className="text-foreground">
                            {pkg.max_users} {pkg.allocation_scope === "total_pool" ? "(Pool)" : "/branch"}
                          </strong>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <Layers className="h-3 w-3 text-indigo-500" /> Services
                          </span>
                          <strong className="text-foreground">
                            {pkg.max_services} {pkg.allocation_scope === "total_pool" ? "(Pool)" : "/branch"}
                          </strong>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <Smartphone className="h-3 w-3 text-emerald-500" /> Kiosks
                          </span>
                          <strong className="text-foreground">
                            {pkg.max_kiosks} {pkg.allocation_scope === "total_pool" ? "(Pool)" : "/branch"}
                          </strong>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <Tv className="h-3 w-3 text-sky-500" /> Displays
                          </span>
                          <strong className="text-foreground">
                            {pkg.max_displays} {pkg.allocation_scope === "total_pool" ? "(Pool)" : "/branch"}
                          </strong>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <Utensils className="h-3 w-3 text-amber-500" /> KOT Terminals
                          </span>
                          <strong className={cn(pkg.max_kot_terminals > 0 ? "text-foreground" : "text-muted-foreground font-normal")}>
                            {pkg.max_kot_terminals > 0 ? `${pkg.max_kot_terminals} ${pkg.allocation_scope === "total_pool" ? "(Pool)" : "/branch"}` : "None"}
                          </strong>
                        </div>

                        <div className="flex items-center justify-between text-[10.5px] font-semibold text-brand bg-brand/5 px-2 py-0.5 rounded-md border border-brand/10 mt-1">
                          <span>Rule</span>
                          <span>{pkg.allocation_scope === "total_pool" ? "Shared Pool Across Branches" : "Per Branch Allocation"}</span>
                        </div>

                        {/* Feature Badges Preview (NO line-through) */}
                        <div className="pt-2 border-t border-border/40 grid grid-cols-2 gap-1 text-[10px]">
                          <span className={cn("flex items-center gap-1 truncate", (pkg.feature_flags?.online_appointments ?? true) ? "text-foreground font-medium" : "text-muted-foreground/60")}>
                            {(pkg.feature_flags?.online_appointments ?? true) ? <Check className="h-2.5 w-2.5 text-emerald-500 shrink-0" /> : <X className="h-2.5 w-2.5 text-muted-foreground/50 shrink-0" />} Online Booking
                          </span>
                          <span className={cn("flex items-center gap-1 truncate", (pkg.feature_flags?.qr_code_queue ?? true) ? "text-foreground font-medium" : "text-muted-foreground/60")}>
                            {(pkg.feature_flags?.qr_code_queue ?? true) ? <Check className="h-2.5 w-2.5 text-emerald-500 shrink-0" /> : <X className="h-2.5 w-2.5 text-muted-foreground/50 shrink-0" />} QR Queue
                          </span>
                          <span className={cn("flex items-center gap-1 truncate", (pkg.feature_flags?.sms_notifications || pkg.feature_flags?.whatsapp_notifications) ? "text-foreground font-medium" : "text-muted-foreground/60")}>
                            {(pkg.feature_flags?.sms_notifications || pkg.feature_flags?.whatsapp_notifications) ? <Check className="h-2.5 w-2.5 text-emerald-500 shrink-0" /> : <X className="h-2.5 w-2.5 text-muted-foreground/50 shrink-0" />} SMS/WA Alerts
                          </span>
                          <span className={cn("flex items-center gap-1 truncate", pkg.feature_flags?.advanced_analytics ? "text-foreground font-medium" : "text-muted-foreground/60")}>
                            {pkg.feature_flags?.advanced_analytics ? <Check className="h-2.5 w-2.5 text-emerald-500 shrink-0" /> : <X className="h-2.5 w-2.5 text-muted-foreground/50 shrink-0" />} Analytics &amp; SLA
                          </span>
                        </div>
                      </div>

                      {/* Select Pill Button */}
                      <div
                        className={cn(
                          "w-full text-center text-xs font-bold py-2 rounded-xl border transition-all mt-1",
                          isSelected
                            ? "bg-brand text-white border-brand shadow-xs"
                            : "border-border/80 bg-muted/40 text-foreground group-hover:border-brand/40"
                        )}
                      >
                        {isSelected ? "Selected" : `Choose ${pkg.name}`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── GRAND TOTAL SUMMARY & PROCEED ── */}
      <div className="p-6 rounded-3xl border border-border/80 bg-muted/30 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h4 className="font-display font-black text-lg text-foreground">
              Total Order Breakdown
            </h4>
            <p className="text-xs text-muted-foreground">
              Covers {branches.length} branch{branches.length > 1 ? "es" : ""} on {isAnnual ? "Annual (12 Months)" : "Monthly"} Billing.
            </p>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-xs uppercase font-bold text-muted-foreground">Grand Total:</span>
            <span className="text-3xl font-black text-foreground">
              ₹{calculation.grandTotal.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-muted-foreground font-medium">
              (incl. 18% GST)
            </span>
          </div>
        </div>

        {/* Branch Summary Chips */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-2 border-t border-border/40">
          {branches.map((b, idx) => {
            const pkg = branchSelections[idx] || defaultPkg;
            const price = isAnnual ? Number(pkg?.price_yearly || 0) : Number(pkg?.price_monthly || 0);

            return (
              <div
                key={idx}
                className="p-3 rounded-xl border border-border/60 bg-background flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-bold text-foreground">{b.name}</div>
                  <div className="text-[11px] text-muted-foreground">
                    Plan: <strong>{pkg?.name}</strong> ({pkg?.max_users} Desks, {pkg?.max_kiosks} Kiosks)
                  </div>
                </div>
                <div className="font-mono font-bold text-brand">
                  ₹{price.toLocaleString("en-IN")}
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="flex-1 h-12 rounded-xl font-bold cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Company Details
          </Button>

          <Button
            type="button"
            onClick={handleProceed}
            className="flex-[2] h-12 rounded-xl bg-gradient-to-r from-brand via-indigo-600 to-violet-600 text-white font-bold shadow-lg shadow-brand/25 hover:shadow-brand/35 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer"
          >
            Continue to Verification & Payment <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}
