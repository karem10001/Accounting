import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronRight,
  FileText,
  Home,
  LogOut,
  Menu,
  Settings,
  Shield,
  TrendingUp,
  Users,
  Wallet,
  Bell,
  Building2,
  Calculator,
  ClipboardList,
  DollarSign,
  PieChart,
} from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import NotificationPanel from "./NotificationPanel";

type NavItem = {
  label: string;
  labelEn: string;
  href?: string;
  icon: React.ReactNode;
  children?: NavItem[];
  roles?: string[];
};

const NAV_ITEMS: NavItem[] = [
  {
    label: "لوحة التحكم",
    labelEn: "Dashboard",
    href: "/",
    icon: <Home className="w-4 h-4" />,
  },
  {
    label: "القيود اليومية",
    labelEn: "Journal Entries",
    icon: <BookOpen className="w-4 h-4" />,
    children: [
      { label: "إدخال قيد جديد", labelEn: "New Entry", href: "/journal-entries", icon: <ChevronRight className="w-3 h-3" /> },
      { label: "إعدادات الإيجارات", labelEn: "Rent Settings", href: "/rent-settings", icon: <ChevronRight className="w-3 h-3" />, roles: ["financial_manager"] },
      { label: "الإغلاق الشهري", labelEn: "Monthly Closing", href: "/monthly-closing", icon: <ChevronRight className="w-3 h-3" />, roles: ["financial_manager"] },
    ],
  },
  {
    label: "شؤون الموظفين",
    labelEn: "HR & Payroll",
    icon: <Users className="w-4 h-4" />,
    children: [
      { label: "قائمة الموظفين", labelEn: "Employees", href: "/employees", icon: <ChevronRight className="w-3 h-3" /> },
      { label: "الرواتب والأجور", labelEn: "Payroll", href: "/payroll", icon: <ChevronRight className="w-3 h-3" /> },
      { label: "السلفيات", labelEn: "Advances", href: "/advances", icon: <ChevronRight className="w-3 h-3" /> },
      { label: "العهدة", labelEn: "Custody", href: "/custody", icon: <ChevronRight className="w-3 h-3" /> },
    ],
  },
  {
    label: "التقارير المالية",
    labelEn: "Financial Reports",
    icon: <BarChart3 className="w-4 h-4" />,
    children: [
      { label: "ميزان المراجعة", labelEn: "Trial Balance", href: "/trial-balance", icon: <ChevronRight className="w-3 h-3" /> },
      { label: "قائمة الدخل", labelEn: "Income Statement", href: "/income-statement", icon: <ChevronRight className="w-3 h-3" /> },
      { label: "الميزانية العمومية", labelEn: "Balance Sheet", href: "/balance-sheet", icon: <ChevronRight className="w-3 h-3" /> },
      { label: "قائمة التدفقات النقدية", labelEn: "Cash Flow", href: "/cash-flow", icon: <ChevronRight className="w-3 h-3" /> },
    ],
  },
  {
    label: "الإعدادات والإدارة",
    labelEn: "Settings",
    icon: <Settings className="w-4 h-4" />,
    children: [
      { label: "دليل الحسابات", labelEn: "Chart of Accounts", href: "/accounts", icon: <ChevronRight className="w-3 h-3" />, roles: ["financial_manager"] },
      { label: "الأرصدة الافتتاحية", labelEn: "Opening Balances", href: "/opening-balances", icon: <ChevronRight className="w-3 h-3" />, roles: ["financial_manager"] },
      { label: "حسابات الشركاء", labelEn: "Partners", href: "/partners", icon: <ChevronRight className="w-3 h-3" />, roles: ["financial_manager"] },
      { label: "فئات المصروفات", labelEn: "Expense Categories", href: "/expense-categories", icon: <ChevronRight className="w-3 h-3" /> },
      { label: "إدارة المستخدمين", labelEn: "Users", href: "/users", icon: <ChevronRight className="w-3 h-3" />, roles: ["financial_manager"] },
      { label: "سجل التدقيق", labelEn: "Audit Log", href: "/audit-log", icon: <ChevronRight className="w-3 h-3" />, roles: ["financial_manager"] },
      { label: "إعداد النظام", labelEn: "System Setup", href: "/setup", icon: <ChevronRight className="w-3 h-3" />, roles: ["financial_manager"] },
    ],
  },
];

