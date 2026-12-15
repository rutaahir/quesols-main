import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import {
  Bell,
  Building2,
  CreditCard,
  FileText,
  LayoutDashboard,
  Users,
  Settings,
  Calendar,
  BarChart3,
  Sliders,
  Sparkles,
  Clock,
} from "lucide-react";
import { ConsoleShell, type NavItem } from "@/components/console/shell";
import { CompanyAdminView } from "@/components/console/company-admin";
import { useQuesole } from "@/lib/quesole/store";

export const Route = createFileRoute("/$companySlug/admin")({
  component: CompanyAdminDashboard,
});

const NAV: NavItem[] = [
  { id: "overview", label: "Company Overview", icon: LayoutDashboard },
  { id: "branches", label: "Branches", icon: Building2 },
  { id: "online_booking_fields", label: "Online Booking Form", icon: FileText },
  { id: "staff", label: "Team Management", icon: Users },
  { id: "attendance", label: "Attendance Logs", icon: Clock },
  { id: "appointments", label: "Appointments", icon: Calendar },
  { id: "alerts", label: "Alert Rules", icon: Bell },
  { id: "branding", label: "Branding", icon: Sparkles },
  { id: "billing", label: "My Plan", icon: CreditCard },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
];

function CompanyAdminDashboard() {
  const { companySlug } = Route.useParams();
  const { session, state } = useQuesole();
  const navigate = useNavigate();

  const company = state.companies.find((c) => String(c.id) === String(session?.companyId));
  const companyPkg = state.packages.find(
    (p) => String(p.id) === String(company?.packageId) ||
           p.name.toLowerCase() === String(company?.packageName || company?.plan || "").toLowerCase()
  ) || company?.packageDetails;
  const flags = companyPkg?.feature_flags || {};

  const filteredNav = useMemo(() => {
    return NAV.filter((item) => {
      if (item.id === "online_booking_fields" || item.id === "appointments") {
        return flags["online_appointments"] !== false;
      }
      if (item.id === "branding") {
        return Boolean(flags["custom_branding"]);
      }
      if (item.id === "reports") {
        return Boolean(flags["advanced_analytics"]);
      }
      if (item.id === "alerts") {
        return Boolean(flags["sms_notifications"] || flags["whatsapp_notifications"]);
      }
      return true;
    });
  }, [flags]);

  const [active, setActive] = useState(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlView = params.get("view");
      if (urlView) return urlView;
      const saved = sessionStorage.getItem(`admin_active_view_${companySlug}`) || localStorage.getItem(`admin_active_view_${companySlug}`);
      if (saved) return saved;
    }
    return NAV[0]!.id;
  });

  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlBranchId = params.get("branchId");
      if (urlBranchId) return urlBranchId;
      return sessionStorage.getItem(`admin_selected_branch_${companySlug}`) || localStorage.getItem(`admin_selected_branch_${companySlug}`) || null;
    }
    return null;
  });

  useEffect(() => {
    if (typeof window !== "undefined" && companySlug) {
      sessionStorage.setItem(`admin_active_view_${companySlug}`, active);
      localStorage.setItem(`admin_active_view_${companySlug}`, active);
      if (selectedBranchId) {
        sessionStorage.setItem(`admin_selected_branch_${companySlug}`, selectedBranchId);
        localStorage.setItem(`admin_selected_branch_${companySlug}`, selectedBranchId);
      }
      const params = new URLSearchParams(window.location.search);
      params.set("view", active);
      if (selectedBranchId) params.set("branchId", selectedBranchId);
      const newSearch = params.toString();
      const cleanUrl = window.location.pathname + (newSearch ? `?${newSearch}` : "");
      window.history.replaceState(null, "", cleanUrl);
    }
  }, [active, selectedBranchId, companySlug]);

  useEffect(() => {
    if (!session) {
      void navigate({ to: "/$companySlug/login", params: { companySlug } });
    } else if (session.role === "company_admin" && (!session.hasPurchasedPlan || session.onboardingStatus === "pending_invoice_approval")) {
      if (session.onboardingStatus === "pending_invoice_approval") {
        void navigate({ to: "/login" });
      } else {
        void navigate({ to: "/signup", search: { step: 1 } });
      }
    } else if (session.role === "super_admin") {
      void navigate({ to: "/app" });
    } else if (session.role !== "company_admin") {
      // Branch admins/operators shouldn't access company admin console
      const branch = session.branchId;
    }
  }, [session, navigate, companySlug]);

  if (!session || session.role !== "company_admin" || !session.hasPurchasedPlan || session.onboardingStatus === "pending_invoice_approval") {
    return null;
  }

  const validSubViews = ["branch_desks"];
  const defaultNavId = filteredNav[0]?.id || "overview";
  const isNav = filteredNav.some((n) => n.id === active);
  const current = isNav || validSubViews.includes(active) ? active : defaultNavId;
  const activeNav = isNav ? active : (active === "branch_desks" ? "branches" : defaultNavId);

  return (
    <ConsoleShell nav={filteredNav} active={activeNav} onNavigate={setActive}>
      <CompanyAdminView
        view={current}
        companyId={session.companyId}
        branchId={selectedBranchId || undefined}
        onManageDesks={(bId) => {
          setSelectedBranchId(bId);
          setActive("branch_desks");
        }}
        setView={setActive}
        companySlug={companySlug}
      />
    </ConsoleShell>
  );
}
