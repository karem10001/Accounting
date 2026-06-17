import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, CheckCircle, XCircle, Clock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";

const STATUS_LABELS: Record<string, { label: string; color: string; icon: any }> = {
  approved: { label: "معتمد", color: "bg-green-100 text-green-700", icon: CheckCircle },
  pending: { label: "قيد الانتظار", color: "bg-yellow-100 text-yellow-700", icon: Clock },
  rejected: { label: "مرفوض", color: "bg-red-100 text-red-700", icon: XCircle },
};

export default function ExpenseCategories() {
  const { user } = useAuth();
  const isManager = (user as any)?.accountingRole === "financial_manager";
  const utils = trpc.useUtils();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ nameAr: "", nameEn: "" });

  const { data: allCats } = trpc.expenseCategories.listAll.useQuery(undefined, { enabled: isManager });
  const { data: approvedCats } = trpc.expenseCategories.list.useQuery();
  const requestMut = trpc.expenseCategories.request.useMutation({ onSuccess: () => { toast.success("تم إرسال طلب الفئة للاعتماد"); utils.expenseCategories.list.invalidate(); setShowAdd(false); setForm({ nameAr: "", nameEn: "" }); }, onError: e => toast.error(e.message) });
  const approveMut = trpc.expenseCategories.approve.useMutation({ onSuccess: () => { toast.success("تم تحديث حالة الفئة"); utils.expenseCategories.listAll.invalidate(); }, onError: e => toast.error(e.message) });

  const cats = isManager ? (allCats ?? []) : (approvedCats ?? []);
  const pending = (allCats ?? []).filter((c: any) => c.status === "pending");

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">فئات المصروفات</h1>
          <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1"><Plus className="w-4 h-4" />طلب فئة جديدة</Button>
        </div>

        {isManager && pending.length > 0 && (
          <Card className="border-yellow-200 bg-yellow-50">
            <CardHeader className="pb-2"><CardTitle className="text-base text-yellow-700">طلبات معلقة ({pending.length})</CardTitle></CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="text-right p-3">الاسم بالعربي</th><th className="text-right p-3">الاسم بالإنجليزي</th><th className="text-center p-3">إجراءات</th></tr></thead>
                <tbody>
                  {pending.map((c: any) => (
                    <tr key={c.id} className="border-b">
                      <td className="p-3 font-medium">{c.nameAr}</td>
                      <td className="p-3 text-muted-foreground">{c.nameEn}</td>
                      <td className="p-3 text-center">
                        <div className="flex gap-2 justify-center">
                          <Button size="sm" variant="outline" className="text-green-600 border-green-200 hover:bg-green-50 gap-1 text-xs" onClick={() => approveMut.mutate({ id: c.id, approved: true })}><CheckCircle className="w-3.5 h-3.5" />اعتماد</Button>
                          <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50 gap-1 text-xs" onClick={() => approveMut.mutate({ id: c.id, approved: false })}><XCircle className="w-3.5 h-3.5" />رفض</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="all">
          <TabsList><TabsTrigger value="all">جميع الفئات</TabsTrigger>{isManager && <TabsTrigger value="pending">قيد الانتظار ({pending.length})</TabsTrigger>}</TabsList>
          <TabsContent value="all">
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead><tr className="border-b bg-muted/30"><th className="text-right p-3">الاسم بالعربي</th><th className="text-right p-3">الاسم بالإنجليزي</th><th className="text-center p-3">النوع</th><th className="text-center p-3">الحالة</th></tr></thead>
                  <tbody>
                    {(cats as any[]).map((c: any) => {
                      const status = STATUS_LABELS[c.status] ?? STATUS_LABELS.approved;
                      return (
                        <tr key={c.id} className="border-b hover:bg-muted/20">
                          <td className="p-3 font-medium">{c.nameAr}</td>
                          <td className="p-3 text-muted-foreground">{c.nameEn}</td>
                          <td className="p-3 text-center"><Badge variant="outline" className="text-xs">{c.isSystem ? "نظام" : "مخصص"}</Badge></td>
                          <td className="p-3 text-center"><span className={`text-xs px-2 py-0.5 rounded-full ${status.color}`}>{status.label}</span></td>
                        </tr>
                      );
                    })}
                    {(cats as any[]).length === 0 && <tr><td colSpan={4} className="text-center p-8 text-muted-foreground">لا توجد فئات</td></tr>}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent dir="rtl">
            <DialogHeader><DialogTitle>طلب فئة مصروف جديدة</DialogTitle></DialogHeader>
            <p className="text-sm text-muted-foreground">سيتم إرسال الطلب للمدير المالي للاعتماد قبل استخدام الفئة.</p>
            <div className="space-y-3">
              <div><Label className="text-xs">الاسم بالعربي *</Label><Input value={form.nameAr} onChange={e => setForm(f => ({...f, nameAr: e.target.value}))} /></div>
              <div><Label className="text-xs">الاسم بالإنجليزي *</Label><Input value={form.nameEn} onChange={e => setForm(f => ({...f, nameEn: e.target.value}))} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAdd(false)}>إلغاء</Button>
              <Button onClick={() => requestMut.mutate({ nameAr: form.nameAr, nameEn: form.nameEn })} disabled={!form.nameAr || !form.nameEn || requestMut.isPending}>إرسال الطلب</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AccountingLayout>
  );
}
