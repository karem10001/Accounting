import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { FileDown, Printer } from "lucide-react";
import { useState } from "react";
import * as XLSX from "xlsx";

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

export default function CashFlow() {
  const now = new Date();
  const [fiscalYear, setFiscalYear] = useState(now.getFullYear());
  const [fiscalMonth, setFiscalMonth] = useState(now.getMonth() + 1);

  const { data: incomeData } = trpc.journalEntries.getIncomeStatement.useQuery({ fiscalYear, fiscalMonth });
  const { data: bsData } = trpc.journalEntries.getBalanceSheet.useQuery({ fiscalYear, fiscalMonth });

  const netIncome = incomeData?.netIncome ?? 0;
  const assets = (bsData?.assets as any[]) ?? [];
  const liabilities = (bsData?.liabilities as any[]) ?? [];

  // Indirect method: start with net income, adjust for non-cash items
  const getBalance = (r: any) => parseFloat(r.openingBalance||0) + parseFloat(r.periodMovement||0);

  const cashAccounts = assets.filter(r => r.subType === "cash" || r.subType === "petty_cash");
  const receivables = assets.filter(r => r.type === "asset" && r.subType !== "cash" && r.subType !== "petty_cash" && r.subType !== "fixed");
  const payables = liabilities;

  const changeInReceivables = receivables.reduce((s, r) => s + getBalance(r), 0);
  const changeInPayables = payables.reduce((s, r) => s + Math.abs(getBalance(r)), 0);
  const operatingCF = netIncome - changeInReceivables + changeInPayables;

  const cashBalance = cashAccounts.reduce((s, r) => s + getBalance(r), 0);

  const rows = [
    { label: "صافي الربح / الخسارة", amount: netIncome, indent: false, bold: false },
    { label: "تعديلات للبنود غير النقدية:", amount: null, indent: false, bold: true },
    { label: "التغير في الذمم المدينة والأصول المتداولة", amount: -changeInReceivables, indent: true, bold: false },
    { label: "التغير في الذمم الدائنة والالتزامات المتداولة", amount: changeInPayables, indent: true, bold: false },
    { label: "صافي التدفق من الأنشطة التشغيلية", amount: operatingCF, indent: false, bold: true },
  ];

  const exportExcel = () => {
    const data = rows.filter(r => r.amount !== null).map(r => ({ "البند": r.label, "المبلغ (ر.س)": r.amount }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "التدفقات النقدية");
    XLSX.writeFile(wb, `cash_flow_${fiscalYear}_${fiscalMonth}.xlsx`);
  };

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6 print:p-4 max-w-2xl mx-auto" dir="rtl">
        <div className="flex items-center justify-between no-print">
          <h1 className="text-2xl font-bold">قائمة التدفقات النقدية</h1>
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

        <Card>
          <CardHeader className="pb-2">
            <div className="text-center">
              <CardTitle className="text-lg">قائمة التدفقات النقدية (الطريقة غير المباشرة)</CardTitle>
              <p className="text-sm text-muted-foreground">عن الفترة المنتهية في {MONTHS_AR[fiscalMonth-1]} {fiscalYear}</p>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <p className="text-sm font-bold mb-3">أولاً: التدفقات من الأنشطة التشغيلية</p>
              {rows.map((r, i) => (
                <div key={i}>
                  {r.amount === null ? (
                    <p className={`text-sm py-1 ${r.bold ? "font-bold" : ""} ${r.indent ? "pr-6" : ""}`}>{r.label}</p>
                  ) : (
                    <div className={`flex justify-between items-center py-1.5 hover:bg-muted/20 rounded text-sm ${r.indent ? "pr-6" : ""} ${r.bold ? "font-bold bg-muted/30 px-2 rounded" : "px-2"}`}>
                      <span>{r.label}</span>
                      <span className={r.amount >= 0 ? "text-green-700" : "text-red-500"}>{r.amount >= 0 ? "+" : ""}{r.amount.toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
                    </div>
                  )}
                </div>
              ))}
              <Separator className="my-3" />
              <p className="text-sm font-bold mb-2">ثانياً: التدفقات من الأنشطة الاستثمارية</p>
              <div className="flex justify-between items-center py-1.5 px-2 text-sm text-muted-foreground">
                <span>لا توجد أنشطة استثمارية</span>
                <span>0.00 ر.س</span>
              </div>
              <Separator className="my-3" />
              <p className="text-sm font-bold mb-2">ثالثاً: التدفقات من الأنشطة التمويلية</p>
              <div className="flex justify-between items-center py-1.5 px-2 text-sm text-muted-foreground">
                <span>لا توجد أنشطة تمويلية</span>
                <span>0.00 ر.س</span>
              </div>
              <Separator className="my-3 border-2" />
              <div className="flex justify-between items-center py-3 px-3 bg-primary/10 rounded-lg font-bold">
                <span>صافي التغير في النقدية</span>
                <span className={operatingCF >= 0 ? "text-primary" : "text-destructive"}>{operatingCF.toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
              </div>
              <div className="flex justify-between items-center py-2 px-3 bg-muted/30 rounded font-semibold text-sm">
                <span>رصيد النقدية في نهاية الفترة</span>
                <span>{cashBalance.toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AccountingLayout>
  );
}
