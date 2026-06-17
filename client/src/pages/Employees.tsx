import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Edit, Users, FileDown } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

export default function Employees() {
  const utils = trpc.useUtils();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editEmployee, setEditEmployee] = useState<any>(null);
  const [form, setForm] = useState({ nameAr: "", nameEn: "", employeeNumber: "", department: "", position: "", basicSalary: "", phone: "", email: "", hireDate: "", bankAccount: "", notes: "" });

  const { data: employees } = trpc.employees.list.useQuery();
  const createEmployee = trpc.employees.create.useMutation({
    onSuccess: () => { toast.success("تم إضافة الموظف بنجاح"); utils.employees.list.invalidate(); setShowAdd(false); resetForm(); },
    onError: (e) => toast.error(e.message),
  });
  const updateEmployee = trpc.employees.update.useMutation({
    onSuccess: () => { toast.success("تم تحديث بيانات الموظف"); utils.employees.list.invalidate(); setEditEmployee(null); },
    onError: (e) => toast.error(e.message),
  });

  const resetForm = () => setForm({ nameAr: "", nameEn: "", employeeNumber: "", department: "", position: "", basicSalary: "", phone: "", email: "", hireDate: "", bankAccount: "", notes: "" });

  const filtered = employees?.filter(e => e.nameAr.includes(search) || e.employeeNumber.includes(search) || (e.department ?? "").includes(search)) ?? [];

  const exportExcel = () => {
    const data = filtered.map(e => ({
      "رقم الموظف": e.employeeNumber,
      "الاسم": e.nameAr,
      "القسم": e.department ?? "",
      "المسمى الوظيفي": e.position ?? "",
      "الراتب الأساسي": parseFloat(String(e.basicSalary)),
      "تاريخ التعيين": e.hireDate ? new Date(e.hireDate).toLocaleDateString("ar-SA") : "",
      "الحالة": e.isActive ? "نشط" : "غير نشط",
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "الموظفون");
    XLSX.writeFile(wb, "employees.xlsx");
  };

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">إدارة الموظفين</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportExcel} className="gap-1 text-xs">
              <FileDown className="w-3.5 h-3.5" />تصدير Excel
            </Button>
            <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1">
              <Plus className="w-4 h-4" />إضافة موظف
            </Button>
          </div>
        </div>

        <div className="flex gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث بالاسم أو الرقم الوظيفي..." className="pr-9 text-sm" />
          </div>
          <Badge variant="secondary" className="flex items-center gap-1">
            <Users className="w-3 h-3" />{filtered.length} موظف
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(emp => (
            <Card key={emp.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                    <span className="text-primary font-bold text-sm">{emp.nameAr[0]}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={emp.isActive ? "default" : "secondary"} className="text-xs">
                      {emp.isActive ? "نشط" : "غير نشط"}
                    </Badge>
                    <button onClick={() => { setEditEmployee(emp); setForm({ nameAr: emp.nameAr, nameEn: emp.nameEn ?? "", employeeNumber: emp.employeeNumber, department: emp.department ?? "", position: emp.position ?? "", basicSalary: String(emp.basicSalary), phone: emp.phone ?? "", email: emp.email ?? "", hireDate: emp.hireDate ? new Date(emp.hireDate).toISOString().split("T")[0] : "", bankAccount: emp.bankAccount ?? "", notes: emp.notes ?? "" }); }} className="text-muted-foreground hover:text-primary">
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="font-semibold text-foreground">{emp.nameAr}</h3>
                <p className="text-xs text-muted-foreground">{emp.nameEn}</p>
                <div className="mt-3 space-y-1 text-xs">
                  <div className="flex justify-between"><span className="text-muted-foreground">الرقم الوظيفي:</span><span className="font-mono">{emp.employeeNumber}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">القسم:</span><span>{emp.department ?? "-"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">الراتب:</span><span className="font-semibold text-primary">{parseFloat(String(emp.basicSalary)).toLocaleString("ar-SA")} ر.س</span></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Add/Edit Dialog */}
        <Dialog open={showAdd || !!editEmployee} onOpenChange={() => { setShowAdd(false); setEditEmployee(null); resetForm(); }}>
          <DialogContent dir="rtl" className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editEmployee ? "تعديل بيانات الموظف" : "إضافة موظف جديد"}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "nameAr", label: "الاسم بالعربي *", type: "text" },
                { key: "nameEn", label: "الاسم بالإنجليزي", type: "text" },
                { key: "employeeNumber", label: "الرقم الوظيفي *", type: "text" },
                { key: "department", label: "القسم", type: "text" },
                { key: "position", label: "المسمى الوظيفي", type: "text" },
                { key: "basicSalary", label: "الراتب الأساسي *", type: "number" },
                { key: "phone", label: "الهاتف", type: "text" },
                { key: "email", label: "البريد الإلكتروني", type: "email" },
                { key: "hireDate", label: "تاريخ التعيين", type: "date" },
                { key: "bankAccount", label: "رقم الحساب البنكي", type: "text" },
              ].map(f => (
                <div key={f.key}>
                  <Label className="text-xs text-muted-foreground mb-1 block">{f.label}</Label>
                  <Input type={f.type} value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} className="text-sm" />
                </div>
              ))}
              <div className="col-span-2">
                <Label className="text-xs text-muted-foreground mb-1 block">ملاحظات</Label>
                <Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="text-sm" />
              </div>
            </div>
            <div className="flex gap-2 mt-2">
              <Button
                className="flex-1"
                onClick={() => {
                  if (!form.nameAr || !form.employeeNumber || !form.basicSalary) { toast.error("يرجى ملء الحقول المطلوبة"); return; }
                  if (editEmployee) {
                    updateEmployee.mutate({ id: editEmployee.id, ...form, basicSalary: parseFloat(form.basicSalary) });
                  } else {
                    createEmployee.mutate({ ...form, basicSalary: parseFloat(form.basicSalary) });
                  }
                }}
                disabled={createEmployee.isPending || updateEmployee.isPending}
              >
                {editEmployee ? "حفظ التعديلات" : "إضافة الموظف"}
              </Button>
              <Button variant="outline" className="flex-1" onClick={() => { setShowAdd(false); setEditEmployee(null); resetForm(); }}>إلغاء</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AccountingLayout>
  );
}
