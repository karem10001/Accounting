import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Plus, Trash2, Eye, BookOpen, Search, Filter, FileDown, Printer } from "lucide-react";
import * as XLSX from "xlsx";
import { useState, useEffect } from "react";
import { toast } from "sonner";

type EntryLine = {
  id: string;
  accountId: number | null;
  descriptionAr: string;
  debitAmount: number;
  creditAmount: number;
  hasVat: boolean;
  vatAmount: number;
  employeeId?: number;
};

const VAT_RATE = 0.15;

export default function JournalEntries() {
  const now = new Date();
  const utils = trpc.useUtils();

  // Form state
  const [entryDate, setEntryDate] = useState(now.toISOString().split("T")[0]);
  const [descriptionAr, setDescriptionAr] = useState("");
  const [reference, setReference] = useState("");
  const [costCenter, setCostCenter] = useState("");
  const [lines, setLines] = useState<EntryLine[]>([
    { id: "1", accountId: null, descriptionAr: "", debitAmount: 0, creditAmount: 0, hasVat: false, vatAmount: 0 },
    { id: "2", accountId: null, descriptionAr: "", debitAmount: 0, creditAmount: 0, hasVat: false, vatAmount: 0 },
  ]);
  const [vatDialogLine, setVatDialogLine] = useState<string | null>(null);

  // Filter state
  const [filterYear, setFilterYear] = useState(now.getFullYear());
  const [filterMonth, setFilterMonth] = useState(now.getMonth() + 1);
  const [viewEntry, setViewEntry] = useState<number | null>(null);

  const { data: accounts } = trpc.accounts.list.useQuery();
  const { data: entriesData, refetch } = trpc.journalEntries.list.useQuery({ fiscalYear: filterYear, fiscalMonth: filterMonth, limit: 50 });
  const { data: entryDetail } = trpc.journalEntries.getById.useQuery({ id: viewEntry! }, { enabled: !!viewEntry });

  const createEntry = trpc.journalEntries.create.useMutation({
    onSuccess: (data) => {
      toast.success(`تم إنشاء القيد ${data.entryNumber} بنجاح`);
      utils.journalEntries.list.invalidate();
      resetForm();
    },
    onError: (err) => toast.error(err.message),
  });

  const resetForm = () => {
    setDescriptionAr("");
    setReference("");
    setCostCenter("");
    setLines([
      { id: "1", accountId: null, descriptionAr: "", debitAmount: 0, creditAmount: 0, hasVat: false, vatAmount: 0 },
      { id: "2", accountId: null, descriptionAr: "", debitAmount: 0, creditAmount: 0, hasVat: false, vatAmount: 0 },
    ]);
  };

  const addLine = () => {
    setLines(prev => [...prev, { id: Date.now().toString(), accountId: null, descriptionAr: "", debitAmount: 0, creditAmount: 0, hasVat: false, vatAmount: 0 }]);
  };

  const removeLine = (id: string) => {
    if (lines.length <= 2) return;
    setLines(prev => prev.filter(l => l.id !== id));
  };

  const updateLine = (id: string, field: keyof EntryLine, value: any) => {
    setLines(prev => prev.map(l => {
      if (l.id !== id) return l;
      const updated = { ...l, [field]: value };
      // Auto-calculate VAT
      if (field === "debitAmount" && updated.hasVat) {
        updated.vatAmount = parseFloat((updated.debitAmount * VAT_RATE).toFixed(2));
      }
      if (field === "creditAmount" && updated.hasVat) {
        updated.vatAmount = parseFloat((updated.creditAmount * VAT_RATE).toFixed(2));
      }
      return updated;
    }));
  };

  const handleVatToggle = (lineId: string, hasVat: boolean) => {
    if (hasVat) {
      setVatDialogLine(lineId);
    } else {
      updateLine(lineId, "hasVat", false);
      updateLine(lineId, "vatAmount", 0);
    }
  };

  const confirmVat = (lineId: string) => {
    const line = lines.find(l => l.id === lineId);
    if (!line) return;
    const base = line.debitAmount || line.creditAmount;
    const vat = parseFloat((base * VAT_RATE).toFixed(2));
    setLines(prev => prev.map(l => l.id === lineId ? { ...l, hasVat: true, vatAmount: vat } : l));
    setVatDialogLine(null);
  };

  const totalDebit = lines.reduce((s, l) => s + l.debitAmount, 0);
  const totalCredit = lines.reduce((s, l) => s + l.creditAmount, 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;

  const handleSubmit = () => {
    if (!descriptionAr) { toast.error("يجب إدخال وصف القيد"); return; }
    if (!isBalanced) { toast.error("القيد غير متوازن - إجمالي المدين يجب أن يساوي إجمالي الدائن"); return; }
    const validLines = lines.filter(l => l.accountId && (l.debitAmount > 0 || l.creditAmount > 0));
    if (validLines.length < 2) { toast.error("يجب إدخال سطرين على الأقل"); return; }

    createEntry.mutate({
      entryDate,
      descriptionAr,
      reference,
      costCenter,
      type: "manual",
      lines: validLines.map(l => ({
        accountId: l.accountId!,
        descriptionAr: l.descriptionAr,
        debitAmount: l.debitAmount,
        creditAmount: l.creditAmount,
        hasVat: l.hasVat,
        vatAmount: l.vatAmount,
        lineOrder: 0,
      })),
    });
  };

  const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">القيود اليومية</h1>
          <Badge variant="outline" className="text-sm">Journal Entries</Badge>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
          {/* Entry Form */}
          <div className="xl:col-span-3">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" />
                  إدخال قيد يومي جديد
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Header fields */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1 block">التاريخ *</Label>
                    <Input type="date" value={entryDate} onChange={e => setEntryDate(e.target.value)} className="text-sm" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1 block">المرجع</Label>
                    <Input value={reference} onChange={e => setReference(e.target.value)} placeholder="رقم الفاتورة أو المرجع" className="text-sm" />
                  </div>
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">الوصف *</Label>
                  <Input value={descriptionAr} onChange={e => setDescriptionAr(e.target.value)} placeholder="وصف القيد اليومي" className="text-sm" />
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">مركز التكلفة</Label>
                  <Select value={costCenter} onValueChange={setCostCenter}>
                    <SelectTrigger className="text-sm">
                      <SelectValue placeholder="اختر مركز التكلفة (اختياري)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="payroll">الرواتب</SelectItem>
                      <SelectItem value="operations">العمليات</SelectItem>
                      <SelectItem value="admin">الإدارة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                {/* Entry Lines Table */}
                <div>
                  <div className="grid grid-cols-12 gap-1 text-xs font-semibold text-muted-foreground mb-2 px-1">
                    <div className="col-span-4">الحساب</div>
                    <div className="col-span-2">الوصف</div>
                    <div className="col-span-2 text-center">مدين</div>
                    <div className="col-span-2 text-center">دائن</div>
                    <div className="col-span-1 text-center">ض.ق.م</div>
                    <div className="col-span-1"></div>
                  </div>

                  <div className="space-y-2">
                    {lines.map((line, idx) => (
                      <div key={line.id} className="grid grid-cols-12 gap-1 items-center">
                        <div className="col-span-4">
                          <Select
                            value={line.accountId?.toString() ?? ""}
                            onValueChange={v => updateLine(line.id, "accountId", parseInt(v))}
                          >
                            <SelectTrigger className="text-xs h-8">
                              <SelectValue placeholder="اختر حساب" />
                            </SelectTrigger>
                            <SelectContent>
                              {accounts?.map(acc => (
                                <SelectItem key={acc.id} value={acc.id.toString()}>
                                  {acc.code} - {acc.nameAr}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="col-span-2">
                          <Input
                            value={line.descriptionAr}
                            onChange={e => updateLine(line.id, "descriptionAr", e.target.value)}
                            placeholder="وصف"
                            className="text-xs h-8"
                          />
                        </div>
                        <div className="col-span-2">
                          <Input
                            type="number"
                            value={line.debitAmount || ""}
                            onChange={e => updateLine(line.id, "debitAmount", parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                            className="text-xs h-8 text-center"
                            min="0"
                            step="0.01"
                          />
                        </div>
                        <div className="col-span-2">
                          <Input
                            type="number"
                            value={line.creditAmount || ""}
                            onChange={e => updateLine(line.id, "creditAmount", parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                            className="text-xs h-8 text-center"
                            min="0"
                            step="0.01"
                          />
                        </div>
                        <div className="col-span-1 flex justify-center">
                          <Switch
                            checked={line.hasVat}
                            onCheckedChange={v => handleVatToggle(line.id, v)}
                            className="scale-75"
                          />
                        </div>
                        <div className="col-span-1 flex justify-center">
                          <button
                            onClick={() => removeLine(line.id)}
                            className="text-muted-foreground hover:text-destructive transition-colors"
                            disabled={lines.length <= 2}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {line.hasVat && line.vatAmount > 0 && (
                          <div className="col-span-12 mr-4 text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">
                            ضريبة القيمة المضافة (15%): {line.vatAmount.toFixed(2)} ريال
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <Button variant="outline" size="sm" onClick={addLine} className="mt-3 text-xs gap-1">
                    <Plus className="w-3 h-3" />
                    إضافة سطر
                  </Button>
                </div>

                <Separator />

                {/* Totals */}
                <div className="bg-muted/30 rounded-lg p-3">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="text-center">
                      <p className="text-muted-foreground text-xs mb-1">إجمالي المدين</p>
                      <p className="font-bold text-blue-600">{totalDebit.toLocaleString("ar-SA", { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-muted-foreground text-xs mb-1">إجمالي الدائن</p>
                      <p className="font-bold text-green-600">{totalCredit.toLocaleString("ar-SA", { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-muted-foreground text-xs mb-1">الفرق</p>
                      <p className={`font-bold ${isBalanced ? "text-primary" : "text-destructive"}`}>
                        {Math.abs(totalDebit - totalCredit).toLocaleString("ar-SA", { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                  {!isBalanced && totalDebit > 0 && (
                    <p className="text-destructive text-xs text-center mt-2">⚠️ القيد غير متوازن</p>
                  )}
                  {isBalanced && totalDebit > 0 && (
                    <p className="text-primary text-xs text-center mt-2">✓ القيد متوازن</p>
                  )}
                </div>

                <Button
                  onClick={handleSubmit}
                  disabled={!isBalanced || createEntry.isPending || totalDebit === 0}
                  className="w-full"
                >
                  {createEntry.isPending ? "جاري الحفظ..." : "ترحيل القيد"}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Entries List */}
          <div className="xl:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">القيود المرحلة</CardTitle>
                <div className="flex gap-2 mt-2">
                  <Select value={filterMonth.toString()} onValueChange={v => setFilterMonth(parseInt(v))}>
                    <SelectTrigger className="text-xs h-8 flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTHS_AR.map((m, i) => (
                        <SelectItem key={i + 1} value={(i + 1).toString()}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filterYear.toString()} onValueChange={v => setFilterYear(parseInt(v))}>
                    <SelectTrigger className="text-xs h-8 w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[2024, 2025, 2026, 2027].map(y => (
                        <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border max-h-[600px] overflow-y-auto">
                  {!entriesData?.entries || entriesData.entries.length === 0 ? (
                    <div className="p-6 text-center text-muted-foreground">
                      <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">لا توجد قيود لهذه الفترة</p>
                    </div>
                  ) : (
                    entriesData.entries.map(entry => (
                      <div key={entry.id} className="p-3 hover:bg-muted/30 transition-colors">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-mono text-primary">{entry.entryNumber}</span>
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-muted-foreground">{new Date(entry.entryDate).toLocaleDateString("ar-SA")}</span>
                            <button
                              onClick={() => setViewEntry(entry.id)}
                              className="text-muted-foreground hover:text-primary transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-foreground truncate">{entry.descriptionAr}</p>
                        <div className="flex justify-between mt-1">
                          <span className="text-xs text-blue-600">م: {parseFloat(String(entry.totalDebit)).toLocaleString("ar-SA")}</span>
                          <span className="text-xs text-green-600">د: {parseFloat(String(entry.totalCredit)).toLocaleString("ar-SA")}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* VAT Confirmation Dialog */}
        <Dialog open={!!vatDialogLine} onOpenChange={() => setVatDialogLine(null)}>
          <DialogContent dir="rtl" className="max-w-sm">
            <DialogHeader>
              <DialogTitle>تأكيد ضريبة القيمة المضافة</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                هل تريد تطبيق ضريبة القيمة المضافة (15%) على هذا المصروف؟
              </p>
              {vatDialogLine && (() => {
                const line = lines.find(l => l.id === vatDialogLine);
                const base = line ? (line.debitAmount || line.creditAmount) : 0;
                const vat = parseFloat((base * VAT_RATE).toFixed(2));
                return (
                  <div className="bg-orange-50 p-3 rounded-lg border border-orange-200">
                    <p className="text-sm"><span className="font-medium">المبلغ الأساسي:</span> {base.toLocaleString("ar-SA")} ريال</p>
                    <p className="text-sm"><span className="font-medium">الضريبة (15%):</span> {vat.toLocaleString("ar-SA")} ريال</p>
                    <p className="text-sm font-bold text-orange-700"><span>الإجمالي:</span> {(base + vat).toLocaleString("ar-SA")} ريال</p>
                  </div>
                );
              })()}
              <div className="flex gap-2">
                <Button onClick={() => confirmVat(vatDialogLine!)} className="flex-1">نعم، تطبيق الضريبة</Button>
                <Button variant="outline" onClick={() => setVatDialogLine(null)} className="flex-1">لا</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Entry Detail Dialog */}
        <Dialog open={!!viewEntry} onOpenChange={() => setViewEntry(null)}>
          <DialogContent dir="rtl" className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>تفاصيل القيد - {entryDetail?.entry?.entryNumber}</DialogTitle>
            </DialogHeader>
            {entryDetail && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div><span className="text-muted-foreground">التاريخ:</span> {new Date(entryDetail.entry.entryDate).toLocaleDateString("ar-SA")}</div>
                  <div><span className="text-muted-foreground">النوع:</span> {entryDetail.entry.type}</div>
                  <div><span className="text-muted-foreground">المرجع:</span> {entryDetail.entry.reference ?? "-"}</div>
                </div>
                <div className="text-sm"><span className="text-muted-foreground">الوصف:</span> {entryDetail.entry.descriptionAr}</div>
                <Separator />
                <table className="w-full text-sm accounting-table">
                  <thead>
                    <tr>
                      <th className="text-right p-2">الحساب</th>
                      <th className="text-right p-2">الوصف</th>
                      <th className="text-center p-2">مدين</th>
                      <th className="text-center p-2">دائن</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entryDetail.lines.map(line => {
                      const acc = accounts?.find(a => a.id === line.accountId);
                      return (
                        <tr key={line.id} className="border-t border-border">
                          <td className="p-2">{acc?.code} - {acc?.nameAr}</td>
                          <td className="p-2 text-muted-foreground text-xs">{line.descriptionAr ?? "-"}</td>
                          <td className="p-2 text-center debit-col">{parseFloat(String(line.debitAmount)) > 0 ? parseFloat(String(line.debitAmount)).toLocaleString("ar-SA", { minimumFractionDigits: 2 }) : "-"}</td>
                          <td className="p-2 text-center credit-col">{parseFloat(String(line.creditAmount)) > 0 ? parseFloat(String(line.creditAmount)).toLocaleString("ar-SA", { minimumFractionDigits: 2 }) : "-"}</td>
                        </tr>
                      );
                    })}
                    <tr className="total-row">
                      <td className="p-2 font-bold" colSpan={2}>الإجمالي</td>
                      <td className="p-2 text-center font-bold debit-col">{parseFloat(String(entryDetail.entry.totalDebit)).toLocaleString("ar-SA", { minimumFractionDigits: 2 })}</td>
                      <td className="p-2 text-center font-bold credit-col">{parseFloat(String(entryDetail.entry.totalCredit)).toLocaleString("ar-SA", { minimumFractionDigits: 2 })}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AccountingLayout>
  );
}
