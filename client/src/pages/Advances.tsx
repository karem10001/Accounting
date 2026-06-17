import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Plus, AlertTriangle, CheckCircle2, Clock, FileDown, Printer } from "lucide-react";
import * as XLSX from "xlsx";
import { useState } from "react";
import { toast } from "sonner";

const STATUS_MAP: Record<string, { label: string; class: string }> = {
  open: { label: "مفتوحة", class: "status-open" },
  partial: { label: "جزئية", class: "status-partial" },
  closed: { label: "مغلقة", class: "status-closed" },
};

export default function Advances() {
  const utils = trpc.useUtils();
  const [showAdd, setShowAdd] = useState(false);
  const [showPayment, setShowPayment] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [form, setForm] = useState({ employeeId: "", amount: "", issueDate: new Date().toISOString().split("T")[0], dueDate: "", recoveryType: "lump_sum", installmentAmount: "", installmentMonths: "", notes: "" });
  const [paymentForm, setPaymentForm] = useState({ amount: "", paymentDate: new Date().toISOString().split("T")[0], notes: "" });

  const { data: advances } = trpc.advances.listWithEmployees.useQuery();
  const { data: employees } = trpc.employees.list.useQuery();

  const createAdvance = trpc.advances.create.useMutation({
    onSuccess: () => { toast.success("تم إنشاء السلفية بنجاح"); utils.advances.listWithEmployees.invalidate(); setShowAdd(false); },
    onError: (e) => toast.error(e.message),
  });
  const recordPayment = trpc.advances.recordPayment.useMutation({
    onSuccess: () => { toast.success("تم تسجيل الدفعة بنجاح"); utils.advances.listWithEmployees.invalidate(); setShowPayment(null); },
    onError: (e) => toast.error(e.message),
  });

  const filtered = advances?.filter(a => filterStatus === "all" || a.advance.status === filterStatus) ?? [];
  const totalOpen = advances?.filter(a => a.advance.status !== "closed").reduce((s, a) => s + parseFloat(String(a.advance.remainingAmount)), 0) ?? 0;

  const exportExcel = () => {
    const rows = filtered.map(({ advance, employee }) => ({
      "رقم الموظف": employee.employeeNumber,
      "اسم الموظف": employee.nameAr,
      "المبلغ الأصلي": parseFloat(String(advance.amount)),
      "المتبقي": parseFloat(String(advance.remainingAmount)),
      "تاريخ الإصدار": advance.issueDate,
      "تاريخ الاستحقاق": advance.dueDate,
      "نوع الاسترداد": advance.recoveryType === "installments" ? "أقساط" : "دفعة واحدة",
      "الحالة": STATUS_MAP[advance.status]?.label ?? advance.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "السلفيات");
    XLSX.writeFile(wb, `advances_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">إدارة السلفيات</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportExcel} className="gap-1 text-xs"><FileDown className="w-3.5 h-3.5" />تصدير Excel</Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1 text-xs"><Printer className="w-3.5 h-3.5" />طباعة</Button>
            <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1">
              <Plus className="w-4 h-4" />سلفية جديدة
            </Button>
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "إجمالي المفتوحة", value: advances?.filter(a => a.advance.status === "open").length ?? 0, color: "text-blue-600", icon: <Clock className="w-5 h-5" /> },
            { label: "جزئية السداد", value: advances?.filter(a => a.advance.status === "partial").length ?? 0, color: "text-orange-600", icon: <AlertTriangle className="w-5 h-5" /> },
            { label: "إجمالي المتبقي (ر.س)", value: totalOpen.toLocaleString("ar-SA", { minimumFractionDigits: 2 }), color: "text-destructive", icon: <CheckCircle2 className="w-5 h-5" /> },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={s.color}>{s.icon}</div>
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filter */}
        <div className="flex gap-2">
          {["all", "open", "partial", "closed"].map(s => (
            <Button key={s} variant={filterStatus === s ? "default" : "outline"} size="sm" onClick={() => setFilterStatus(s)} className="text-xs">
              {s === "all" ? "الكل" : STATUS_MAP[s]?.label}
            </Button>
          ))}
        </div>

        {/* List */}
        <div className="space-y-3">
          {filtered.map(({ advance, employee }) => {
            const total = parseFloat(String(advance.amount));
            const remaining = parseFloat(String(advance.remainingAmount));
            const paid = total - remaining;
            const progress = total > 0 ? (paid / total) * 100 : 0;
            const dueDate = new Date(advance.dueDate);
            const isOverdue = dueDate < new Date() && advance.status !== "closed";

            return (
              <Card key={advance.id} className={`border-r-4 ${isOverdue ? "border-r-destructive" : advance.status === "closed" ? "border-r-green-400" : "border-r-orange-400"}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-foreground">{employee.nameAr}</h3>
                      <p className="text-xs text-muted-foreground">{employee.employeeNumber} • {employee.department ?? ""}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {isOverdue && <Badge variant="destructive" className="text-xs">متأخرة</Badge>}
                      <Badge className={`text-xs ${STATUS_MAP[advance.status]?.class}`}>{STATUS_MAP[advance.status]?.label}</Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-sm mb-3">
                    <div><p className="text-xs text-muted-foreground">المبلغ الأصلي</p><p className="font-semibold">{total.toLocaleString("ar-SA")} ر.س</p></div>
                    <div><p className="text-xs text-muted-foreground">المتبقي</p><p className="font-semibold text-orange-600">{remaining.toLocaleString("ar-SA")} ر.س</p></div>
                    <div><p className="text-xs text-muted-foreground">تاريخ الاستحقاق</p><p className={`font-semibold text-xs ${isOverdue ? "text-destructive" : ""}`}>{dueDate.toLocaleDateString("ar-SA")}</p></div>
                  </div>

                  <Progress value={progress} className="h-2 mb-3" />

                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">{advance.recoveryType === "installments" ? `أقساط شهرية: ${parseFloat(String(advance.installmentAmount ?? 0)).toLocaleString("ar-SA")} ر.س` : "دفعة واحدة"}</p>
                    {advance.status !== "closed" && (
                      <Button size="sm" variant="outline" onClick={() => setShowPayment(advance.id)} className="text-xs h-7">
                        تسجيل دفعة
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Add Dialog */}
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent dir="rtl" className="max-w-md">
            <DialogHeader><DialogTitle>إنشاء سلفية جديدة</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">الموظف *</Label>
                <Select value={form.employeeId} onValueChange={v => setForm(p => ({ ...p, employeeId: v }))}>
                  <SelectTrigger className="text-sm"><SelectValue placeholder="اختر الموظف" /></SelectTrigger>
                  <SelectContent>{employees?.map(e => <SelectItem key={e.id} value={e.id.toString()}>{e.nameAr}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs text-muted-foreground mb-1 block">المبلغ *</Label><Input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} className="text-sm" /></div>
                <div><Label className="text-xs text-muted-foreground mb-1 block">تاريخ الإصدار</Label><Input type="date" value={form.issueDate} onChange={e => setForm(p => ({ ...p, issueDate: e.target.value }))} className="text-sm" /></div>
                <div><Label className="text-xs text-muted-foreground mb-1 block">تاريخ الاستحقاق *</Label><Input type="date" value={form.dueDate} onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))} className="text-sm" /></div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">نوع الاسترداد</Label>
                  <Select value={form.recoveryType} onValueChange={v => setForm(p => ({ ...p, recoveryType: v }))}>
                    <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="lump_sum">دفعة واحدة</SelectItem>
                      <SelectItem value="installments">أقساط شهرية</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {form.recoveryType === "installments" && (
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs text-muted-foreground mb-1 block">قيمة القسط</Label><Input type="number" value={form.installmentAmount} onChange={e => setForm(p => ({ ...p, installmentAmount: e.target.value }))} className="text-sm" /></div>
                  <div><Label className="text-xs text-muted-foreground mb-1 block">عدد الأشهر</Label><Input type="number" value={form.installmentMonths} onChange={e => setForm(p => ({ ...p, installmentMonths: e.target.value }))} className="text-sm" /></div>
                </div>
              )}
              <div><Label className="text-xs text-muted-foreground mb-1 block">ملاحظات</Label><Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="text-sm" /></div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => {
                  if (!form.employeeId || !form.amount || !form.dueDate) { toast.error("يرجى ملء الحقول المطلوبة"); return; }
                  createAdvance.mutate({ employeeId: parseInt(form.employeeId), amount: parseFloat(form.amount), issueDate: form.issueDate, dueDate: form.dueDate, recoveryType: form.recoveryType as any, installmentAmount: form.installmentAmount ? parseFloat(form.installmentAmount) : undefined, installmentMonths: form.installmentMonths ? parseInt(form.installmentMonths) : undefined, notes: form.notes });
                }} disabled={createAdvance.isPending}>حفظ</Button>
                <Button variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>إلغاء</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Payment Dialog */}
        <Dialog open={!!showPayment} onOpenChange={() => setShowPayment(null)}>
          <DialogContent dir="rtl" className="max-w-sm">
            <DialogHeader><DialogTitle>تسجيل دفعة سداد</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label className="text-xs text-muted-foreground mb-1 block">المبلغ *</Label><Input type="number" value={paymentForm.amount} onChange={e => setPaymentForm(p => ({ ...p, amount: e.target.value }))} className="text-sm" /></div>
              <div><Label className="text-xs text-muted-foreground mb-1 block">تاريخ الدفع</Label><Input type="date" value={paymentForm.paymentDate} onChange={e => setPaymentForm(p => ({ ...p, paymentDate: e.target.value }))} className="text-sm" /></div>
              <div><Label className="text-xs text-muted-foreground mb-1 block">ملاحظات</Label><Input value={paymentForm.notes} onChange={e => setPaymentForm(p => ({ ...p, notes: e.target.value }))} className="text-sm" /></div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => {
                  if (!paymentForm.amount) { toast.error("يرجى إدخال المبلغ"); return; }
                  recordPayment.mutate({ advanceId: showPayment!, amount: parseFloat(paymentForm.amount), paymentDate: paymentForm.paymentDate, notes: paymentForm.notes });
                }} disabled={recordPayment.isPending}>تسجيل الدفعة</Button>
                <Button variant="outline" className="flex-1" onClick={() => setShowPayment(null)}>إلغاء</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AccountingLayout>
  );
}