const ROLE_LABELS: Record<string, { ar: string; color: string }> = {
  financial_manager: { ar: "مدير مالي", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  accountant: { ar: "محاسب", color: "bg-blue-100 text-blue-800 border-blue-200" },
  cashier: { ar: "أمين صندوق", color: "bg-amber-100 text-amber-800 border-amber-200" },
  operations_manager: { ar: "مدير عمليات", color: "bg-purple-100 text-purple-800 border-purple-200" },
};

function NavItemComponent({ item, userRole, collapsed }: { item: NavItem; userRole: string; collapsed: boolean }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(() => {
    if (item.children) {
      return item.children.some(c => c.href === location);
    }
    return false;
  });

  if (item.roles && !item.roles.includes(userRole)) return null;

  if (item.children) {
    const visibleChildren = item.children.filter(c => !c.roles || c.roles.includes(userRole));
    if (visibleChildren.length === 0) return null;

    const isAnyChildActive = visibleChildren.some(c => c.href === location);

    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 text-sm font-medium",
            isAnyChildActive
              ? "text-white bg-white/10"
              : "text-white/70 hover:bg-white/8 hover:text-white",
            collapsed && "justify-center px-2"
          )}
        >
          <span className="flex-shrink-0 opacity-80">{item.icon}</span>
          {!collapsed && (
            <>
              <span className="flex-1 text-right">{item.label}</span>
              <ChevronDown className={cn("w-3 h-3 transition-transform flex-shrink-0 opacity-60", open && "rotate-180")} />
            </>
          )}
        </button>
        {!collapsed && open && (
          <div className="mr-4 mt-0.5 space-y-0.5 border-r border-white/10 pr-2 pb-1">
            {visibleChildren.map(child => (
              <NavItemComponent key={child.href} item={child} userRole={userRole} collapsed={false} />
            ))}
          </div>
        )}
      </div>
    );
  }

  const isActive = location === item.href;

  const linkContent = (
    <Link
      href={item.href!}
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150",
        isActive
          ? "bg-white/15 text-white font-semibold shadow-sm"
          : "text-white/60 hover:bg-white/8 hover:text-white/90",
        collapsed && "justify-center px-2"
      )}
    >
      <span className="flex-shrink-0">{item.icon}</span>
      {!collapsed && <span className="flex-1 text-right">{item.label}</span>}
      {!collapsed && isActive && <div className="w-1.5 h-1.5 rounded-full bg-green-300 flex-shrink-0" />}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
        <TooltipContent side="left">{item.label}</TooltipContent>
      </Tooltip>
    );
  }

  return linkContent;
}

