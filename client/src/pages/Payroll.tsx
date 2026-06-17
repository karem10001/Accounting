import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, FileDown, Printer, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

export default function Payroll() {
  const utils = trpc.useUtils();
  const now = new Date();
  const [fiscalYear, setFiscalYear] = useState(now.getFullYear());
  const [fiscalMonth, setFiscalMonth] = useState(now.getMonth() + 1);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ employeeId: "", basicSalary: "", commissions: "0", allowances: "0", deductions: "0", advanceDeduction: "0", notes: "" });

  const { data: payroll } = trpc.payroll.list.useQuery({ fiscalYear, fiscalMonth });
  const { data: employees } = trpc.employees.list.useQuery();

  const createPayroll = trpc.payroll.create.useMutation({
    onSuccess: () => { toast.success("تم تسجيل الراتب بنجاح"); utils.payroll.list.invalidate(); setShowAdd(false); },
    onError: (e) => toast.error(e.message),
  });

  const totalGross = payroll?.reduce((s, p) => s + parseFloat(String(p.grossSalary)), 0) ?? 0;
  const totalNet = payroll?.reduce((s, p) => s + parseFloat(String(p.netSalary)), 0) ?? 0;

  const exportExcel = () => {
    const data = payroll?.map(p => {
      const emp = employees?.find(e => e.id === p.employeeId);
      return { "الموظف": emp?.nameAr ?? "", "الرقم الوظيفي": emp?.employeeNumber ?? "", "الراتب الأساسي": parseFloat(String(p.basicSalary)), "العمولات": parseFloat(String(p.commissions)), "البدلات": parseFloat(String(p.allowances)), "الإجمالي": parseFloat(String(p.grossSalary)), "الخصومات": parseFloat(String(p.deductions)), "خصم السلفية": parseFloat(String(p.advanceDeduction)), "الصافي": parseFloat(String(p.netSalary)) };
    }) ?? [];
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "الرواتب");
    XLSX.writeFile(wb, `payroll_${fiscalYear}_${fiscalMonth}.xlsx`);
  };

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">كشف الرواتب</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportExcel} className="gap-1 text-xs"><FileDown className="w-3.5 h-3.5" />تصدير</Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1 text-xs no-print"><Printer className="w-3.5 h-3.5" />طباعة</Button>
            <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1"><Plus className="w-4 h-4" />إضافة راتب</Button>
          </div>
        </div>
        <div className="flex gap-3 items-center">
          <Select value={fiscalMonth.toString()} onValueChange={v => setFiscalMonth(parseInt(v))}>
            <SelectTrigger className="w-32 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{MONTHS_AR.map((m, i) => <SelectItem key={i+1} value={(i+1).toString()}>{m}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={fiscalYear.toString()} onValueChange={v => setFiscalYear(parseInt(v))}>
            <SelectTrigger className="w-24 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{[2024,2025,2026,2027].map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent>
          </Select>
          <Badge variant="secondary" className="flex items-center gap-1"><Users className="w-3 h-3" />{payroll?.length ?? 0} موظف</Badge>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[{ label: "إجمالي الرواتب", value: totalGross, color: "text-blue-600" }, { label: "إجمالي الخصومات", value: payroll?.reduce((s,p)=>s+parseFloat(String(p.deductions))+parseFloat(String(p.advanceDeduction)),0)??0, color: "text-red-500" }, { label: "صافي المدفوع", value: totalNet, color: "text-primary" }].map(s => (
            <Card key={s.label}><CardContent className="p-4"><p className="text-xs text-muted-foreground mb-1">{s.label}</p><p className={`text-xl font-bold ${s.color}`}>{s.value.toLocaleString("ar-SA", { minimumFractionDigits: 2 })} ر.س</p></CardContent></Card>
          ))}
        </div>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm accounting-table">
                <thead>
                  <tr>
                    <th className="text-right p-3">الموظف</th>
                    <th className="text-center p-3">الأساسي</th>
                    <th className="text-center p-3">العمولات</th>
                    <th className="text-center p-3">البدلات</th>
                    <th className="text-center p-3">الإجمالي</th>
                    <th className="text-center p-3">الخصومات</th>
                    <th className="text-center p-3">خصم سلفية</th>
                    <th className="text-center p-3 text-primary">الصافي</th>
                  </tr>
                </thead>
                <tbody>
                  {!payroll || payroll.length === 0 ? (
                    <tr><td colSpan={8} className="text-center p-8 text-muted-foreground">لا توجد رواتب لهذه الفترة</td></tr>
                  ) : payroll.map(p => {
                    const emp = employees?.find(e => e.id === p.employeeId);
                    return (
                      <tr key={p.id} className="border-t border-border hover:bg-muted/20">
                        <td className="p-3"><p className="font-medium">{emp?.nameAr}</p><p className="text-xs text-muted-foreground">{emp?.employeeNumber}</p></td>
                        <td className="p-3 text-center">{parseFloat(String(p.basicSalary)).toLocaleString("ar-SA")}</td>
                        <td className="p-3 text-center">{parseFloat(String(p.commissions)).toLocaleString("ar-SA")}</td>
                        <td className="p-3 text-center">{parseFloat(String(p.allowances)).toLocaleString("ar-SA")}</td>
                        <td className="p-3 text-center font-semibold">{parseFloat(String(p.grossSalary)).toLocaleString("ar-SA")}</td>
                        <td className="p-3 text-center text-red-500">{parseFloat(String(p.deductions)).toLocaleString("ar-SA")}</td>
                        <td className="p-3 text-center text-orange-500">{parseFloat(String(p.advanceDeduction)).toLocaleString("ar-SA")}</td>
                        <td className="p-3 text-center font-bold text-primary">{parseFloat(String(p.netSalary)).toLocaleString("ar-SA")}</td>
                      </tr>
                    );
                  })}
                  {payroll && payroll.length > 0 && (
                    <tr className="total-row">
                      <td className="p-3 font-bold">الإجمالي</td>
                      <td className="p-3 text-center font-bold">{payroll.reduce((s,p)=>s+parseFloat(String(p.basicSalary)),0).toLocaleString("ar-SA")}</td>
                      <td className="p-3 text-center font-bold">{payroll.reduce((s,p)=>s+parseFloat(String(p.commissions)),0).toLocaleString("ar-SA")}</td>
                      <td className="p-3 text-center font-bold">{payroll.reduce((s,p)=>s+parseFloat(String(p.allowances)),0).toLocaleString("ar-SA")}</td>
                      <td className="p-3 text-center font-bold">{totalGross.toLocaleString("ar-SA")}</td>
                      <td className="p-3 text-center font-bold text-red-500">{payroll.reduce((s,p)=>s+parseFloat(String(p.deductions)),0).toLocaleString("ar-SA")}</td>
                      <td className="p-3 text-center font-bold text-orange-500">{payroll.reduce((s,p)=>s+parseFloat(String(p.advanceDeduction)),0).toLocaleString("ar-SA")}</td>
                      <td className="p-3 text-center font-bold text-primary">{totalNet.toLocaleString("ar-SA")}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent dir="rtl" className="max-w-md">
            <DialogHeader><DialogTitle>إضافة راتب - {MONTHS_AR[fiscalMonth-1]} {fiscalYear}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">الموظف *</Label>
                <Select value={form.employeeId} onValueChange={v => { const emp = employees?.find(e => e.id === parseInt(v)); setForm(p => ({ ...p, employeeId: v, basicSalary: emp ? String(emp.basicSalary) : "" })); }}>
                  <SelectTrigger className="text-sm"><SelectValue placeholder="اختر الموظف" /></SelectTrigger>
                  <SelectContent>{employees?.map(e => <SelectItem key={e.id} value={e.id.toString()}>{e.nameAr} - {e.employeeNumber}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[{ key: "basicSalary", label: "الراتب الأساسي *" }, { key: "commissions", label: "العمولات" }, { key: "allowances", label: "البدلات" }, { key: "deductions", label: "الخصومات" }, { key: "advanceDeduction", label: "خصم السلفية" }].map(f => (
                  <div key={f.key}><Label className="text-xs text-muted-foreground mb-1 block">{f.label}</Label><Input type="number" value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} className="text-sm" min="0" step="0.01" /></div>
                ))}
              </div>
              {form.basicSalary && (
                <div className="bg-primary/5 p-3 rounded-lg text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">الإجمالي:</span><span className="font-semibold">{(parseFloat(form.basicSalary||"0")+parseFloat(form.commissions||"0")+parseFloat(form.allowances||"0")).toLocaleString("ar-SA")} ر.س</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">الصافي:</span><span className="font-bold text-primary">{(parseFloat(form.basicSalary||"0")+parseFloat(form.commissions||"0")+parseFloat(form.allowances||"0")-parseFloat(form.deductions||"0")-parseFloat(form.advanceDeduction||"0")).toLocaleString("ar-SA")} ر.س</span></div>
                </div>
              )}
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => { if (!form.employeeId || !form.basicSalary) { toast.error("يرجى ملء الحقول المطلوبة"); return; } createPayroll.mutate({ employeeId: parseInt(form.employeeId), fiscalYear, fiscalMonth, basicSalary: parseFloat(form.basicSalary), commissions: parseFloat(form.commissions||"0"), allowances: parseFloat(form.allowances||"0"), deductions: parseFloat(form.deductions||"0"), advanceDeduction: parseFloat(form.advanceDeduction||"0"), notes: form.notes }); }} disabled={createPayroll.isPending}>حفظ</Button>
                <Button variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>إلغاء</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AccountingLayout>
  );
}
