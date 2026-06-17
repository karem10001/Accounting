import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { FileDown, Printer } from "lucide-react";
import { useState } from "react";
import * as XLSX from "xlsx";

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
const TYPE_LABELS: Record<string, string> = { asset: "أصول", liability: "خصوم", equity: "حقوق الملكية", revenue: "إيرادات", expense: "مصروفات" };

export default function TrialBalance() {
  const now = new Date();
  const [fiscalYear, setFiscalYear] = useState(now.getFullYear());
  const [fiscalMonth, setFiscalMonth] = useState(now.getMonth() + 1);

  const { data: trialBalance, isLoading } = trpc.journalEntries.getTrialBalance.useQuery({ fiscalYear, fiscalMonth });
  const rows = (trialBalance as any[]) ?? [];

  const totalOpeningDebit = rows.reduce((s, r) => s + parseFloat(r.openingDebit || 0), 0);
  const totalOpeningCredit = rows.reduce((s, r) => s + parseFloat(r.openingCredit || 0), 0);
  const totalPeriodDebit = rows.reduce((s, r) => s + parseFloat(r.periodDebit || 0), 0);
  const totalPeriodCredit = rows.reduce((s, r) => s + parseFloat(r.periodCredit || 0), 0);

  const getCD = (r: any) => { const net = (parseFloat(r.openingDebit||0)+parseFloat(r.periodDebit||0))-(parseFloat(r.openingCredit||0)+parseFloat(r.periodCredit||0)); return net > 0 ? net : 0; };
  const getCC = (r: any) => { const net = (parseFloat(r.openingCredit||0)+parseFloat(r.periodCredit||0))-(parseFloat(r.openingDebit||0)+parseFloat(r.periodDebit||0)); return net > 0 ? net : 0; };

  const totalCD = rows.reduce((s, r) => s + getCD(r), 0);
  const totalCC = rows.reduce((s, r) => s + getCC(r), 0);
  const isBalanced = Math.abs(totalCD - totalCC) < 0.01;

  const exportExcel = () => {
    const data = rows.filter(r => parseFloat(r.openingDebit||0)+parseFloat(r.openingCredit||0)+parseFloat(r.periodDebit||0)+parseFloat(r.periodCredit||0) > 0).map(r => ({
      "كود الحساب": r.code, "اسم الحساب": r.nameAr, "النوع": TYPE_LABELS[r.type]??r.type,
      "رصيد افتتاحي مدين": parseFloat(r.openingDebit||0), "رصيد افتتاحي دائن": parseFloat(r.openingCredit||0),
      "حركة الفترة مدين": parseFloat(r.periodDebit||0), "حركة الفترة دائن": parseFloat(r.periodCredit||0),
      "رصيد ختامي مدين": getCD(r), "رصيد ختامي دائن": getCC(r),
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "ميزان المراجعة");
    XLSX.writeFile(wb, `trial_balance_${fiscalYear}_${fiscalMonth}.xlsx`);
  };

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6 print:p-4" dir="rtl">
        <div className="flex items-center justify-between no-print">
          <h1 className="text-2xl font-bold">ميزان المراجعة المفصل</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportExcel} className="gap-1 text-xs"><FileDown className="w-3.5 h-3.5" />تصدير Excel</Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1 text-xs"><Printer className="w-3.5 h-3.5" />طباعة</Button>
          </div>
        </div>
        <div className="hidden print:block text-center mb-4">
          <h2 className="text-xl font-bold">ميزان المراجعة المفصل</h2>
          <p className="text-sm">{MONTHS_AR[fiscalMonth-1]} {fiscalYear}</p>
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
          {rows.length > 0 && <Badge variant={isBalanced ? "default" : "destructive"} className="text-xs">{isBalanced ? "✓ الميزان متوازن" : "⚠ الميزان غير متوازن"}</Badge>}
        </div>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs accounting-table">
                <thead>
                  <tr>
                    <th className="text-right p-2 w-20">الكود</th>
                    <th className="text-right p-2">اسم الحساب</th>
                    <th className="text-center p-2 w-20">النوع</th>
                    <th colSpan={2} className="text-center p-2 bg-blue-50 dark:bg-blue-950/50">الرصيد الافتتاحي</th>
                    <th colSpan={2} className="text-center p-2 bg-green-50 dark:bg-green-950/50">حركة الفترة</th>
                    <th colSpan={2} className="text-center p-2 bg-amber-50 dark:bg-amber-950/50">الرصيد الختامي</th>
                  </tr>
                  <tr className="text-xs">
                    <th className="p-2"></th><th className="p-2"></th><th className="p-2"></th>
                    <th className="text-center p-2 bg-blue-50 dark:bg-blue-950/50">مدين</th>
                    <th className="text-center p-2 bg-blue-50 dark:bg-blue-950/50">دائن</th>
                    <th className="text-center p-2 bg-green-50 dark:bg-green-950/50">مدين</th>
                    <th className="text-center p-2 bg-green-50 dark:bg-green-950/50">دائن</th>
                    <th className="text-center p-2 bg-amber-50 dark:bg-amber-950/50">مدين</th>
                    <th className="text-center p-2 bg-amber-50 dark:bg-amber-950/50">دائن</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan={9} className="text-center p-8 text-muted-foreground">جاري التحميل...</td></tr>
                  ) : rows.filter(r => parseFloat(r.openingDebit||0)+parseFloat(r.openingCredit||0)+parseFloat(r.periodDebit||0)+parseFloat(r.periodCredit||0) > 0).map((r: any) => (
                    <tr key={r.id} className="border-t border-border hover:bg-muted/20">
                      <td className="p-2 font-mono">{r.code}</td>
                      <td className="p-2 font-medium">{r.nameAr}</td>
                      <td className="p-2 text-center"><Badge variant="outline" className="text-xs">{TYPE_LABELS[r.type]??r.type}</Badge></td>
                      <td className="p-2 text-center text-blue-700">{parseFloat(r.openingDebit||0)>0?parseFloat(r.openingDebit||0).toLocaleString("ar-SA",{minimumFractionDigits:2}):"-"}</td>
                      <td className="p-2 text-center text-blue-700">{parseFloat(r.openingCredit||0)>0?parseFloat(r.openingCredit||0).toLocaleString("ar-SA",{minimumFractionDigits:2}):"-"}</td>
                      <td className="p-2 text-center text-green-700">{parseFloat(r.periodDebit||0)>0?parseFloat(r.periodDebit||0).toLocaleString("ar-SA",{minimumFractionDigits:2}):"-"}</td>
                      <td className="p-2 text-center text-green-700">{parseFloat(r.periodCredit||0)>0?parseFloat(r.periodCredit||0).toLocaleString("ar-SA",{minimumFractionDigits:2}):"-"}</td>
                      <td className="p-2 text-center font-semibold">{getCD(r)>0?getCD(r).toLocaleString("ar-SA",{minimumFractionDigits:2}):"-"}</td>
                      <td className="p-2 text-center font-semibold">{getCC(r)>0?getCC(r).toLocaleString("ar-SA",{minimumFractionDigits:2}):"-"}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="total-row">
                    <td colSpan={3} className="p-2 font-bold text-right">الإجمالي</td>
                    <td className="p-2 text-center font-bold">{totalOpeningDebit.toLocaleString("ar-SA",{minimumFractionDigits:2})}</td>
                    <td className="p-2 text-center font-bold">{totalOpeningCredit.toLocaleString("ar-SA",{minimumFractionDigits:2})}</td>
                    <td className="p-2 text-center font-bold">{totalPeriodDebit.toLocaleString("ar-SA",{minimumFractionDigits:2})}</td>
                    <td className="p-2 text-center font-bold">{totalPeriodCredit.toLocaleString("ar-SA",{minimumFractionDigits:2})}</td>
                    <td className="p-2 text-center font-bold">{totalCD.toLocaleString("ar-SA",{minimumFractionDigits:2})}</td>
                    <td className="p-2 text-center font-bold">{totalCC.toLocaleString("ar-SA",{minimumFractionDigits:2})}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AccountingLayout>
  );
}
