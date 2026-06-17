import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Plus, Trash2, LogOut, Bell, BarChart2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Link } from "wouter";

type LineItem = { type: "income" | "expense"; description: string; amount: string };

export default function CashierInterface() {
  const { user, isAuthenticated, logout } = useAuth();
  const utils = trpc.useUtils();
  const [lines, setLines] = useState<LineItem[]>([{ type: "income", description: "", amount: "" }]);
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const { data: accounts } = trpc.accounts.listAll.useQuery(undefined, { enabled: isAuthenticated });
  const { data: notifications } = trpc.notifications.list.useQuery(undefined, { enabled: isAuthenticated });
  const createMut = trpc.journalEntries.create.useMutation({
    onSuccess: () => { toast.success("✓ تم ترحيل المعاملة بنجاح"); setLines([{ type: "income", description: "", amount: "" }]); setNote(""); setSubmitted(true); setTimeout(() => setSubmitted(false), 3000); utils.notifications.list.invalidate(); },
    onError: e => toast.error("خطأ: " + e.message)
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl" style={{ background: "linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 100%)" }}>
        <div className="text-center p-10 rounded-2xl" style={{ background: "rgba(255,255,255,0.97)", maxWidth: 380, width: "100%", boxShadow: "0 25px 60px rgba(0,0,0,0.4)" }}>
          <img src="/manus-storage/PHOTO-2026-04-27-16-00-082_954f420d.jpg" alt="IHC" className="h-12 object-contain mx-auto mb-6" />
          <h2 className="text-xl font-bold text-gray-900 mb-1">نظام أمين الصندوق</h2>
          <p className="text-gray-500 text-sm mb-6">شركة إنتيليكشوال هارموني القابضة</p>
          <Button className="w-full h-11" style={{ background: "linear-gradient(135deg, #1a4a2e, #2d7a4f)" }} onClick={() => window.location.href = getLoginUrl()}>تسجيل الدخول</Button>
        </div>
      </div>
    );
  }

  const cashAccounts = (accounts as any[] ?? []).filter((a: any) => a.subType === "cash" || a.subType === "petty_cash");
  const incomeAccounts = (accounts as any[] ?? []).filter((a: any) => a.type === "revenue");
  const expenseAccounts = (accounts as any[] ?? []).filter((a: any) => a.type === "expense");
  const unread = (notifications as any[] ?? []).filter((n: any) => !n.isRead).length;

  const addLine = () => setLines(l => [...l, { type: "income", description: "", amount: "" }]);
  const removeLine = (i: number) => setLines(l => l.filter((_, idx) => idx !== i));
  const updateLine = (i: number, field: keyof LineItem, value: string) => setLines(l => l.map((line, idx) => idx === i ? { ...line, [field]: value } : line));

  const handleSubmit = () => {
    const validLines = lines.filter(l => l.description && l.amount && parseFloat(l.amount) > 0);
    if (validLines.length === 0) { toast.error("يرجى إدخال معاملة واحدة على الأقل"); return; }
    const totalIncome = validLines.filter(l => l.type === "income").reduce((s, l) => s + parseFloat(l.amount), 0);
    const totalExpense = validLines.filter(l => l.type === "expense").reduce((s, l) => s + parseFloat(l.amount), 0);
    const cashAcc = cashAccounts[0];
    if (!cashAcc) { toast.error("لا يوجد حساب نقدية"); return; }
    const incomeAcc = incomeAccounts[0];
    const expenseAcc = expenseAccounts[0];
    const entryLines = [];
    if (totalIncome > 0 && incomeAcc) {
      entryLines.push({ accountId: cashAcc.id, debitAmount: totalIncome, creditAmount: 0, description: "إيرادات نقدية", hasVat: false, vatAmount: 0, lineOrder: 0 });
      entryLines.push({ accountId: incomeAcc.id, debitAmount: 0, creditAmount: totalIncome, description: "إيرادات", hasVat: false, vatAmount: 0, lineOrder: 1 });
    }
    if (totalExpense > 0 && expenseAcc) {
      entryLines.push({ accountId: expenseAcc.id, debitAmount: totalExpense, creditAmount: 0, description: "مصروفات", hasVat: false, vatAmount: 0, lineOrder: 2 });
      entryLines.push({ accountId: cashAcc.id, debitAmount: 0, creditAmount: totalExpense, description: "دفع نقدي", hasVat: false, vatAmount: 0, lineOrder: 3 });
    }
    const now = new Date();
    createMut.mutate({
      entryDate: now.toISOString().split("T")[0],
      descriptionAr: note || validLines.map(l => l.description).join(" - "),
      descriptionEn: note || "Cashier transaction",
      type: "manual",
      lines: entryLines,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-background" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4" style={{ background: "linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 100%)", boxShadow: "0 2px 12px rgba(0,0,0,0.2)" }}>
        <div className="flex items-center gap-3">
          <img src="/manus-storage/PHOTO-2026-04-27-16-00-082_954f420d.jpg" alt="IHC" className="h-8 object-contain" style={{ filter: "brightness(0) invert(1)" }} />
          <div>
            <h1 className="text-white font-bold text-sm">نظام أمين الصندوق</h1>
            <p className="text-white/50 text-xs">إنتيليكشوال هارموني القابضة</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {unread > 0 && <Badge variant="destructive" className="text-xs">{unread} إشعار</Badge>}
          <Link href="/cashier/balance">
            <Button variant="ghost" size="sm" className="text-white/80 hover:text-white gap-1 text-xs"><BarChart2 className="w-3.5 h-3.5" />ملخص الرصيد</Button>
          </Link>
          <Button variant="ghost" size="sm" onClick={logout} className="text-white/80 hover:text-white gap-1 text-xs"><LogOut className="w-3.5 h-3.5" />خروج</Button>
        </div>
      </div>

      <div className="max-w-lg mx-auto p-4 space-y-4 mt-4">
        {submitted && (
          <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
            <CheckCircle className="w-6 h-6 text-green-600" />
            <p className="text-green-700 font-medium">تم ترحيل المعاملة بنجاح!</p>
          </div>
        )}

        <Card className="shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">تسجيل معاملة مالية</CardTitle>
            <p className="text-xs text-muted-foreground">أدخل تفاصيل المعاملة المالية</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {lines.map((line, i) => (
              <div key={i} className="p-3 border rounded-lg space-y-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">معاملة {i + 1}</Label>
                  {lines.length > 1 && <Button variant="ghost" size="sm" onClick={() => removeLine(i)} className="text-destructive h-7 w-7 p-0"><Trash2 className="w-3.5 h-3.5" /></Button>}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs text-muted-foreground">النوع</Label>
                    <Select value={line.type} onValueChange={v => updateLine(i, "type", v)}>
                      <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="income">💰 إيراد</SelectItem>
                        <SelectItem value="expense">💸 مصروف</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">المبلغ (ر.س)</Label>
                    <Input type="number" placeholder="0.00" value={line.amount} onChange={e => updateLine(i, "amount", e.target.value)} className="h-9 text-sm" />
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">الوصف</Label>
                  <Input placeholder="وصف المعاملة..." value={line.description} onChange={e => updateLine(i, "description", e.target.value)} className="h-9 text-sm" />
                </div>
              </div>
            ))}

            <Button variant="outline" size="sm" onClick={addLine} className="w-full gap-1 text-xs"><Plus className="w-3.5 h-3.5" />إضافة معاملة أخرى</Button>

            <div>
              <Label className="text-xs text-muted-foreground">ملاحظات (اختياري)</Label>
              <Textarea placeholder="أي ملاحظات إضافية..." value={note} onChange={e => setNote(e.target.value)} className="text-sm resize-none" rows={2} />
            </div>

            <div className="p-3 bg-muted/30 rounded-lg text-sm">
              <div className="flex justify-between"><span>إجمالي الإيرادات:</span><span className="text-green-700 font-medium">{lines.filter(l => l.type === "income").reduce((s, l) => s + (parseFloat(l.amount) || 0), 0).toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span></div>
              <div className="flex justify-between mt-1"><span>إجمالي المصروفات:</span><span className="text-red-600 font-medium">{lines.filter(l => l.type === "expense").reduce((s, l) => s + (parseFloat(l.amount) || 0), 0).toLocaleString("ar-SA", {minimumFractionDigits:2})} ر.س</span></div>
            </div>

            <Button className="w-full gap-2 h-11" onClick={handleSubmit} disabled={createMut.isPending}>
              {createMut.isPending ? "جاري الترحيل..." : <><CheckCircle className="w-4 h-4" />ترحيل المعاملة</>}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
