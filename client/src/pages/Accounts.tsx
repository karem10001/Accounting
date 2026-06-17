import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Plus, Search, Edit2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";

const TYPE_LABELS: Record<string, string> = { asset: "أصول", liability: "خصوم", equity: "حقوق الملكية", revenue: "إيرادات", expense: "مصروفات" };
const TYPE_COLORS: Record<string, string> = { asset: "bg-blue-100 text-blue-700", liability: "bg-red-100 text-red-700", equity: "bg-purple-100 text-purple-700", revenue: "bg-green-100 text-green-700", expense: "bg-orange-100 text-orange-700" };

export default function Accounts() {
  const { user } = useAuth();
  const isManager = user?.role === "admin" || (user as any)?.accountingRole === "financial_manager";
  const utils = trpc.useUtils();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [form, setForm] = useState({ code: "", nameAr: "", nameEn: "", type: "asset", normalBalance: "debit", isActive: true });

  const { data: accounts } = trpc.accounts.listAll.useQuery();
  const createMut = trpc.accounts.create.useMutation({ onSuccess: () => { toast.success("تم إضافة الحساب"); utils.accounts.listAll.invalidate(); setShowAdd(false); setForm({ code: "", nameAr: "", nameEn: "", type: "asset", normalBalance: "debit", isActive: true }); }, onError: e => toast.error(e.message) });
  const updateMut = trpc.accounts.update.useMutation({ onSuccess: () => { toast.success("تم تحديث الحساب"); utils.accounts.listAll.invalidate(); setEditItem(null); }, onError: e => toast.error(e.message) });

  const filtered = (accounts ?? []).filter((a: any) =>
    a.nameAr.includes(search) || a.nameEn?.toLowerCase().includes(search.toLowerCase()) || a.code.includes(search)
  );

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">دليل الحسابات</h1>
          {isManager && <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1"><Plus className="w-4 h-4" />إضافة حساب</Button>}
        </div>
        <div className="relative"><Search className="absolute right-3 top-2.5 w-4 h-4 text-muted-foreground" /><Input placeholder="بحث بالاسم أو الكود..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" /></div>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">الحسابات ({filtered.length})</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b bg-muted/30"><th className="text-right p-3 w-24">الكود</th><th className="text-right p-3">الاسم بالعربي</th><th className="text-right p-3">الاسم بالإنجليزي</th><th className="text-center p-3">النوع</th><th className="text-center p-3">الطبيعة</th><th className="text-center p-3">الحالة</th>{isManager && <th className="text-center p-3">إجراءات</th>}</tr></thead>
                <tbody>
                  {filtered.map((a: any) => (
                    <tr key={a.id} className="border-b hover:bg-muted/20">
                      <td className="p-3 font-mono text-xs">{a.code}</td>
                      <td className="p-3 font-medium">{a.nameAr}</td>
                      <td className="p-3 text-muted-foreground text-xs">{a.nameEn}</td>
                      <td className="p-3 text-center"><span className={`text-xs px-2 py-0.5 rounded-full ${TYPE_COLORS[a.type] ?? ""}`}>{TYPE_LABELS[a.type] ?? a.type}</span></td>
                      <td className="p-3 text-center"><Badge variant="outline" className="text-xs">{a.normalBalance === "debit" ? "مدين" : "دائن"}</Badge></td>
                      <td className="p-3 text-center"><Badge variant={a.isActive ? "default" : "secondary"} className="text-xs">{a.isActive ? "نشط" : "غير نشط"}</Badge></td>
                      {isManager && <td className="p-3 text-center"><Button variant="ghost" size="sm" onClick={() => { setEditItem(a); setForm({ code: a.code, nameAr: a.nameAr, nameEn: a.nameEn ?? "", type: a.type, normalBalance: a.normalBalance, isActive: a.isActive }); }}><Edit2 className="w-3.5 h-3.5" /></Button></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Add Dialog */}
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent dir="rtl">
            <DialogHeader><DialogTitle>إضافة حساب جديد</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">كود الحساب *</Label><Input value={form.code} onChange={e => setForm(f => ({...f, code: e.target.value}))} placeholder="مثال: 1100" /></div>
                <div><Label className="text-xs">النوع *</Label>
                  <Select value={form.type} onValueChange={v => setForm(f => ({...f, type: v, normalBalance: v === "asset" || v === "expense" ? "debit" : "credit"}))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(TYPE_LABELS).map(([k,v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label className="text-xs">الاسم بالعربي *</Label><Input value={form.nameAr} onChange={e => setForm(f => ({...f, nameAr: e.target.value}))} /></div>
              <div><Label className="text-xs">الاسم بالإنجليزي</Label><Input value={form.nameEn} onChange={e => setForm(f => ({...f, nameEn: e.target.value}))} /></div>
              <div><Label className="text-xs">طبيعة الحساب</Label>
                <Select value={form.normalBalance} onValueChange={v => setForm(f => ({...f, normalBalance: v}))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="debit">مدين</SelectItem><SelectItem value="credit">دائن</SelectItem></SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAdd(false)}>إلغاء</Button>
              <Button onClick={() => createMut.mutate({ ...form, type: form.type as any, normalBalance: form.normalBalance as any })} disabled={!form.code || !form.nameAr || createMut.isPending}>إضافة</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={!!editItem} onOpenChange={() => setEditItem(null)}>
          <DialogContent dir="rtl">
            <DialogHeader><DialogTitle>تعديل الحساب</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label className="text-xs">الاسم بالعربي *</Label><Input value={form.nameAr} onChange={e => setForm(f => ({...f, nameAr: e.target.value}))} /></div>
              <div><Label className="text-xs">الاسم بالإنجليزي</Label><Input value={form.nameEn} onChange={e => setForm(f => ({...f, nameEn: e.target.value}))} /></div>
              <div className="flex items-center gap-2"><Switch checked={form.isActive} onCheckedChange={v => setForm(f => ({...f, isActive: v}))} /><Label className="text-xs">نشط</Label></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditItem(null)}>إلغاء</Button>
              <Button onClick={() => updateMut.mutate({ id: editItem.id, nameAr: form.nameAr, nameEn: form.nameEn, isActive: form.isActive })} disabled={updateMut.isPending}>حفظ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AccountingLayout>
  );
}
