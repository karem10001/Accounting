import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { useAuth } from "./_core/hooks/useAuth";
import { getLoginUrl } from "./const";
import { Loader2, Lock, Building2, BarChart3, FileText } from "lucide-react";

// Pages
import Dashboard from "./pages/Dashboard";
import JournalEntries from "./pages/JournalEntries";
import Employees from "./pages/Employees";
import Advances from "./pages/Advances";
import Custody from "./pages/Custody";
import Payroll from "./pages/Payroll";
import TrialBalance from "./pages/TrialBalance";
import IncomeStatement from "./pages/IncomeStatement";
import BalanceSheet from "./pages/BalanceSheet";
import CashFlow from "./pages/CashFlow";
import Accounts from "./pages/Accounts";
import Partners from "./pages/Partners";
import RentSettings from "./pages/RentSettings";
import ExpenseCategories from "./pages/ExpenseCategories";
import MonthlyClosing from "./pages/MonthlyClosing";
import AuditLog from "./pages/AuditLog";
import UsersManagement from "./pages/UsersManagement";
import OpeningBalances from "./pages/OpeningBalances";
import CashierInterface from "./pages/CashierInterface";
import CashierBalance from "./pages/CashierBalance";
import JoinPage from "./pages/JoinPage";
import Setup from "./pages/Setup";

function LoginPage() {
  const currentYear = new Date().getFullYear();

  return (
    <div
      className="min-h-screen flex"
      dir="rtl"
      style={{
        background: "linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 40%, #0f3d22 70%, #0a2015 100%)",
      }}
    >
      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="absolute border border-white rounded-full"
              style={{
                width: `${(i + 1) * 120}px`,
                height: `${(i + 1) * 120}px`,
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
              }}
            />
          ))}
        </div>

        {/* Top logo area */}
        <div className="relative z-10">
          <img
            src="/manus-storage/PHOTO-2026-04-27-16-00-082_954f420d.jpg"
            alt="IHC Logo"
            className="h-16 object-contain"
            style={{ filter: "brightness(0) invert(1)" }}
          />
        </div>

        {/* Center content */}
        <div className="relative z-10 space-y-8">
          <div>
            <h2 className="text-4xl font-bold text-white leading-tight mb-4">
              النظام المحاسبي
              <br />
              <span className="text-green-300">المتكامل</span>
            </h2>
            <p className="text-green-200/80 text-lg leading-relaxed">
              منصة إدارة مالية متكاملة مصممة خصيصاً
              <br />
              لشركة إنتيليكشوال هارموني القابضة
            </p>
          </div>

          {/* Feature highlights */}
          <div className="space-y-4">
            {[
              { icon: <FileText className="w-5 h-5" />, text: "قيود يومية وميزان مراجعة مفصل" },
              { icon: <BarChart3 className="w-5 h-5" />, text: "قوائم مالية شهرية وسنوية" },
              { icon: <Building2 className="w-5 h-5" />, text: "إدارة الموظفين والرواتب والسلفيات" },
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-3 text-green-100/90">
                <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 text-green-300">
                  {f.icon}
                </div>
                <span className="text-sm">{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom info */}
        <div className="relative z-10">
          <p className="text-green-200/50 text-xs">
            © {currentYear} شركة إنتيليكشوال هارموني القابضة — جميع الحقوق محفوظة
          </p>
        </div>
      </div>

      {/* Right login panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div
          className="w-full max-w-md"
          style={{
            background: "rgba(255,255,255,0.97)",
            borderRadius: "20px",
            boxShadow: "0 25px 60px rgba(0,0,0,0.4)",
            padding: "48px 40px",
          }}
        >
          {/* Mobile logo */}
          <div className="lg:hidden mb-8 flex justify-center">
            <img
              src="/manus-storage/PHOTO-2026-04-27-16-00-082_954f420d.jpg"
              alt="IHC Logo"
              className="h-14 object-contain"
            />
          </div>

          {/* Header */}
          <div className="mb-8">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
              style={{ background: "linear-gradient(135deg, #1a4a2e, #2d7a4f)" }}
            >
              <Lock className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">تسجيل الدخول</h1>
            <p className="text-gray-500 text-sm">
              النظام المحاسبي — شركة إنتيليكشوال هارموني القابضة
            </p>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-100 mb-8" />

          {/* Info box */}
          <div
            className="rounded-xl p-4 mb-6 text-sm"
            style={{ background: "#f0faf4", border: "1px solid #c3e6cb" }}
          >
            <p className="text-green-800 font-medium mb-1">دخول آمن ومشفر</p>
            <p className="text-green-700/80 text-xs leading-relaxed">
              يرجى تسجيل الدخول باستخدام بيانات الاعتماد المخصصة لك من قِبل مدير النظام.
              جميع الصلاحيات محددة حسب دورك الوظيفي.
            </p>
          </div>

          {/* Login button */}
          <a
            href={getLoginUrl()}
            className="flex items-center justify-center gap-3 w-full py-3.5 px-6 rounded-xl font-semibold text-base text-white transition-all duration-200 hover:opacity-90 active:scale-[0.98]"
            style={{
              background: "linear-gradient(135deg, #1a4a2e 0%, #2d7a4f 100%)",
              boxShadow: "0 4px 15px rgba(26, 74, 46, 0.35)",
            }}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M14 12H3" />
            </svg>
            تسجيل الدخول إلى النظام
          </a>

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-gray-100 text-center">
            <p className="text-xs text-gray-400">
              للمساعدة التقنية، تواصل مع مدير النظام
            </p>
            <p className="text-xs text-gray-300 mt-2">
              الرقم الوطني الموحد: 7052224040
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div
      className="min-h-screen flex items-center justify-center"
      dir="rtl"
      style={{ background: "linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 100%)" }}
    >
      <div className="text-center">
        <img
          src="/manus-storage/PHOTO-2026-04-27-16-00-082_954f420d.jpg"
          alt="IHC"
          className="h-12 object-contain mx-auto mb-6"
          style={{ filter: "brightness(0) invert(1)" }}
        />
        <Loader2 className="w-8 h-8 animate-spin text-green-300 mx-auto mb-3" />
        <p className="text-green-200/70 text-sm">جاري التحقق من الهوية...</p>
      </div>
    </div>
  );
}

