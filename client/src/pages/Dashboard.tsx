import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { BarChart3, BookOpen, TrendingUp, Users, AlertTriangle, CheckCircle2, Clock, ArrowLeft } from "lucide-react";
import { useState } from "react";

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

export default function Dashboard() {
  const now = new Date();
  const [fiscalYear] = useState(now.getFullYear());
  const [fiscalMonth] = useState(now.getMonth() + 1);

  const { data: income } = trpc.journalEntries.getIncomeStatement.useQuery({ fiscalYear, fiscalMonth });
  const { data: entries } = trpc.journalEntries.list.useQuery({ fiscalYear, fiscalMonth, limit: 5 });
  const { data: dueAdvances } = trpc.advances.listWithEmployees.useQuery();
  const { data: employees } = trpc.employees.list.useQuery();

  const openAdvances = dueAdvances?.filter(a => a.advance.status === "open" || a.advance.status === "partial") ?? [];
  const dueNow = openAdvances.filter(a => {
    const due = new Date(a.advance.dueDate);
    const today = new Date();
    return due <= new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  });

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">لوحة التحكم</h1>
            <p className="text-muted-foreground text-sm">{MONTHS_AR[fiscalMonth - 1]} {fiscalYear}</p>
          </div>
          <Link href="/journal-entries">
            <Button className="gap-2">
              <BookOpen className="w-4 h-4" />
              قيد جديد
            </Button>
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-r-4 border-r-green-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <TrendingUp className="w-8 h-8 text-green-500 opacity-80" />
                <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 text-xs">إيرادات</Badge>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {(income?.totalRevenue ?? 0).toLocaleString("ar-SA", { minimumFractionDigits: 2 })}
              </p>
              <p className="text-sm text-muted-foreground">إجمالي الإيرادات (ريال)</p>
            </CardContent>
          </Card>

          <Card className="border-r-4 border-r-red-400">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <BarChart3 className="w-8 h-8 text-red-400 opacity-80" />
                <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50 text-xs">مصروفات</Badge>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {(income?.totalExpenses ?? 0).toLocaleString("ar-SA", { minimumFractionDigits: 2 })}
              </p>
              <p className="text-sm text-muted-foreground">إجمالي المصروفات (ريال)</p>
            </CardContent>
          </Card>

          <Card className={`border-r-4 ${(income?.netIncome ?? 0) >= 0 ? "border-r-primary" : "border-r-orange-400"}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <CheckCircle2 className={`w-8 h-8 opacity-80 ${(income?.netIncome ?? 0) >= 0 ? "text-primary" : "text-orange-400"}`} />
                <Badge variant="outline" className={`text-xs ${(income?.netIncome ?? 0) >= 0 ? "text-primary border-primary/30 bg-primary/10" : "text-orange-600 border-orange-200 bg-orange-50"}`}>
                  {(income?.netIncome ?? 0) >= 0 ? "ربح" : "خسارة"}
                </Badge>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {Math.abs(income?.netIncome ?? 0).toLocaleString("ar-SA", { minimumFractionDigits: 2 })}
              </p>
              <p className="text-sm text-muted-foreground">صافي الدخل (ريال)</p>
            </CardContent>
          </Card>

          <Card className="border-r-4 border-r-blue-400">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <Users className="w-8 h-8 text-blue-400 opacity-80" />
                <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 text-xs">موظفون</Badge>
              </div>
              <p className="text-2xl font-bold text-foreground">{employees?.length ?? 0}</p>
              <p className="text-sm text-muted-foreground">إجمالي الموظفين</p>
            </CardContent>
          </Card>
        </div>

        {/* Alerts & Recent */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Due Advances Alert */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-orange-500" />
                السلفيات المستحقة قريباً
                {dueNow.length > 0 && <Badge variant="destructive" className="text-xs">{dueNow.length}</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {dueNow.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">
                  <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-400" />
                  <p className="text-sm">لا توجد سلفيات مستحقة خلال 7 أيام</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {dueNow.slice(0, 4).map(({ advance, employee }) => (
                    <div key={advance.id} className="flex items-center justify-between p-2 bg-orange-50 rounded-lg border border-orange-100">
                      <div>
                        <p className="text-sm font-medium text-foreground">{employee.nameAr}</p>
                        <p className="text-xs text-muted-foreground">استحقاق: {new Date(advance.dueDate).toLocaleDateString("ar-SA")}</p>
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold text-orange-600">{parseFloat(String(advance.remainingAmount)).toLocaleString("ar-SA")} ر.س</p>
                        <Badge className="text-xs bg-orange-100 text-orange-700 hover:bg-orange-100">{advance.status === "open" ? "مفتوحة" : "جزئية"}</Badge>
                      </div>
                    </div>
                  ))}
                  <Link href="/advances">
                    <Button variant="outline" size="sm" className="w-full mt-2 text-xs">
                      عرض جميع السلفيات
                      <ArrowLeft className="w-3 h-3 mr-1" />
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Journal Entries */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" />
                آخر القيود اليومية
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!entries?.entries || entries.entries.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">
                  <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">لا توجد قيود لهذا الشهر</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {entries.entries.slice(0, 4).map(entry => (
                    <div key={entry.id} className="flex items-center justify-between p-2 bg-muted/30 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-foreground">{entry.entryNumber}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-40">{entry.descriptionAr}</p>
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold text-primary">{parseFloat(String(entry.totalDebit)).toLocaleString("ar-SA")} ر.س</p>
                        <p className="text-xs text-muted-foreground">{new Date(entry.entryDate).toLocaleDateString("ar-SA")}</p>
                      </div>
                    </div>
                  ))}
                  <Link href="/journal-entries">
                    <Button variant="outline" size="sm" className="w-full mt-2 text-xs">
                      عرض جميع القيود
                      <ArrowLeft className="w-3 h-3 mr-1" />
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "ميزان المراجعة", href: "/trial-balance", icon: "📊", color: "bg-blue-50 border-blue-200 text-blue-700" },
            { label: "قائمة الدخل", href: "/income-statement", icon: "📈", color: "bg-green-50 border-green-200 text-green-700" },
            { label: "الميزانية العمومية", href: "/balance-sheet", icon: "⚖️", color: "bg-purple-50 border-purple-200 text-purple-700" },
            { label: "قائمة التدفقات", href: "/cash-flow", icon: "💰", color: "bg-orange-50 border-orange-200 text-orange-700" },
          ].map(item => (
            <Link key={item.href} href={item.href}>
              <div className={`p-4 rounded-xl border cursor-pointer hover:shadow-md transition-shadow ${item.color}`}>
                <div className="text-2xl mb-2">{item.icon}</div>
                <p className="text-sm font-semibold">{item.label}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </AccountingLayout>
  );
}
