import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { FileDown, Printer, TrendingUp, TrendingDown } from "lucide-react";
import { useState } from "react";
import * as XLSX from "xlsx";

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

export default function IncomeStatement() {
  const now = new Date();
  const [fiscalYear, setFiscalYear] = useState(now.getFullYear());
  const [fiscalMonth, setFiscalMonth] = useState(now.getMonth() + 1);

  const { data, isLoading } = trpc.journalEntries.getIncomeStatement.useQuery({ fiscalYear, fiscalMonth });

  const revenues = (data?.revenues as any[]) ?? [];
  const expenses = (data?.expenses as any[]) ?? [];
  const totalRevenue = data?.totalRevenue ?? 0;
  const totalExpenses = data?.totalExpenses ?? 0;
  const netIncome = data?.netIncome ?? 0;
  const profitMargin = totalRevenue > 0 ? (netIncome / totalRevenue) * 100 : 0;

  const exportExcel = () => {
    const rows: any[] = [
      { "البند": "الإيرادات", "المبلغ (ر.س)": "" },
      ...revenues.map((r: any) => ({ "البند": `  ${r.nameAr}`, "المبلغ (ر.س)": parseFloat(r.balance || 0) })),
      { "البند": "إجمالي الإيرادات", "المبلغ (ر.س)": totalRevenue },
      { "البند": "", "المبلغ (ر.س)": "" },
      { "البند": "المصروفات", "المبلغ (ر.س)": "" },
      ...expenses.map((r: any) => ({ "البند": `  ${r.nameAr}`, "المبلغ (ر.س)": Math.abs(parseFloat(r.balance || 0)) })),
      { "البند": "إجمالي المصروفات", "المبلغ (ر.س)": totalExpenses },
      { "البند": "", "المبلغ (ر.س)": "" },
      { "البند": netIncome >= 0 ? "صافي الربح" : "صافي الخسارة", "المبلغ (ر.س)": Math.abs(netIncome) },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "قائمة الدخل");
    XLSX.writeFile(wb, `income_statement_${fiscalYear}_${fiscalMonth}.xlsx`);
  };

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6 print:p-4 max-w-3xl mx-auto" dir="rtl">
        <div className="flex items-center justify-between no-print">
          <h1 className="text-2xl font-bold">قائمة الدخل</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportExcel} className="gap-1 text-xs"><FileDown className="w-3.5 h-3.5" />تصدير Excel</Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1 text-xs"><Printer className="w-3.5 h-3.5" />طباعة</Button>
          </div>
        </div>
        <div className="flex gap-3 no-print">
          <Select value={fiscalMonth.toString()} onValueChange={v => setFiscalMonth(parseInt(v))}>
            <SelectTrigger className="w-32 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{MONTHS_AR.map((m, i) => <SelectItem key={i+1} value={(i+1).toString()}>{m}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={fiscalYear.toString()} onValueChange={v => setFiscalYear(parseInt(v))}>
            <SelectTrigger className="w-24 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{[2024,2025,2026,2027].map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-3 gap-4 no-print">
          <Card className="border-green-200"><CardContent className="p-4"><div className="flex items-center gap-2 mb-1"><TrendingUp className="w-4 h-4 text-green-600" /><p className="text-xs text-muted-foreground">إجمالي الإيرادات</p></div><p className="text-xl font-bold text-green-600">{totalRevenue.toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</p></CardContent></Card>
          <Card className="border-red-200"><CardContent className="p-4"><div className="flex items-center gap-2 mb-1"><TrendingDown className="w-4 h-4 text-red-500" /><p className="text-xs text-muted-foreground">إجمالي المصروفات</p></div><p className="text-xl font-bold text-red-500">{totalExpenses.toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</p></CardContent></Card>
          <Card className={netIncome >= 0 ? "border-primary" : "border-destructive"}><CardContent className="p-4"><p className="text-xs text-muted-foreground mb-1">{netIncome >= 0 ? "صافي الربح" : "صافي الخسارة"}</p><p className={`text-xl font-bold ${netIncome >= 0 ? "text-primary" : "text-destructive"}`}>{Math.abs(netIncome).toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</p><p className="text-xs text-muted-foreground">{profitMargin.toFixed(1)}% هامش الربح</p></CardContent></Card>
        </div>

        {/* Statement */}
        <Card>
          <CardHeader className="pb-2">
            <div className="text-center">
              <CardTitle className="text-lg">قائمة الدخل</CardTitle>
              <p className="text-sm text-muted-foreground">عن الفترة المنتهية في {MONTHS_AR[fiscalMonth-1]} {fiscalYear}</p>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-center text-muted-foreground py-8">جاري التحميل...</p>
            ) : (
              <div className="space-y-4">
                {/* Revenues */}
                <div>
                  <h3 className="font-bold text-green-700 mb-2 text-sm">الإيرادات</h3>
                  {revenues.length === 0 ? <p className="text-xs text-muted-foreground pr-4">لا توجد إيرادات</p> : revenues.map((r: any) => (
                    <div key={r.id} className="flex justify-between items-center py-1.5 px-4 hover:bg-muted/20 rounded text-sm">
                      <span>{r.nameAr}</span>
                      <span className="font-medium text-green-700">{parseFloat(r.balance||0).toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center py-2 px-4 bg-green-50 dark:bg-green-950/30 rounded font-bold text-sm mt-1">
                    <span>إجمالي الإيرادات</span>
                    <span className="text-green-700">{totalRevenue.toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
                  </div>
                </div>
                <Separator />
                {/* Expenses */}
                <div>
                  <h3 className="font-bold text-red-600 mb-2 text-sm">المصروفات</h3>
                  {expenses.length === 0 ? <p className="text-xs text-muted-foreground pr-4">لا توجد مصروفات</p> : expenses.map((r: any) => (
                    <div key={r.id} className="flex justify-between items-center py-1.5 px-4 hover:bg-muted/20 rounded text-sm">
                      <span>{r.nameAr}</span>
                      <span className="font-medium text-red-500">{Math.abs(parseFloat(r.balance||0)).toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center py-2 px-4 bg-red-50 dark:bg-red-950/30 rounded font-bold text-sm mt-1">
                    <span>إجمالي المصروفات</span>
                    <span className="text-red-500">{totalExpenses.toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
                  </div>
                </div>
                <Separator className="border-2" />
                {/* Net */}
                <div className={`flex justify-between items-center py-3 px-4 rounded-lg font-bold ${netIncome >= 0 ? "bg-primary/10" : "bg-destructive/10"}`}>
                  <span className="text-base">{netIncome >= 0 ? "صافي الربح" : "صافي الخسارة"}</span>
                  <span className={`text-lg ${netIncome >= 0 ? "text-primary" : "text-destructive"}`}>{Math.abs(netIncome).toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AccountingLayout>
  );
}
