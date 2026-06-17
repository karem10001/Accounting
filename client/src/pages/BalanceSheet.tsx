import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { FileDown, Printer } from "lucide-react";
import { useState } from "react";
import * as XLSX from "xlsx";

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

export default function BalanceSheet() {
  const now = new Date();
  const [fiscalYear, setFiscalYear] = useState(now.getFullYear());
  const [fiscalMonth, setFiscalMonth] = useState(now.getMonth() + 1);

  const { data, isLoading } = trpc.journalEntries.getBalanceSheet.useQuery({ fiscalYear, fiscalMonth });

  const assets = (data?.assets as any[]) ?? [];
  const liabilities = (data?.liabilities as any[]) ?? [];
  const equity = (data?.equity as any[]) ?? [];
  const totalAssets = data?.totalAssets ?? 0;
  const totalLE = data?.totalLiabilitiesEquity ?? 0;
  const isBalanced = Math.abs(totalAssets - totalLE) < 0.01;

  const getBalance = (r: any) => parseFloat(r.openingBalance||0) + parseFloat(r.periodMovement||0);

  const exportExcel = () => {
    const rows: any[] = [
      { "البند": "الأصول", "المبلغ (ر.س)": "" },
      ...assets.map((r: any) => ({ "البند": `  ${r.nameAr}`, "المبلغ (ر.س)": getBalance(r) })),
      { "البند": "إجمالي الأصول", "المبلغ (ر.س)": totalAssets },
      { "البند": "", "المبلغ (ر.س)": "" },
      { "البند": "الخصوم", "المبلغ (ر.س)": "" },
      ...liabilities.map((r: any) => ({ "البند": `  ${r.nameAr}`, "المبلغ (ر.س)": Math.abs(getBalance(r)) })),
      { "البند": "حقوق الملكية", "المبلغ (ر.س)": "" },
      ...equity.map((r: any) => ({ "البند": `  ${r.nameAr}`, "المبلغ (ر.س)": Math.abs(getBalance(r)) })),
      { "البند": "إجمالي الخصوم وحقوق الملكية", "المبلغ (ر.س)": totalLE },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "الميزانية العمومية");
    XLSX.writeFile(wb, `balance_sheet_${fiscalYear}_${fiscalMonth}.xlsx`);
  };

  const Section = ({ title, items, total, colorClass }: { title: string; items: any[]; total: number; colorClass: string }) => (
    <div>
      <h3 className={`font-bold mb-2 text-sm ${colorClass}`}>{title}</h3>
      {items.filter(r => Math.abs(getBalance(r)) > 0).map((r: any) => (
        <div key={r.id} className="flex justify-between items-center py-1.5 px-4 hover:bg-muted/20 rounded text-sm">
          <span className="text-muted-foreground text-xs font-mono ml-2">{r.code}</span>
          <span className="flex-1">{r.nameAr}</span>
          <span className="font-medium">{Math.abs(getBalance(r)).toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
        </div>
      ))}
      <div className={`flex justify-between items-center py-2 px-4 rounded font-bold text-sm mt-1 ${colorClass === "text-blue-700" ? "bg-blue-50 dark:bg-blue-950/30" : colorClass === "text-red-600" ? "bg-red-50 dark:bg-red-950/30" : "bg-purple-50 dark:bg-purple-950/30"}`}>
        <span>الإجمالي</span>
        <span>{total.toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
      </div>
    </div>
  );

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6 print:p-4 max-w-4xl mx-auto" dir="rtl">
        <div className="flex items-center justify-between no-print">
          <h1 className="text-2xl font-bold">الميزانية العمومية</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportExcel} className="gap-1 text-xs"><FileDown className="w-3.5 h-3.5" />تصدير Excel</Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1 text-xs"><Printer className="w-3.5 h-3.5" />طباعة</Button>
          </div>
        </div>
        <div className="flex gap-3 items-center no-print">
          <Select value={fiscalMonth.toString()} onValueChange={v => setFiscalMonth(parseInt(v))}>
            <SelectTrigger className="w-32 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{MONTHS_AR.map((m, i) => <SelectItem key={i+1} value={(i+1).toString()}>{m}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={fiscalYear.toString()} onValueChange={v => setFiscalYear(parseInt(v))}>
            <SelectTrigger className="w-24 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{[2024,2025,2026,2027].map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent>
          </Select>
          {!isLoading && <Badge variant={isBalanced ? "default" : "destructive"} className="text-xs">{isBalanced ? "✓ الميزانية متوازنة" : "⚠ الميزانية غير متوازنة"}</Badge>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Assets */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base text-blue-700">الأصول</CardTitle></CardHeader>
            <CardContent>
              {isLoading ? <p className="text-center text-muted-foreground py-4">جاري التحميل...</p> : (
                <div className="space-y-1">
                  {assets.filter(r => Math.abs(getBalance(r)) > 0).map((r: any) => (
                    <div key={r.id} className="flex justify-between items-center py-1.5 px-2 hover:bg-muted/20 rounded text-sm">
                      <div className="flex items-center gap-2"><span className="text-muted-foreground text-xs font-mono">{r.code}</span><span>{r.nameAr}</span></div>
                      <span className="font-medium text-blue-700">{Math.abs(getBalance(r)).toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
                    </div>
                  ))}
                  <Separator className="my-2" />
                  <div className="flex justify-between items-center py-2 px-2 bg-blue-50 dark:bg-blue-950/30 rounded font-bold text-sm">
                    <span>إجمالي الأصول</span>
                    <span className="text-blue-700">{totalAssets.toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Liabilities + Equity */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base text-red-600">الخصوم وحقوق الملكية</CardTitle></CardHeader>
            <CardContent>
              {isLoading ? <p className="text-center text-muted-foreground py-4">جاري التحميل...</p> : (
                <div className="space-y-1">
                  {liabilities.length > 0 && <p className="text-xs font-semibold text-muted-foreground mb-1">الخصوم</p>}
                  {liabilities.filter(r => Math.abs(getBalance(r)) > 0).map((r: any) => (
                    <div key={r.id} className="flex justify-between items-center py-1.5 px-2 hover:bg-muted/20 rounded text-sm">
                      <div className="flex items-center gap-2"><span className="text-muted-foreground text-xs font-mono">{r.code}</span><span>{r.nameAr}</span></div>
                      <span className="font-medium text-red-500">{Math.abs(getBalance(r)).toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
                    </div>
                  ))}
                  {equity.length > 0 && <p className="text-xs font-semibold text-muted-foreground mt-2 mb-1">حقوق الملكية</p>}
                  {equity.filter(r => Math.abs(getBalance(r)) > 0).map((r: any) => (
                    <div key={r.id} className="flex justify-between items-center py-1.5 px-2 hover:bg-muted/20 rounded text-sm">
                      <div className="flex items-center gap-2"><span className="text-muted-foreground text-xs font-mono">{r.code}</span><span>{r.nameAr}</span></div>
                      <span className="font-medium text-purple-600">{Math.abs(getBalance(r)).toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
                    </div>
                  ))}
                  <Separator className="my-2" />
                  <div className="flex justify-between items-center py-2 px-2 bg-red-50 dark:bg-red-950/30 rounded font-bold text-sm">
                    <span>إجمالي الخصوم وحقوق الملكية</span>
                    <span className="text-red-600">{totalLE.toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AccountingLayout>
  );
}
