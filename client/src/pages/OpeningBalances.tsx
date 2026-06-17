import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileDown, Upload, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

export default function OpeningBalances() {
  const utils = trpc.useUtils();
  const [fiscalYear, setFiscalYear] = useState(new Date().getFullYear());
  const [balances, setBalances] = useState<{ accountId: number; accountCode: string; accountName: string; debitBalance: string; creditBalance: string }[]>([]);

  const { data: accounts } = trpc.accounts.listAll.useQuery();
  const { data: existing } = trpc.openingBalances.list.useQuery({ fiscalYear });
  const saveMut = trpc.openingBalances.upsert.useMutation({
    onSuccess: () => { toast.success("تم حفظ الأرصدة الافتتاحية"); utils.openingBalances.list.invalidate(); },
    onError: e => toast.error(e.message)
  });

  const downloadTemplate = () => {
    const accs = (accounts as any[] ?? []);
    const data = accs.map((a: any) => ({
      "كود الحساب": a.code,
      "اسم الحساب": a.nameAr,
      "النوع": a.type === "asset" ? "أصول" : a.type === "liability" ? "خصوم" : a.type === "equity" ? "حقوق ملكية" : a.type === "revenue" ? "إيرادات" : "مصروفات",
      "طبيعة الحساب": a.normalBalance === "debit" ? "مدين" : "دائن",
      "رصيد مدين": "",
      "رصيد دائن": "",
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    ws["!cols"] = [{ wch: 12 }, { wch: 30 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "الأرصدة الافتتاحية");
    XLSX.writeFile(wb, `opening_balances_template_${fiscalYear}.xlsx`);
    toast.success("تم تحميل القالب");
  };

  const importExcel = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(ev.target?.result, { type: "binary" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws) as any[];
        const accs = (accounts as any[] ?? []);
        const imported = rows.filter(r => r["رصيد مدين"] || r["رصيد دائن"]).map(r => {
          const acc = accs.find((a: any) => a.code === String(r["كود الحساب"]));
          return acc ? { accountId: acc.id, accountCode: acc.code, accountName: acc.nameAr, debitBalance: String(r["رصيد مدين"] || "0"), creditBalance: String(r["رصيد دائن"] || "0") } : null;
        }).filter(Boolean) as any[];
        setBalances(imported);
        toast.success(`تم استيراد ${imported.length} رصيد`);
      } catch { toast.error("خطأ في قراءة الملف"); }
    };
    reader.readAsBinaryString(file);
    e.target.value = "";
  };

  const saveBalances = () => {
    if (balances.length === 0) { toast.error("لا توجد أرصدة للحفظ"); return; }
    saveMut.mutate({ fiscalYear, balances: balances.map(b => ({ accountId: b.accountId, debitAmount: parseFloat(b.debitBalance) || 0, creditAmount: parseFloat(b.creditBalance) || 0 })) });
  };

  const displayBalances = balances.length > 0 ? balances : (existing as any[] ?? []).map((b: any) => ({
    accountId: b.accountId, accountCode: b.accountCode ?? "", accountName: b.accountName ?? "", debitBalance: b.debitBalance ?? "0", creditBalance: b.creditBalance ?? "0"
  }));

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">الأرصدة الافتتاحية</h1>
          <div className="flex gap-2">
            <Select value={fiscalYear.toString()} onValueChange={v => setFiscalYear(parseInt(v))}>
              <SelectTrigger className="w-24 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>{[2024,2025,2026,2027].map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex gap-3 flex-wrap">
          <Button variant="outline" size="sm" onClick={downloadTemplate} className="gap-1"><FileDown className="w-4 h-4" />تحميل قالب Excel</Button>
          <Label htmlFor="import-excel" className="cursor-pointer">
            <Button variant="outline" size="sm" className="gap-1 pointer-events-none"><Upload className="w-4 h-4" />استيراد من Excel</Button>
            <Input id="import-excel" type="file" accept=".xlsx,.xls" className="hidden" onChange={importExcel} />
          </Label>
          {balances.length > 0 && <Button size="sm" onClick={saveBalances} disabled={saveMut.isPending} className="gap-1"><Save className="w-4 h-4" />حفظ الأرصدة ({balances.length})</Button>}
        </div>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">الأرصدة الافتتاحية لسنة {fiscalYear} ({displayBalances.length} حساب)</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b bg-muted/30">
                  <th className="text-right p-3">كود الحساب</th>
                  <th className="text-right p-3">اسم الحساب</th>
                  <th className="text-center p-3">رصيد مدين</th>
                  <th className="text-center p-3">رصيد دائن</th>
                </tr></thead>
                <tbody>
                  {displayBalances.map((b: any, i: number) => (
                    <tr key={i} className="border-b hover:bg-muted/20">
                      <td className="p-3 font-mono text-xs">{b.accountCode}</td>
                      <td className="p-3">{b.accountName}</td>
                      <td className="p-3 text-center text-green-700">{parseFloat(b.debitBalance || 0) > 0 ? parseFloat(b.debitBalance).toLocaleString("ar-SA", {minimumFractionDigits:2}) : "-"}</td>
                      <td className="p-3 text-center text-red-600">{parseFloat(b.creditBalance || 0) > 0 ? parseFloat(b.creditBalance).toLocaleString("ar-SA", {minimumFractionDigits:2}) : "-"}</td>
                    </tr>
                  ))}
                  {displayBalances.length === 0 && <tr><td colSpan={4} className="text-center p-8 text-muted-foreground">لا توجد أرصدة افتتاحية. قم بتحميل القالب وملئه ثم استيراده.</td></tr>}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AccountingLayout>
  );
}