export default function AccountingLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notifOpen, setNotifOpen] = useState(false);
  const userRole = (user as any)?.accountingRole ?? "accountant";
  const roleInfo = ROLE_LABELS[userRole] ?? { ar: userRole, color: "bg-gray-100 text-gray-700 border-gray-200" };

  const { data: notifications } = trpc.notifications.list.useQuery(undefined, { refetchInterval: 30000 });
  const unreadCount = notifications?.filter(n => !n.isRead).length ?? 0;

  const initials = user?.name
    ? user.name.split(" ").map(w => w[0]).slice(0, 2).join("")
    : "U";

  return (
    <div className="flex h-screen overflow-hidden" dir="rtl" style={{ background: "#f4f6f8" }}>
      {/* Sidebar */}
      <aside
        className={cn(
          "flex flex-col flex-shrink-0 transition-all duration-300 relative",
          sidebarOpen ? "w-64" : "w-14"
        )}
        style={{
          background: "linear-gradient(180deg, #0d2b1a 0%, #1a4a2e 50%, #0f3d22 100%)",
          boxShadow: "2px 0 20px rgba(0,0,0,0.15)",
        }}
      >
        {/* Logo area */}
        <div
          className={cn(
            "flex items-center border-b transition-all duration-300",
            sidebarOpen ? "gap-3 px-4 py-4" : "justify-center px-2 py-4"
          )}
          style={{ borderColor: "rgba(255,255,255,0.1)" }}
        >
          {sidebarOpen ? (
            <div className="flex items-center gap-3 w-full">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden"
                style={{ background: "rgba(255,255,255,0.15)" }}
              >
                <img
                  src="/manus-storage/PHOTO-2026-04-27-16-00-082_954f420d.jpg"
                  alt="IHC"
                  className="w-full h-full object-contain p-1"
                  style={{ filter: "brightness(0) invert(1)" }}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-bold text-xs leading-tight">إنتيليكشوال هارموني</p>
                <p className="text-white/50 text-xs">النظام المحاسبي</p>
              </div>
            </div>
          ) : (
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center overflow-hidden"
              style={{ background: "rgba(255,255,255,0.15)" }}
            >
              <img
                src="/manus-storage/PHOTO-2026-04-27-16-00-082_954f420d.jpg"
                alt="IHC"
                className="w-full h-full object-contain p-1"
                style={{ filter: "brightness(0) invert(1)" }}
              />
            </div>
          )}
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 py-3">
          <nav className="px-2 space-y-0.5">
            {NAV_ITEMS.map(item => (
              <NavItemComponent key={item.label} item={item} userRole={userRole} collapsed={!sidebarOpen} />
            ))}
          </nav>
        </ScrollArea>

        {/* User info at bottom */}
        <div
          className={cn("p-3 border-t", !sidebarOpen && "flex justify-center")}
          style={{ borderColor: "rgba(255,255,255,0.1)" }}
        >
          {sidebarOpen ? (
            <div className="flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-white"
                style={{ background: "linear-gradient(135deg, #2d7a4f, #4caf7d)" }}
              >
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
                <p className="text-xs text-white/50">{roleInfo.ar}</p>
              </div>
              <button
                onClick={() => logout()}
                className="text-white/40 hover:text-white/80 transition-colors p-1 rounded"
                title="تسجيل الخروج"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => logout()}
                  className="text-white/40 hover:text-white/80 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="left">تسجيل الخروج</TooltipContent>
            </Tooltip>
          )}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header
          className="h-14 flex items-center justify-between px-5 flex-shrink-0"
          style={{
            background: "#ffffff",
            borderBottom: "1px solid #e8edf2",
            boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
          }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-gray-400 hover:text-gray-700 transition-colors p-1.5 rounded-lg hover:bg-gray-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            {/* Breadcrumb area */}
            <div className="hidden md:flex items-center gap-2 text-sm text-gray-500">
              <span className="font-medium text-gray-700">شركة إنتيليكشوال هارموني القابضة</span>
              <span className="text-gray-300">|</span>
              <span>النظام المحاسبي</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span
                    className="absolute -top-0.5 -right-0.5 w-4 h-4 text-white text-xs rounded-full flex items-center justify-center font-bold"
                    style={{ background: "#e53e3e", fontSize: "10px" }}
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && <NotificationPanel onClose={() => setNotifOpen(false)} />}
            </div>

            {/* Role badge */}
            <span
              className={cn("text-xs font-medium px-2.5 py-1 rounded-full border", roleInfo.color)}
            >
              {roleInfo.ar}
            </span>

            {/* User avatar */}
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white cursor-default"
              style={{ background: "linear-gradient(135deg, #1a4a2e, #2d7a4f)" }}
              title={user?.name ?? ""}
            >
              {initials}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
