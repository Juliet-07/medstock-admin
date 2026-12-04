import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  Building2,
  Users,
  Layers,
  Receipt,
  LogOut,
  ChevronLeft,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import NotificationBell from "./NotificationBell";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/onboarding", label: "Onboarding Requests", icon: ClipboardList },
  { to: "/pharmacies", label: "Pharmacies", icon: Building2 },
  { to: "/users", label: "Users", icon: Users },
  { to: "/plans", label: "Plans", icon: Layers },
  { to: "/transactions", label: "Transactions", icon: Receipt },
];

function SidebarContent({
  collapsed,
  onCollapse,
}: {
  collapsed: boolean;
  onCollapse?: () => void;
}) {
  const location = useLocation();
  // Invoices waiting for the super admin to confirm. Shown as a count next to Transactions.
  const { data: txSummary } = useQuery({
    queryKey: ["transactions-summary"],
    queryFn: async () =>
      (await api.get<{ pendingCount: number }>("/admin/transactions/summary"))
        .data,
    refetchInterval: 60_000,
  });
  const pending = txSummary?.pendingCount ?? 0;

  return (
    <>
      {/* Logo */}
      <div className="flex h-14 items-center gap-2 border-b border-border px-4">
        {collapsed ? (
          <img
            src="/logo-icon.png"
            alt="MedStock AI"
            className="h-7 w-7 shrink-0"
          />
        ) : (
          <>
            <img
              src="/logo-light.png"
              alt="MedStock AI"
              className="h-6 w-auto shrink-0"
            />
            <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
              Admin
            </span>
          </>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-2 py-4">
        {navItems.map(({ to, label, icon: Icon }) => {
          const active = location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              onClick={onCollapse}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && label}
              {to === "/transactions" && pending > 0 && (
                <span
                  className="ml-auto rounded-full bg-warning px-1.5 text-[10px] font-semibold leading-4 text-warning-foreground"
                  aria-label={`${pending} awaiting payment`}
                >
                  {pending}
                </span>
              )}
            </NavLink>
          );
        })}
        <NotificationBell collapsed={collapsed} />
      </nav>

      {/* Footer */}
      <div className="border-t border-border p-2">
        {!collapsed && onCollapse === undefined && (
          <button onClick={() => {}} className="hidden" />
        )}
        <NavLink
          to="/"
          onClick={onCollapse}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && "Logout"}
        </NavLink>
      </div>
    </>
  );
}

export default function AdminSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <>
        {/* Mobile top bar */}
        <div className="fixed top-0 left-0 right-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-sidebar px-4">
          <button onClick={() => setMobileOpen(true)}>
            <Menu className="h-5 w-5 text-foreground" />
          </button>
          <img src="/logo-light.png" alt="MedStock AI" className="h-5 w-auto" />
          <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
            Admin
          </span>
        </div>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="left"
            className="w-64 p-0 bg-sidebar border-border"
          >
            <div className="flex h-full flex-col">
              <SidebarContent
                collapsed={false}
                onCollapse={() => setMobileOpen(false)}
              />
            </div>
          </SheetContent>
        </Sheet>
      </>
    );
  }

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-border bg-sidebar transition-all duration-300",
        collapsed ? "w-16" : "w-60",
      )}
    >
      <div className="flex h-full flex-col">
        <SidebarContent collapsed={collapsed} />
        {/* Collapse button - desktop only */}
        <div className="border-t border-border p-2">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
          >
            <ChevronLeft
              className={cn(
                "h-4 w-4 shrink-0 transition-transform",
                collapsed && "rotate-180",
              )}
            />
            {!collapsed && "Collapse"}
          </button>
        </div>
      </div>
    </aside>
  );
}
