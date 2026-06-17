import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Lock, CheckCircle, Calendar } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

export default function MonthlyClosing() {
  const utils = trpc.useUtils();
  const now = new Date();
  const [fiscalYear, setFiscalYear] = useState(now.getFullYear());
  const [fiscalMonth, setFiscalMonth] = useState(now.getMonth() + 1);

  const { data: closing } = trpc.monthlyClosing.getStatus.useQuery({ fiscalYear, fiscalMonth });
  const closeMut = trpc.monthlyClosing.close.useMutation({
    onSuccess: () => { toast.success("تم إغلاق الشهر بنجاح"); utils.monthlyClosing.getStatus.invalidate(); },
    onError: e => toast.error(e.message)
  });

  const isClosed = (closing as any)?.status === "closed";

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6 max-w-2xl mx-auto" dir="rtl">
        <h1 className="text-2xl font-bold">إغلاق الحسابات الشهري</h1>

        <div className="flex gap-3">
          <Select value={fiscalMonth.toString()} onValueChange={v => setFiscalMonth(parseInt(v))}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>{MONTHS_AR.map((m, i) => <SelectItem key={i+1} value={(i+1).toString()}>{m}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={fiscalYear.toString()} onValueChange={v => setFiscalYear(parseInt(v))}>
            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent>{[2024,2025,2026,2027].map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Calendar className="w-4 h-4" />حالة الشهر: {MONTHS_AR[fiscalMonth-1]} {fiscalYear}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
              <div>
                <p className="font-semibold">حالة الإغلاق</p>
                <p className="text-sm text-muted-foreground mt-1">{isClosed ? "تم إغلاق هذا الشهر. لا يمكن إضافة قيود جديدة." : "الشهر مفتوح - يمكن إضافة قيود جديدة"}</p>
              </div>
              <Badge variant={isClosed ? "default" : "secondary"} className="text-sm px-3 py-1">
                {isClosed ? <><CheckCircle className="w-4 h-4 ml-1 inline" />مغلق</> : <><Lock className="w-4 h-4 ml-1 inline" />مفتوح</>}
              </Badge>
            </div>

            {(closing as any)?.closedAt && (
              <div className="text-sm text-muted-foreground p-3 bg-muted/20 rounded">
                <p>تاريخ الإغلاق: {new Date((closing as any).closedAt).toLocaleDateString("ar-SA")}</p>
                <p>تم بواسطة: {(closing as any).closedByName ?? "غير معروف"}</p>
              </div>
            )}

            {!isClosed && (
              <div className="space-y-3">
                <div className="p-4 border border-yellow-200 bg-yellow-50 rounded-lg">
                  <p className="text-sm font-semibold text-yellow-800 mb-2">⚠️ تنبيه مهم قبل الإغلاق:</p>
                  <ul className="text-sm text-yellow-700 space-y-1 list-disc list-inside">
                    <li>تأكد من إدخال جميع القيود للشهر</li>
                    <li>تأكد من توازن ميزان المراجعة</li>
                    <li>بعد الإغلاق لن تتمكن من إضافة قيود لهذا الشهر</li>
                    <li>سيتم الاحتفاظ بالسجل التاريخي كاملاً</li>
                  </ul>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button className="w-full gap-2"><Lock className="w-4 h-4" />إغلاق شهر {MONTHS_AR[fiscalMonth-1]} {fiscalYear}</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent dir="rtl">
                    <AlertDialogHeader>
                      <AlertDialogTitle>تأكيد إغلاق الشهر</AlertDialogTitle>
                      <AlertDialogDescription>هل أنت متأكد من إغلاق شهر {MONTHS_AR[fiscalMonth-1]} {fiscalYear}؟ لن تتمكن من إضافة قيود جديدة لهذا الشهر بعد الإغلاق.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>إلغاء</AlertDialogCancel>
                      <AlertDialogAction onClick={() => closeMut.mutate({ fiscalYear, fiscalMonth })} className="bg-destructive text-destructive-foreground">تأكيد الإغلاق</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AccountingLayout>
  );
}