function AppRouter() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!isAuthenticated) return <LoginPage />;

  // Cashier gets simplified interface
  if ((user as any)?.accountingRole === "cashier") {
    return (
      <Switch>
        <Route path="/" component={CashierInterface} />
        <Route path="/cashier" component={CashierInterface} />
        <Route path="/cashier/balance" component={CashierBalance} />
        <Route path="/join" component={JoinPage} />
        <Route component={CashierInterface} />
      </Switch>
    );
  }

  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/journal-entries" component={JournalEntries} />
      <Route path="/employees" component={Employees} />
      <Route path="/advances" component={Advances} />
      <Route path="/custody" component={Custody} />
      <Route path="/payroll" component={Payroll} />
      <Route path="/trial-balance" component={TrialBalance} />
      <Route path="/income-statement" component={IncomeStatement} />
      <Route path="/balance-sheet" component={BalanceSheet} />
      <Route path="/cash-flow" component={CashFlow} />
      <Route path="/accounts" component={Accounts} />
      <Route path="/partners" component={Partners} />
      <Route path="/rent-settings" component={RentSettings} />
      <Route path="/expense-categories" component={ExpenseCategories} />
      <Route path="/monthly-closing" component={MonthlyClosing} />
      <Route path="/audit-log" component={AuditLog} />
      <Route path="/users" component={UsersManagement} />
      <Route path="/opening-balances" component={OpeningBalances} />
      <Route path="/setup" component={Setup} />
      <Route path="/cashier" component={CashierInterface} />
      <Route path="/cashier/balance" component={CashierBalance} />
      <Route path="/join" component={JoinPage} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <AppRouter />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
