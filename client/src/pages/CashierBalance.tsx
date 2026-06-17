import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, TrendingUp, TrendingDown, Wallet, Calendar, LogOut } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Link } from "wouter";

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

function fmt(n: number) {
  return n.toLocaleString("ar-SA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function CashierBalance() {
  const { user, isAuthenticated, logout } = useAuth();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const { data, isLoading } = trpc.cashier.summary.useQuery(
    { fiscalYear: year, fiscalMonth: month },
    { enabled: isAuthenticated }
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl" style={{ background: "linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 100%)" }}>
        <div className="text-center p-10 rounded-2xl" style={{ background: "rgba(255,255,255,0.97)", maxWidth: 380, width: "100%", boxShadow: "0 25px 60px rgba(0,0,0,0.4)" }}>
          <img src="/manus-storage/PHOTO-2026-04-27-16-00-082_954f420d.jpg" alt="IHC" className="h-12 object-contain mx-auto mb-6" />
          <h2 className="text-xl font-bold text-gray-900 mb-1">نظام أمين الصندوق</h2>
          <p className="text-gray-500 text-sm mb-6">شركة إنتيليكشوال هارموني القابضة</p>
          <Button className="w-full h-11" style={{ background: "linear-gradient(135deg, #1a4a2e, #2d7a4f)" }} onClick={() => window.location.href = getLoginUrl()}>تسجيل الدخول</Button>
        </div>
      </div>
    );
  }

  const totalReceived = (data as any)?.totalReceived ?? 0;
  const totalSpent = (data as any)?.totalSpent ?? 0;
  const netBalance = (data as any)?.netBalance ?? 0;
  const entries = (data as any)?.entries ?? [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-background" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4" style={{ background: "linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 100%)", boxShadow: "0 2px 12px rgba(0,0,0,0.2)" }}>
        <div className="flex items-center gap-3">
          <img src="/manus-storage/PHOTO-2026-04-27-16-00-082_954f420d.jpg" alt="IHC" className="h-8 object-contain" style={{ filter: "brightness(0) invert(1)" }} />
          <div>
            <h1 className="text-white font-bold text-sm">ملخص الرصيد</h1>
            <p className="text-white/50 text-xs">إنتيليكشوال هارموني القابضة</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/cashier">
            <Button variant="ghost" size="sm" className="text-white/80 hover:text-white gap-1 text-xs">
              <ArrowRight className="w-3.5 h-3.5" />العودة
            </Button>
          </Link>
          <Button variant="ghost" size="sm" onClick={logout} className="text-white/80 hover:text-white gap-1 text-xs">
            <LogOut className="w-3.5 h-3.5" />خروج
          </Button>
        </div>
      </div>

      <div className="max-w-lg mx-auto p-4 space-y-4 mt-4">
        {/* Filter */}
        <Card className="shadow-sm">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">الفترة:</span>
              <Select value={String(month)} onValueChange={v => setMonth(Number(v))}>
                <SelectTrigger className="h-8 text-sm flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS_AR.map((m, i) => (
                    <SelectItem key={i + 1} value={String(i + 1)}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={String(year)} onValueChange={v => setYear(Number(v))}>
                <SelectTrigger className="h-8 text-sm w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2024, 2025, 2026, 2027].map(y => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        {isLoading ? (
          <div className="text-center py-10 text-muted-foreground text-sm">جاري التحميل...</div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              {/* Total Received */}
              <Card className="shadow-sm border-green-200 bg-green-50/50">
                <CardContent className="pt-4 pb-3 text-center">
                  <TrendingUp className="w-6 h-6 text-green-600 mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground mb-1">إجمالي المستلم</p>
                  <p className="text-base font-bold text-green-700">{fmt(totalReceived)}</p>
                  <p className="text-xs text-muted-foreground">ر.س</p>
                </CardContent>
              </Card>

              {/* Total Spent */}
              <Card className="shadow-sm border-red-200 bg-red-50/50">
                <CardContent className="pt-4 pb-3 text-center">
                  <TrendingDown className="w-6 h-6 text-red-500 mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground mb-1">إجمالي المصروف</p>
                  <p className="text-base font-bold text-red-600">{fmt(totalSpent)}</p>
                  <p className="text-xs text-muted-foreground">ر.س</p>
                </CardContent>
              </Card>

              {/* Net Balance */}
              <Card className={`shadow-sm ${netBalance >= 0 ? "border-blue-200 bg-blue-50/50" : "border-orange-200 bg-orange-50/50"}`}>
                <CardContent className="pt-4 pb-3 text-center">
                  <Wallet className={`w-6 h-6 mx-auto mb-1 ${netBalance >= 0 ? "text-blue-600" : "text-orange-500"}`} />
                  <p className="text-xs text-muted-foreground mb-1">صافي الرصيد</p>
                  <p className={`text-base font-bold ${netBalance >= 0 ? "text-blue-700" : "text-orange-600"}`}>{fmt(Math.abs(netBalance))}</p>
                  <p className="text-xs text-muted-foreground">ر.س</p>
                </CardContent>
              </Card>
            </div>

            {/* Period Label */}
            <div className="text-center">
              <Badge variant="outline" className="text-xs px-3 py-1">
                {MONTHS_AR[month - 1]} {year}
              </Badge>
            </div>

            {/* Entries List */}
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">المعاملات ({entries.length})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {entries.length === 0 ? (
                  <p className="text-center text-muted-foreground text-sm py-8">لا توجد معاملات في هذه الفترة</p>
                ) : (
                  <div className="divide-y max-h-80 overflow-y-auto">
                    {entries.map((entry: any) => (
                      <div key={entry.id} className="flex items-center justify-between px-4 py-3 hover:bg-muted/20 transition-colors">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{entry.descriptionAr || entry.descriptionEn || "—"}</p>
                          <p className="text-xs text-muted-foreground">{entry.entryDate ? new Date(entry.entryDate).toLocaleDateString("ar-SA") : "—"}</p>
                        </div>
                        <div className="text-left mr-3">
                          <p className="text-sm font-bold text-green-700">{fmt(parseFloat(String(entry.totalDebit ?? 0)))}</p>
                          <p className="text-xs text-muted-foreground">ر.س</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
