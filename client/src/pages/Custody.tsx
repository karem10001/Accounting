import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const STATUS_MAP: Record<string, { label: string; class: string }> = {
  open: { label: "مفتوحة", class: "status-open" },
  partial: { label: "جزئية", class: "status-partial" },
  closed: { label: "مغلقة", class: "status-closed" },
};

export default function Custody() {
  const utils = trpc.useUtils();
  const [showAdd, setShowAdd] = useState(false);
  const [showReturn, setShowReturn] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [form, setForm] = useState({ employeeId: "", descriptionAr: "", amount: "", issueDate: new Date().toISOString().split("T")[0], dueDate: "", notes: "" });
  const [returnForm, setReturnForm] = useState({ amount: "", returnDate: new Date().toISOString().split("T")[0], notes: "" });

  const { data: custodies } = trpc.custody.listWithEmployees.useQuery();
  const { data: employees } = trpc.employees.list.useQuery();

  const createCustody = trpc.custody.create.useMutation({
    onSuccess: () => { toast.success("تم إنشاء العهدة بنجاح"); utils.custody.listWithEmployees.invalidate(); setShowAdd(false); },
    onError: (e) => toast.error(e.message),
  });
  const recordReturn = trpc.custody.recordReturn.useMutation({
    onSuccess: () => { toast.success("تم تسجيل الاسترداد بنجاح"); utils.custody.listWithEmployees.invalidate(); setShowReturn(null); },
    onError: (e) => toast.error(e.message),
  });

  const filtered = (custodies as any[] ?? []).filter((c: any) => filterStatus === "all" || c.custody.status === filterStatus);
  const totalOpen = (custodies as any[] ?? []).filter((c: any) => c.custody.status !== "closed").reduce((s: number, c: any) => s + parseFloat(String(c.custody.remainingAmount)), 0);

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">إدارة العهدة</h1>
          <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1"><Plus className="w-4 h-4" />عهدة جديدة</Button>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "إجمالي العهد المفتوحة", value: custodies?.filter(c => c.custody.status === "open").length ?? 0, color: "text-blue-600" },
            { label: "جزئية الاسترداد", value: custodies?.filter(c => c.custody.status === "partial").length ?? 0, color: "text-orange-600" },
            { label: "إجمالي المتبقي (ر.س)", value: totalOpen.toLocaleString("ar-SA", { minimumFractionDigits: 2 }), color: "text-destructive" },
          ].map(s => (
            <Card key={s.label}><CardContent className="p-4"><p className="text-xs text-muted-foreground mb-1">{s.label}</p><p className={`text-xl font-bold ${s.color}`}>{s.value}</p></CardContent></Card>
          ))}
        </div>
        <div className="flex gap-2">
          {["all", "open", "partial", "closed"].map(s => (
            <Button key={s} variant={filterStatus === s ? "default" : "outline"} size="sm" onClick={() => setFilterStatus(s)} className="text-xs">
              {s === "all" ? "الكل" : STATUS_MAP[s]?.label}
            </Button>
          ))}
        </div>
        <div className="space-y-3">
          {filtered.map(({ custody, employee }: any) => {
            const total = parseFloat(String(custody.amount));
            const remaining = parseFloat(String(custody.remainingAmount));
            const progress = total > 0 ? ((total - remaining) / total) * 100 : 0;
            return (
              <Card key={custody.id} className={`border-r-4 ${custody.status === "closed" ? "border-r-green-400" : "border-r-blue-400"}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold">{employee.nameAr}</h3>
                      <p className="text-xs text-muted-foreground">{employee.employeeNumber}</p>
                    </div>
                    <Badge className={`text-xs ${STATUS_MAP[custody.status]?.class}`}>{STATUS_MAP[custody.status]?.label}</Badge>
                  </div>
                  <p className="text-sm text-foreground mb-2">{custody.description}</p>
                  <div className="grid grid-cols-3 gap-3 text-sm mb-2">
                    <div><p className="text-xs text-muted-foreground">المبلغ</p><p className="font-semibold">{total.toLocaleString("ar-SA")} ر.س</p></div>
                    <div><p className="text-xs text-muted-foreground">المتبقي</p><p className="font-semibold text-orange-600">{remaining.toLocaleString("ar-SA")} ر.س</p></div>
                    <div><p className="text-xs text-muted-foreground">الاستحقاق</p><p className="text-xs">{custody.dueDate ? new Date(custody.dueDate).toLocaleDateString("ar-SA") : "-"}</p></div>
                  </div>
                  <Progress value={progress} className="h-1.5 mb-2" />
                  {custody.status !== "closed" && (
                    <Button size="sm" variant="outline" onClick={() => setShowReturn(custody.id)} className="text-xs h-7">تسجيل استرداد</Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent dir="rtl" className="max-w-md">
            <DialogHeader><DialogTitle>إنشاء عهدة جديدة</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">الموظف *</Label>
                <Select value={form.employeeId} onValueChange={v => setForm(p => ({ ...p, employeeId: v }))}>
                  <SelectTrigger className="text-sm"><SelectValue placeholder="اختر الموظف" /></SelectTrigger>
                  <SelectContent>{employees?.map(e => <SelectItem key={e.id} value={e.id.toString()}>{e.nameAr}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs text-muted-foreground mb-1 block">الوصف *</Label><Input value={form.descriptionAr} onChange={e => setForm(p => ({ ...p, descriptionAr: e.target.value }))} className="text-sm" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs text-muted-foreground mb-1 block">المبلغ *</Label><Input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} className="text-sm" /></div>
                <div><Label className="text-xs text-muted-foreground mb-1 block">تاريخ الإصدار</Label><Input type="date" value={form.issueDate} onChange={e => setForm(p => ({ ...p, issueDate: e.target.value }))} className="text-sm" /></div>
                <div><Label className="text-xs text-muted-foreground mb-1 block">تاريخ الاستحقاق</Label><Input type="date" value={form.dueDate} onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))} className="text-sm" /></div>
              </div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => { if (!form.employeeId || !form.descriptionAr || !form.amount) { toast.error("يرجى ملء الحقول المطلوبة"); return; } createCustody.mutate({ employeeId: parseInt(form.employeeId), descriptionAr: form.descriptionAr, amount: parseFloat(form.amount), issueDate: form.issueDate, dueDate: form.dueDate || undefined, notes: form.notes }); }} disabled={createCustody.isPending}>حفظ</Button>
                <Button variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>إلغاء</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!showReturn} onOpenChange={() => setShowReturn(null)}>
          <DialogContent dir="rtl" className="max-w-sm">
            <DialogHeader><DialogTitle>تسجيل استرداد عهدة</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label className="text-xs text-muted-foreground mb-1 block">المبلغ *</Label><Input type="number" value={returnForm.amount} onChange={e => setReturnForm(p => ({ ...p, amount: e.target.value }))} className="text-sm" /></div>
              <div><Label className="text-xs text-muted-foreground mb-1 block">تاريخ الاسترداد</Label><Input type="date" value={returnForm.returnDate} onChange={e => setReturnForm(p => ({ ...p, returnDate: e.target.value }))} className="text-sm" /></div>
              <div><Label className="text-xs text-muted-foreground mb-1 block">ملاحظات</Label><Input value={returnForm.notes} onChange={e => setReturnForm(p => ({ ...p, notes: e.target.value }))} className="text-sm" /></div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => { if (!returnForm.amount) { toast.error("يرجى إدخال المبلغ"); return; } recordReturn.mutate({ custodyId: showReturn!, amount: parseFloat(returnForm.amount), returnDate: returnForm.returnDate, notes: returnForm.notes }); }} disabled={recordReturn.isPending}>تسجيل</Button>
                <Button variant="outline" className="flex-1" onClick={() => setShowReturn(null)}>إلغاء</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AccountingLayout>
  );
}
