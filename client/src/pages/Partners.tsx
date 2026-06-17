import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function Partners() {
  const utils = trpc.useUtils();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ nameAr: "", nameEn: "", sharePercentage: "33.33", phone: "", email: "" });

  const { data: partners } = trpc.partners.list.useQuery();
  const createMut = trpc.partners.create.useMutation({
    onSuccess: () => { toast.success("تم إضافة الشريك"); utils.partners.list.invalidate(); setShowAdd(false); setForm({ nameAr: "", nameEn: "", sharePercentage: "33.33", phone: "", email: "" }); },
    onError: e => toast.error(e.message)
  });

  const totalShare = (partners as any[] ?? []).reduce((s, p) => s + parseFloat(p.sharePercentage || 0), 0);

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">إدارة الشركاء</h1>
          <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1"><Plus className="w-4 h-4" />إضافة شريك</Button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 gap-4">
          <Card><CardContent className="p-4"><div className="flex items-center gap-3"><Users className="w-8 h-8 text-primary" /><div><p className="text-2xl font-bold">{(partners as any[] ?? []).length}</p><p className="text-xs text-muted-foreground">عدد الشركاء</p></div></div></CardContent></Card>
          <Card><CardContent className="p-4"><div><p className="text-2xl font-bold">{totalShare.toFixed(2)}%</p><p className="text-xs text-muted-foreground">إجمالي الحصص</p></div><Badge variant={Math.abs(totalShare - 100) < 0.01 ? "default" : "destructive"} className="text-xs mt-1">{Math.abs(totalShare - 100) < 0.01 ? "✓ مكتمل 100%" : "⚠ غير مكتمل"}</Badge></CardContent></Card>
        </div>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">قائمة الشركاء</CardTitle></CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead><tr className="border-b bg-muted/30"><th className="text-right p-3">الاسم</th><th className="text-right p-3">الاسم بالإنجليزي</th><th className="text-center p-3">نسبة الحصة</th><th className="text-right p-3">الهاتف</th><th className="text-right p-3">البريد الإلكتروني</th></tr></thead>
              <tbody>
                {(partners as any[] ?? []).map((p: any) => (
                  <tr key={p.id} className="border-b hover:bg-muted/20">
                    <td className="p-3 font-medium">{p.nameAr}</td>
                    <td className="p-3 text-muted-foreground">{p.nameEn}</td>
                    <td className="p-3 text-center"><Badge variant="outline">{parseFloat(p.sharePercentage).toFixed(2)}%</Badge></td>
                    <td className="p-3">{p.phone ?? "-"}</td>
                    <td className="p-3">{p.email ?? "-"}</td>
                  </tr>
                ))}
                {(partners as any[] ?? []).length === 0 && <tr><td colSpan={5} className="text-center p-8 text-muted-foreground">لا يوجد شركاء مضافون</td></tr>}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent dir="rtl">
            <DialogHeader><DialogTitle>إضافة شريك جديد</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label className="text-xs">الاسم بالعربي *</Label><Input value={form.nameAr} onChange={e => setForm(f => ({...f, nameAr: e.target.value}))} /></div>
              <div><Label className="text-xs">الاسم بالإنجليزي</Label><Input value={form.nameEn} onChange={e => setForm(f => ({...f, nameEn: e.target.value}))} /></div>
              <div><Label className="text-xs">نسبة الحصة % *</Label><Input type="number" value={form.sharePercentage} onChange={e => setForm(f => ({...f, sharePercentage: e.target.value}))} /></div>
              <div><Label className="text-xs">رقم الهاتف</Label><Input value={form.phone} onChange={e => setForm(f => ({...f, phone: e.target.value}))} /></div>
              <div><Label className="text-xs">البريد الإلكتروني</Label><Input value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAdd(false)}>إلغاء</Button>
              <Button onClick={() => createMut.mutate({ nameAr: form.nameAr, nameEn: form.nameEn || undefined, sharePercentage: parseFloat(form.sharePercentage) })} disabled={!form.nameAr || createMut.isPending}>إضافة</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AccountingLayout>
  );
}
