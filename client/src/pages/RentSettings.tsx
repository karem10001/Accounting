import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Building2, Car, Zap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const RENT_TYPES = [
  { value: "premises", label: "إيجار مقر", icon: Building2 },
  { value: "vehicle", label: "إيجار سيارات", icon: Car },
  { value: "equipment", label: "إيجار معدات", icon: Zap },
  { value: "other", label: "أخرى", icon: Building2 },
];

export default function RentSettings() {
  const utils = trpc.useUtils();
  const [showAdd, setShowAdd] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [genMonth, setGenMonth] = useState({ year: new Date().getFullYear(), month: new Date().getMonth() + 1 });
  const [form, setForm] = useState({ nameAr: "", nameEn: "", rentType: "premises", monthlyAmount: "", debitAccountId: "", creditAccountId: "" });

  const { data: rents } = trpc.rentSettings.list.useQuery();
  const { data: accounts } = trpc.accounts.listAll.useQuery();
  const createMut = trpc.rentSettings.create.useMutation({ onSuccess: () => { toast.success("تم إضافة إعداد الإيجار"); utils.rentSettings.list.invalidate(); setShowAdd(false); }, onError: e => toast.error(e.message) });
  const generateMut = trpc.rentSettings.generateMonthlyEntries.useMutation({ onSuccess: (r) => { toast.success(`تم إنشاء ${r.created} قيود إيجار تلقائية`); setShowGenerate(false); }, onError: e => toast.error(e.message) });

  const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">إعدادات الإيجارات</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowGenerate(true)} className="gap-1"><Zap className="w-4 h-4" />توليد قيود شهرية</Button>
            <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1"><Plus className="w-4 h-4" />إضافة إيجار</Button>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">قائمة الإيجارات ({(rents as any[] ?? []).length})</CardTitle></CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead><tr className="border-b bg-muted/30"><th className="text-right p-3">الاسم</th><th className="text-center p-3">النوع</th><th className="text-center p-3">المبلغ الشهري</th><th className="text-center p-3">الحالة</th></tr></thead>
              <tbody>
                {(rents as any[] ?? []).map((r: any) => {
                  const typeInfo = RENT_TYPES.find(t => t.value === r.rentType);
                  return (
                    <tr key={r.id} className="border-b hover:bg-muted/20">
                      <td className="p-3 font-medium">{r.nameAr}</td>
                      <td className="p-3 text-center"><Badge variant="outline" className="text-xs">{typeInfo?.label ?? r.rentType}</Badge></td>
                      <td className="p-3 text-center font-semibold text-primary">{parseFloat(r.monthlyAmount).toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</td>
                      <td className="p-3 text-center"><Badge variant={r.isActive ? "default" : "secondary"} className="text-xs">{r.isActive ? "نشط" : "غير نشط"}</Badge></td>
                    </tr>
                  );
                })}
                {(rents as any[] ?? []).length === 0 && <tr><td colSpan={4} className="text-center p-8 text-muted-foreground">لا توجد إيجارات مضافة</td></tr>}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Add Dialog */}
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent dir="rtl">
            <DialogHeader><DialogTitle>إضافة إيجار جديد</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label className="text-xs">الاسم بالعربي *</Label><Input value={form.nameAr} onChange={e => setForm(f => ({...f, nameAr: e.target.value}))} placeholder="مثال: إيجار مقر الشركة" /></div>
              <div><Label className="text-xs">الاسم بالإنجليزي</Label><Input value={form.nameEn} onChange={e => setForm(f => ({...f, nameEn: e.target.value}))} /></div>
              <div><Label className="text-xs">نوع الإيجار *</Label>
                <Select value={form.rentType} onValueChange={v => setForm(f => ({...f, rentType: v}))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{RENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">المبلغ الشهري (ر.س) *</Label><Input type="number" value={form.monthlyAmount} onChange={e => setForm(f => ({...f, monthlyAmount: e.target.value}))} /></div>
              <div><Label className="text-xs">حساب المدين *</Label>
                <Select value={form.debitAccountId} onValueChange={v => setForm(f => ({...f, debitAccountId: v}))}>
                  <SelectTrigger><SelectValue placeholder="اختر الحساب المدين" /></SelectTrigger>
                  <SelectContent>{(accounts as any[] ?? []).filter((a: any) => a.type === "expense").map((a: any) => <SelectItem key={a.id} value={a.id.toString()}>{a.code} - {a.nameAr}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">حساب الدائن *</Label>
                <Select value={form.creditAccountId} onValueChange={v => setForm(f => ({...f, creditAccountId: v}))}>
                  <SelectTrigger><SelectValue placeholder="اختر الحساب الدائن" /></SelectTrigger>
                  <SelectContent>{(accounts as any[] ?? []).filter((a: any) => a.type === "liability" || a.type === "asset").map((a: any) => <SelectItem key={a.id} value={a.id.toString()}>{a.code} - {a.nameAr}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAdd(false)}>إلغاء</Button>
              <Button onClick={() => createMut.mutate({ nameAr: form.nameAr, nameEn: form.nameEn || undefined, type: form.rentType as any, monthlyAmount: parseFloat(form.monthlyAmount), debitAccountId: parseInt(form.debitAccountId), creditAccountId: parseInt(form.creditAccountId), startDate: new Date().toISOString().split('T')[0] })} disabled={!form.nameAr || !form.monthlyAmount || !form.debitAccountId || !form.creditAccountId || createMut.isPending}>إضافة</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Generate Dialog */}
        <Dialog open={showGenerate} onOpenChange={setShowGenerate}>
          <DialogContent dir="rtl">
            <DialogHeader><DialogTitle>توليد قيود الإيجار الشهرية</DialogTitle></DialogHeader>
            <p className="text-sm text-muted-foreground">سيتم إنشاء قيود يومية تلقائية لجميع الإيجارات النشطة للشهر المحدد.</p>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">الشهر</Label>
                <Select value={genMonth.month.toString()} onValueChange={v => setGenMonth(g => ({...g, month: parseInt(v)}))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{MONTHS_AR.map((m, i) => <SelectItem key={i+1} value={(i+1).toString()}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">السنة</Label>
                <Select value={genMonth.year.toString()} onValueChange={v => setGenMonth(g => ({...g, year: parseInt(v)}))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{[2024,2025,2026,2027].map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowGenerate(false)}>إلغاء</Button>
              <Button onClick={() => generateMut.mutate({ fiscalYear: genMonth.year, fiscalMonth: genMonth.month })} disabled={generateMut.isPending}>توليد القيود</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AccountingLayout>
  );
}
