import { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  Copy,
  Sparkles,
  Monitor,
  Tv,
  Smartphone,
  Utensils,
  QrCode,
  Calendar,
  MessageSquare,
  BarChart3,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  CreditCard,
  Tag,
  Eye,
  EyeOff,
  Percent,
  Sliders,
  Building2,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { useQuesole } from "@/lib/quesole/store";
import type { Package } from "@/lib/quesole/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function PackageManager() {
  const { state, actions } = useQuesole();
  const packages = state.packages || [];

  const [editingPackage, setEditingPackage] = useState<Package | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    name: "",
    description: "",
    badge: "",
    max_branches: 1,
    max_users: 1,
    max_services: 1,
    max_kiosks: 1,
    max_displays: 1,
    max_kot_terminals: 1,
    price_monthly: 999,
    price_yearly: 9990,
    discount_percentage: 16.66,
    is_active: true,
    display_order: 1,
    // Checkbox toggles for hardware/modules
    has_branches: true,
    has_operator_desks: true,
    has_services: true,
    has_kiosk: true,
    has_live_display: true,
    has_kot: true, // auto-select KOT by default
    online_appointments: true,
    qr_code_queue: true,
    sms_notifications: false,
    whatsapp_notifications: false,
    advanced_analytics: false,
    custom_branding: false,
    allocation_scope: "per_branch" as "per_branch" | "total_pool",
  });

  const handleOpenCreate = () => {
    setEditingPackage(null);
    setForm({
      name: "",
      description: "",
      badge: "Standard",
      max_branches: 1,
      max_users: 1,
      max_services: 1,
      max_kiosks: 1,
      max_displays: 1,
      max_kot_terminals: 1,
      price_monthly: 999,
      price_yearly: 9990,
      discount_percentage: 16.66,
      is_active: true,
      display_order: (packages.length + 1),
      has_branches: true,
      has_operator_desks: true,
      has_services: true,
      has_kiosk: true,
      has_live_display: true,
      has_kot: true, // auto-select KOT by default
      online_appointments: true,
      qr_code_queue: true,
      sms_notifications: false,
      whatsapp_notifications: false,
      advanced_analytics: true,
      custom_branding: false,
      allocation_scope: "per_branch" as "per_branch" | "total_pool",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (pkg: Package) => {
    setEditingPackage(pkg);
    const flags = pkg.feature_flags || {};
    const monthly = Number(pkg.price_monthly || 0);
    const yearly = Number(pkg.price_yearly || 0);
    const discount = Number(pkg.discount_percentage || (monthly > 0 ? ((monthly * 12 - yearly) / (monthly * 12)) * 100 : 0));
    const hasKot = (pkg.max_kot_terminals || 0) > 0 || Boolean(flags.has_kot);

    setForm({
      name: pkg.name || "",
      description: pkg.description || "",
      badge: pkg.badge || "",
      max_branches: pkg.max_branches || 1,
      max_users: pkg.max_users || 1,
      max_services: pkg.max_services || 1,
      max_kiosks: pkg.max_kiosks ?? 1,
      max_displays: pkg.max_displays ?? 1,
      max_kot_terminals: pkg.max_kot_terminals || (hasKot ? 1 : 1),
      price_monthly: monthly,
      price_yearly: yearly,
      discount_percentage: Number(discount.toFixed(2)),
      is_active: pkg.is_active ?? true,
      display_order: pkg.display_order || 1,
      has_branches: (pkg.max_branches || 1) >= 1,
      has_operator_desks: (pkg.max_users || 0) > 0 || Boolean(flags.has_operator_desks ?? true),
      has_services: (pkg.max_services || 0) > 0 || Boolean(flags.has_services ?? true),
      has_kiosk: (pkg.max_kiosks || 0) > 0 || Boolean(flags.has_kiosk),
      has_live_display: (pkg.max_displays || 0) > 0 || Boolean(flags.has_live_display),
      has_kot: hasKot || true, // auto-select KOT
      online_appointments: Boolean(flags.online_appointments ?? true),
      qr_code_queue: Boolean(flags.qr_code_queue ?? true),
      sms_notifications: Boolean(flags.sms_notifications),
      whatsapp_notifications: Boolean(flags.whatsapp_notifications),
      advanced_analytics: Boolean(flags.advanced_analytics),
      custom_branding: Boolean(flags.custom_branding),
      allocation_scope: (pkg.allocation_scope || "per_branch") as "per_branch" | "total_pool",
    });
    setIsModalOpen(true);
  };

  // Synchronize Monthly / Yearly / Discount calculation
  const handleMonthlyChange = (val: number) => {
    const monthly = Math.max(0, val);
    const discount = form.discount_percentage;
    const yearly = Math.round(monthly * 12 * (1 - discount / 100));
    setForm((f) => ({ ...f, price_monthly: monthly, price_yearly: yearly }));
  };

  const handleDiscountChange = (val: number) => {
    const discount = Math.min(100, Math.max(0, val));
    const yearly = Math.round(form.price_monthly * 12 * (1 - discount / 100));
    setForm((f) => ({ ...f, discount_percentage: discount, price_yearly: yearly }));
  };

  const handleYearlyChange = (val: number) => {
    const yearly = Math.max(0, val);
    const fullYear = form.price_monthly * 12;
    const discount = fullYear > 0 ? Math.max(0, ((fullYear - yearly) / fullYear) * 100) : 0;
    setForm((f) => ({ ...f, price_yearly: yearly, discount_percentage: Number(discount.toFixed(2)) }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Package name is required.");
      return;
    }

    setIsSaving(true);
    try {
      const payload: Partial<Package> = {
        name: form.name.trim(),
        description: form.description.trim(),
        badge: form.badge.trim(),
        max_branches: form.has_branches ? Math.max(1, form.max_branches) : 1,
        max_users: form.has_operator_desks ? Math.max(1, form.max_users) : 0,
        max_services: form.has_services ? Math.max(1, form.max_services) : 0,
        max_kiosks: form.has_kiosk ? Math.max(1, form.max_kiosks) : 0,
        max_displays: form.has_live_display ? Math.max(1, form.max_displays) : 0,
        max_kot_terminals: form.has_kot ? Math.max(1, form.max_kot_terminals) : 0,
        price_monthly: Number(form.price_monthly),
        price_yearly: Number(form.price_yearly),
        discount_percentage: Number(form.discount_percentage),
        is_active: form.is_active,
        allocation_scope: form.allocation_scope,
        display_order: Number(form.display_order),
        feature_flags: {
          has_branches: form.has_branches,
          has_kot: form.has_kot,
          has_kiosk: form.has_kiosk,
          has_operator_desks: form.has_operator_desks,
          has_services: form.has_services,
          has_live_display: form.has_live_display,
          online_appointments: form.online_appointments,
          qr_code_queue: form.qr_code_queue,
          sms_notifications: form.sms_notifications,
          whatsapp_notifications: form.whatsapp_notifications,
          advanced_analytics: form.advanced_analytics,
          custom_branding: form.custom_branding,
        },
      };

      if (editingPackage) {
        await actions.updatePackage(editingPackage.id, payload);
        toast.success(`Package "${form.name}" updated successfully!`);
      } else {
        await actions.createPackage(payload);
        toast.success(`New package "${form.name}" created successfully!`);
      }
      setIsModalOpen(false);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to save package.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (pkg: Package) => {
    if (!confirm(`Are you sure you want to delete package "${pkg.name}"?`)) return;
    setIsDeleting(pkg.id);
    try {
      await actions.deletePackage(pkg.id);
      toast.success(`Package "${pkg.name}" deleted.`);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete package.");
    } finally {
      setIsDeleting(null);
    }
  };

  const handleToggleActive = async (pkg: Package) => {
    try {
      await actions.updatePackage(pkg.id, { is_active: !pkg.is_active });
      toast.success(`Package "${pkg.name}" is now ${!pkg.is_active ? "Active" : "Inactive"}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to update package status.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-brand/10 via-brand/5 to-transparent p-5 sm:p-6 rounded-3xl border border-brand/20">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/15 text-brand text-xs font-bold tracking-wide uppercase">
            <Layers className="h-3.5 w-3.5" />
            Superadmin · Predefined Packages
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            Package Manager
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
            Create and edit predefined pricing tiers with itemized allocations (Operator Desks, Services Counters, Kiosks, Displays, KOT). These plans appear on the homepage, pricing table, and registration onboarding.
          </p>
        </div>

        <Button
          onClick={handleOpenCreate}
          variant="brand"
          className="rounded-2xl h-11 px-5 font-bold shadow-lg shadow-brand/20 flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Create Package
        </Button>
      </div>

      {/* Quick Stat Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="panel p-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-2xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-black text-foreground">{packages.length}</div>
            <div className="text-xs text-muted-foreground font-medium">Total Packages</div>
          </div>
        </div>

        <div className="panel p-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-black text-foreground">
              {packages.filter((p) => p.is_active).length}
            </div>
            <div className="text-xs text-muted-foreground font-medium">Active on Portal</div>
          </div>
        </div>

        <div className="panel p-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Percent className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-black text-foreground">
              {packages.length > 0 ? Math.max(...packages.map((p) => Number(p.discount_percentage || 0))) : 0}%
            </div>
            <div className="text-xs text-muted-foreground font-medium">Max Annual Savings</div>
          </div>
        </div>

        <div className="panel p-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Tag className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-black text-foreground">₹{packages.length > 0 ? Math.min(...packages.map((p) => Number(p.price_monthly || 0))) : 0}</div>
            <div className="text-xs text-muted-foreground font-medium">Starting Monthly Price</div>
          </div>
        </div>
      </div>

      {/* Package Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {packages.map((pkg) => {
          const flags = pkg.feature_flags || {};
          const isPop = Boolean(pkg.badge);

          return (
            <div
              key={pkg.id}
              className={cn(
                "relative rounded-3xl border transition-all duration-200 flex flex-col justify-between overflow-hidden group shadow-sm hover:shadow-md",
                pkg.is_active
                  ? "bg-card border-border/70 hover:border-brand/40"
                  : "bg-muted/30 border-dashed border-border/60 opacity-75"
              )}
            >
              {/* Top Accent Strip */}
              <div
                className={cn(
                  "h-1.5 w-full",
                  isPop ? "bg-gradient-to-r from-brand via-indigo-500 to-violet-500" : "bg-muted-foreground/30"
                )}
              />

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                {/* Header */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-black text-base text-foreground">
                        {pkg.name}
                      </h3>
                      {!pkg.is_active && (
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-600 px-2 py-0.5 rounded-full border border-rose-500/20">
                          Inactive
                        </span>
                      )}
                    </div>

                    
                      
                    {pkg.badge && (
                      <span className="text-[11px] font-black uppercase tracking-wider bg-brand/10 text-brand px-2.5 py-0.5 rounded-full border border-brand/20 shrink-0">
                        {pkg.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2 min-h-[32px]">
                    {pkg.description || "Turnkey queue management configuration for modern multi-service branches."}
                  </p>
                </div>

                {/* Price Display */}
                <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/50 space-y-1">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-foreground">
                      ₹{Number(pkg.price_monthly).toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs text-muted-foreground font-medium">/ month / branch</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                    <span>
                      Yearly: <strong>₹{Number(pkg.price_yearly).toLocaleString("en-IN")}</strong>
                    </span>
                    {Number(pkg.discount_percentage) > 0 && (
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                        {Number(pkg.discount_percentage)}% OFF
                      </span>
                    )}
                  </div>
                </div>

                {/* Included Hardware & Counters */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-1.5 pb-1 border-b border-border/40">
                    <span className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-emerald-500" />
                      <strong>{pkg.max_branches || 1}</strong> Physical Location{(pkg.max_branches || 1) > 1 ? "s" : ""}
                    </span>
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-brand bg-brand/10 px-2 py-0.5 rounded-full border border-brand/20">
                      {pkg.allocation_scope === "total_pool" ? "Shared Pool" : "Per Branch"}
                    </span>
                  </div>

                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Allocated Quotas:
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-background/80 border border-border/50">
                      <Monitor className="h-3.5 w-3.5 text-brand shrink-0" />
                      <span className="font-medium text-[11px] truncate">
                        <strong>{pkg.max_users}</strong> Desks
                      </span>
                    </div>

                    <div className="flex items-center gap-2 p-2 rounded-xl bg-background/80 border border-border/50">
                      <Layers className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                      <span className="font-medium text-[11px] truncate">
                        <strong>{pkg.max_services}</strong> Services
                      </span>
                    </div>

                    <div className="flex items-center gap-2 p-2 rounded-xl bg-background/80 border border-border/50">
                      <Smartphone className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      <span className="font-medium text-[11px] truncate">
                        <strong>{pkg.max_kiosks}</strong> {pkg.max_kiosks === 1 ? "Kiosk" : "Kiosks"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 p-2 rounded-xl bg-background/80 border border-border/50">
                      <Tv className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                      <span className="font-medium text-[11px] truncate">
                        <strong>{pkg.max_displays}</strong> {pkg.max_displays === 1 ? "Display" : "Displays"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 p-2 rounded-xl bg-background/80 border border-border/50 col-span-2">
                      <Utensils className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      <span className="font-medium text-[11px] truncate">
                        <strong>{pkg.max_kot_terminals}</strong> {pkg.max_kot_terminals === 1 ? "KOT Prep Terminal" : "KOT Prep Terminals"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Modules Checklist */}
                <div className="space-y-1.5 pt-1 text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    {flags.online_appointments !== false ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <X className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                    )}
                    <span className={flags.online_appointments !== false ? "text-foreground" : ""}>
                      Online Booking & Appointments
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {flags.qr_code_queue !== false ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <X className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                    )}
                    <span className={flags.qr_code_queue !== false ? "text-foreground" : ""}>
                      Self-Service Mobile QR Queue
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {flags.sms_notifications ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <X className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                    )}
                    <span className={flags.sms_notifications ? "text-foreground" : ""}>
                      SMS / Email Notifications
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {flags.advanced_analytics ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <X className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                    )}
                    <span className={flags.advanced_analytics ? "text-foreground" : ""}>
                      Advanced Analytics & Reports
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="px-5 py-3.5 bg-muted/20 border-t border-border/50 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleActive(pkg)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  title="Toggle package visibility on customer signup and pricing"
                >
                  <Switch checked={pkg.is_active} onCheckedChange={() => handleToggleActive(pkg)} className="scale-75" />
                  <span className="text-[11px]">{pkg.is_active ? "Live" : "Draft"}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEdit(pkg)}
                    className="h-8 px-2.5 text-xs font-semibold rounded-xl hover:border-brand hover:text-brand flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5 text-brand" /> Edit
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(pkg)}
                    disabled={isDeleting === pkg.id}
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl cursor-pointer"
                    title="Delete package"
                  >
                    {isDeleting === pkg.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {packages.length === 0 && (
        <div className="panel p-12 text-center space-y-4">
          <div className="h-16 w-16 mx-auto rounded-3xl bg-brand/10 text-brand flex items-center justify-center">
            <Layers className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display font-bold text-lg text-foreground">No Packages Created Yet</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Create your first predefined plan tier so your customers can select it during registration or from the pricing page.
            </p>
          </div>
          <Button onClick={handleOpenCreate} variant="brand" className="rounded-xl font-bold">
            <Plus className="h-4 w-4 mr-1.5" /> Create First Package
          </Button>
        </div>
      )}

      {/* ── CREATE / EDIT PACKAGE MODAL ── */}
      {isModalOpen && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/75 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl max-h-[min(94vh,850px)] flex flex-col rounded-3xl border border-border/80 bg-background shadow-2xl shadow-brand/10 backdrop-blur-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-border/50 px-6 py-5 shrink-0 bg-muted/20">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-brand/15 to-brand/5 text-brand border border-brand/20 flex items-center justify-center shrink-0 shadow-xs">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold tracking-tight text-foreground">
                    {editingPackage ? `Edit Package: ${editingPackage.name}` : "Create Predefined Package"}
                  </h3>
                  <p className="text-xs text-muted-foreground font-normal mt-0.5">
                    Configure quotas for desks, service counters, displays, and pricing rules
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setIsModalOpen(false)} 
                className="h-8 w-8 rounded-full bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 custom-scrollbar text-left">
                {/* 1. Basic Information */}
                <div className="space-y-3.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-brand flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5" /> 1. Package Identity & Badges
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">
                        Package Name <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        value={form.name}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="e.g. Starter, Standard, Enterprise"
                        required
                        className="h-10 text-xs rounded-xl"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Badge / Tagline (Optional)</Label>
                      <Input
                        value={form.badge}
                        onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))}
                        placeholder="e.g. Most Popular, Best Value, 20% OFF"
                        className="h-10 text-xs rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Description</Label>
                    <textarea
                      value={form.description}
                      onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                      placeholder="Brief summary of who this package is best suited for..."
                      rows={2}
                      className="w-full text-xs rounded-xl p-3 border border-border/80 bg-background focus:outline-none focus:ring-2 focus:ring-brand/20 resize-none font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3.5 pt-1">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Display Order Priority</Label>
                      <Input
                        type="number"
                        value={form.display_order}
                        onChange={(e) => setForm((f) => ({ ...f, display_order: Number(e.target.value) }))}
                        className="h-10 text-xs rounded-xl font-mono"
                      />
                    </div>

                    <div className="space-y-1.5 flex flex-col justify-end">
                      <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/70 bg-muted/20">
                        <span className="text-xs font-semibold">Active & Live on Portal</span>
                        <Switch
                          checked={form.is_active}
                          onCheckedChange={(checked) => setForm((f) => ({ ...f, is_active: checked }))}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Hardware & Included Quotas with Counters */}
                <div className="space-y-3.5 pt-2 border-t border-border/60">
                  <div className="text-xs font-bold uppercase tracking-wider text-brand flex items-center gap-1.5">
                    <Sliders className="h-3.5 w-3.5" /> 2. Included Capacity & Hardware (Checkbox + Stepper)
                  </div>

                  <div className="space-y-3">
                    {/* Item 0: Branches / Locations */}
                    <div className={cn(
                      "p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-4",
                      form.has_branches ? "border-emerald-500/40 bg-emerald-500/5" : "border-border/60 bg-muted/10 opacity-70"
                    )}>
                      <label className="flex items-center gap-3 cursor-pointer select-none flex-1">
                        <input
                          type="checkbox"
                          checked={form.has_branches}
                          onChange={(e) => setForm((f) => ({ ...f, has_branches: e.target.checked }))}
                          className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                        />
                        <div>
                          <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5 text-emerald-500" /> Physical Branches / Locations Limit
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Maximum number of operational branch locations allowed in this package
                          </div>
                        </div>
                      </label>

                      {form.has_branches && (
                        <div className="flex items-center gap-1.5 shrink-0 bg-background border border-border rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_branches: Math.max(1, f.max_branches - 1) }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-9 text-center font-bold text-xs font-mono">
                            {form.max_branches}
                          </span>
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_branches: f.max_branches + 1 }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>

                    
                      

                    {/* Resource Allocation Scope Rule (Per Branch vs Total Company Pool) */}
                    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-foreground flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-brand" />
                            Resource Allocation Rule
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            Set whether the quotas below apply per branch or as a shared pool across all branches:
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setForm(f => ({ ...f, allocation_scope: "per_branch" }))}
                          className={cn(
                            "flex flex-col items-start gap-1 p-3 rounded-xl border text-left transition-all cursor-pointer",
                            form.allocation_scope === "per_branch"
                              ? "border-brand bg-brand/10 text-brand shadow-xs ring-1 ring-brand"
                              : "border-border/70 bg-background/50 hover:bg-muted text-muted-foreground"
                          )}
                        >
                          <div className="flex items-center gap-1.5 font-bold text-xs">
                            <Building2 className="h-3.5 w-3.5" />
                            Per Branch Allocation
                          </div>
                          <div className="text-[10px] text-muted-foreground leading-snug">
                            Each branch gets the selected counter, kiosk, display & KOT quotas individually.
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setForm(f => ({ ...f, allocation_scope: "total_pool" }))}
                          className={cn(
                            "flex flex-col items-start gap-1 p-3 rounded-xl border text-left transition-all cursor-pointer",
                            form.allocation_scope === "total_pool"
                              ? "border-brand bg-brand/10 text-brand shadow-xs ring-1 ring-brand"
                              : "border-border/70 bg-background/50 hover:bg-muted text-muted-foreground"
                          )}
                        >
                          <div className="flex items-center gap-1.5 font-bold text-xs">
                            <Layers className="h-3.5 w-3.5" />
                            Total Shared Pool (All Branches)
                          </div>
                          <div className="text-[10px] text-muted-foreground leading-snug">
                            All company branches share one collective pool of the selected quotas.
                          </div>
                        </button>
                      </div>
                      <div className="text-[10.5px] font-medium text-brand/90 bg-brand/5 px-2.5 py-1.5 rounded-lg border border-brand/10">
                        {form.allocation_scope === "per_branch"
                          ? `✓ Per Branch Mode: Each branch gets up to ${form.max_users} desks, ${form.max_services} services, ${form.max_kiosks} kiosks, and ${form.max_displays} displays.`
                          : `✓ Shared Pool Mode: Across all ${form.max_branches} branch${form.max_branches > 1 ? "es" : ""}, the company can use a total maximum of ${form.max_users} desks, ${form.max_services} services, ${form.max_kiosks} kiosks, and ${form.max_displays} displays combined.`
                        }
                      </div>
                    </div>

                    {/* Item A: Operator Desks */}
                    <div className={cn(
                      "p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-4",
                      form.has_operator_desks ? "border-brand/40 bg-brand/5" : "border-border/60 bg-muted/10 opacity-70"
                    )}>
                      <label className="flex items-center gap-3 cursor-pointer select-none flex-1">
                        <input
                          type="checkbox"
                          checked={form.has_operator_desks}
                          onChange={(e) => setForm((f) => ({ ...f, has_operator_desks: e.target.checked }))}
                          className="h-4 w-4 rounded text-brand focus:ring-brand cursor-pointer"
                        />
                        <div>
                          <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <Monitor className="h-3.5 w-3.5 text-brand" /> Operator Counter Desks
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Number of concurrent teller / doctor / agent operating desks
                          </div>
                        </div>
                      </label>

                      {form.has_operator_desks && (
                        <div className="flex items-center gap-1.5 shrink-0 bg-background border border-border rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_users: Math.max(1, f.max_users - 1) }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-9 text-center font-bold text-xs font-mono">
                            {form.max_users}
                          </span>
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_users: f.max_users + 1 }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>

                    
                      

                    {/* Item B: Service Categories */}
                    <div className={cn(
                      "p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-4",
                      form.has_services ? "border-indigo-500/40 bg-indigo-500/5" : "border-border/60 bg-muted/10 opacity-70"
                    )}>
                      <label className="flex items-center gap-3 cursor-pointer select-none flex-1">
                        <input
                          type="checkbox"
                          checked={form.has_services}
                          onChange={(e) => setForm((f) => ({ ...f, has_services: e.target.checked }))}
                          className="h-4 w-4 rounded text-indigo-600 focus:ring-indigo-600 cursor-pointer"
                        />
                        <div>
                          <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <Layers className="h-3.5 w-3.5 text-indigo-500" /> Service Categories / Counter Types
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Distinct service queues (e.g. OPD, Billing, Cash, Consultation)
                          </div>
                        </div>
                      </label>

                      {form.has_services && (
                        <div className="flex items-center gap-1.5 shrink-0 bg-background border border-border rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_services: Math.max(1, f.max_services - 1) }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-9 text-center font-bold text-xs font-mono">
                            {form.max_services}
                          </span>
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_services: f.max_services + 1 }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>

                    
                      

                    {/* Item C: Touch Kiosks */}
                    <div className={cn(
                      "p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-4",
                      form.has_kiosk ? "border-emerald-500/40 bg-emerald-500/5" : "border-border/60 bg-muted/10 opacity-70"
                    )}>
                      <label className="flex items-center gap-3 cursor-pointer select-none flex-1">
                        <input
                          type="checkbox"
                          checked={form.has_kiosk}
                          onChange={(e) => setForm((f) => ({ ...f, has_kiosk: e.target.checked }))}
                          className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                        />
                        <div>
                          <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <Smartphone className="h-3.5 w-3.5 text-emerald-500" /> Self-Service Touch Kiosks
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Standalone customer check-in terminals with thermal ticket printing
                          </div>
                        </div>
                      </label>

                      {form.has_kiosk && (
                        <div className="flex items-center gap-1.5 shrink-0 bg-background border border-border rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_kiosks: Math.max(1, f.max_kiosks - 1) }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-9 text-center font-bold text-xs font-mono">
                            {form.max_kiosks}
                          </span>
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_kiosks: f.max_kiosks + 1 }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>

                    
                      

                    {/* Item D: Live Displays */}
                    <div className={cn(
                      "p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-4",
                      form.has_live_display ? "border-sky-500/40 bg-sky-500/5" : "border-border/60 bg-muted/10 opacity-70"
                    )}>
                      <label className="flex items-center gap-3 cursor-pointer select-none flex-1">
                        <input
                          type="checkbox"
                          checked={form.has_live_display}
                          onChange={(e) => setForm((f) => ({ ...f, has_live_display: e.target.checked }))}
                          className="h-4 w-4 rounded text-sky-600 focus:ring-sky-600 cursor-pointer"
                        />
                        <div>
                          <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <Tv className="h-3.5 w-3.5 text-sky-500" /> Live "Now Serving" TV Displays
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Wall-mounted smart monitors with audio chime and token visual callouts
                          </div>
                        </div>
                      </label>

                      {form.has_live_display && (
                        <div className="flex items-center gap-1.5 shrink-0 bg-background border border-border rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_displays: Math.max(1, f.max_displays - 1) }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-9 text-center font-bold text-xs font-mono">
                            {form.max_displays}
                          </span>
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_displays: f.max_displays + 1 }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>

                    
                      

                    {/* Item E: KOT Terminals */}
                    <div className={cn(
                      "p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-4",
                      form.has_kot ? "border-amber-500/40 bg-amber-500/5" : "border-border/60 bg-muted/10 opacity-70"
                    )}>
                      <label className="flex items-center gap-3 cursor-pointer select-none flex-1">
                        <input
                          type="checkbox"
                          checked={form.has_kot}
                          onChange={(e) => setForm((f) => ({ ...f, has_kot: e.target.checked }))}
                          className="h-4 w-4 rounded text-amber-600 focus:ring-amber-600 cursor-pointer"
                        />
                        <div>
                          <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <Utensils className="h-3.5 w-3.5 text-amber-500" /> Kitchen / Order Ticket (KOT) Stations
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Back-of-house order preparation and dispatch screens
                          </div>
                        </div>
                      </label>

                      {form.has_kot && (
                        <div className="flex items-center gap-1.5 shrink-0 bg-background border border-border rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_kot_terminals: Math.max(1, f.max_kot_terminals - 1) }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-9 text-center font-bold text-xs font-mono">
                            {form.max_kot_terminals}
                          </span>
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, max_kot_terminals: f.max_kot_terminals + 1 }))}
                            className="h-7 w-7 rounded-lg hover:bg-muted text-foreground flex items-center justify-center font-bold text-sm cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>

                    
                      
                  </div>
                </div>

                {/* 3. Included Digital Modules & Features */}
                <div className="space-y-3 pt-2 border-t border-border/60">
                  <div className="text-xs font-bold uppercase tracking-wider text-brand flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" /> 3. Digital Modules Included
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/40 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.online_appointments}
                        onChange={(e) => setForm((f) => ({ ...f, online_appointments: e.target.checked }))}
                        className="h-4 w-4 rounded text-brand focus:ring-brand"
                      />
                      <span className="text-xs font-medium">Online Appointment Booking</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/40 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.qr_code_queue}
                        onChange={(e) => setForm((f) => ({ ...f, qr_code_queue: e.target.checked }))}
                        className="h-4 w-4 rounded text-brand focus:ring-brand"
                      />
                      <span className="text-xs font-medium">Mobile QR Code Queue</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/40 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.sms_notifications}
                        onChange={(e) => setForm((f) => ({ ...f, sms_notifications: e.target.checked }))}
                        className="h-4 w-4 rounded text-brand focus:ring-brand"
                      />
                      <span className="text-xs font-medium">SMS Notifications</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/40 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.whatsapp_notifications}
                        onChange={(e) => setForm((f) => ({ ...f, whatsapp_notifications: e.target.checked }))}
                        className="h-4 w-4 rounded text-brand focus:ring-brand"
                      />
                      <span className="text-xs font-medium">WhatsApp Notifications</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/40 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.advanced_analytics}
                        onChange={(e) => setForm((f) => ({ ...f, advanced_analytics: e.target.checked }))}
                        className="h-4 w-4 rounded text-brand focus:ring-brand"
                      />
                      <span className="text-xs font-medium">Advanced Analytics & SLA</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/40 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.custom_branding}
                        onChange={(e) => setForm((f) => ({ ...f, custom_branding: e.target.checked }))}
                        className="h-4 w-4 rounded text-brand focus:ring-brand"
                      />
                      <span className="text-xs font-medium">Custom Colors & Branding</span>
                    </label>
                  </div>
                </div>

                {/* 4. Pricing, Yearly Discount & Savings */}
                <div className="space-y-3.5 pt-2 border-t border-border/60">
                  <div className="text-xs font-bold uppercase tracking-wider text-brand flex items-center gap-1.5">
                    <CreditCard className="h-3.5 w-3.5" /> 4. Pricing & Annual Discount
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-4 rounded-2xl bg-muted/30 border border-border/70">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold flex items-center justify-between">
                        <span>Monthly Price (₹)</span>
                        <span className="text-[10px] text-muted-foreground">per branch</span>
                      </Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs">₹</span>
                        <Input
                          type="number"
                          min="0"
                          value={form.price_monthly}
                          onChange={(e) => handleMonthlyChange(Number(e.target.value))}
                          className="h-10 pl-7 text-xs font-mono font-bold rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold flex items-center justify-between">
                        <span>Annual Discount (%)</span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">Auto-syncs</span>
                      </Label>
                      <div className="relative">
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={form.discount_percentage}
                          onChange={(e) => handleDiscountChange(Number(e.target.value))}
                          className="h-10 pr-7 text-xs font-mono font-bold rounded-xl"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs">%</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold flex items-center justify-between">
                        <span>Yearly Price (₹)</span>
                        <span className="text-[10px] text-muted-foreground">per branch / yr</span>
                      </Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs">₹</span>
                        <Input
                          type="number"
                          min="0"
                          value={form.price_yearly}
                          onChange={(e) => handleYearlyChange(Number(e.target.value))}
                          className="h-10 pl-7 text-xs font-mono font-bold rounded-xl"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 px-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Customer saves <strong>₹{(form.price_monthly * 12 - form.price_yearly).toLocaleString("en-IN")} / yr</strong> on annual billing with this configuration.
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-border/50 bg-muted/20 shrink-0">
                <span className="text-xs text-muted-foreground">
                  Saved packages instantly reflect across website & onboarding
                </span>
                <div className="flex items-center gap-2.5">
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => setIsModalOpen(false)}
                    className="h-9 px-4 text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    variant="brand" 
                    size="sm"
                    disabled={isSaving || !form.name.trim()}
                    className="h-9 px-5 text-xs font-bold rounded-xl shadow-md shadow-brand/20 gap-1.5 cursor-pointer"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving...
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5" /> {editingPackage ? "Save Changes" : "Create Package"}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
