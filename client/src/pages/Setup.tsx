import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import {
  Building2, FileText, Phone, Mail, MapPin,
  Hash, Shield, Database, CheckCircle2, RefreshCw,
  Save, Info
} from "lucide-react";

export default function Setup() {
  const { data: settings, isLoading, refetch } = trpc.settings.getAll.useQuery();
  const setMultiple = trpc.settings.setMultiple.useMutation({
    onSuccess: () => { toast.success("تم حفظ بيانات الشركة بنجاح"); refetch(); },
    onError: (e) => toast.error(e.message),
  });
  const seedMut = trpc.settings.seed.useMutation({
    onSuccess: () => { toast.success("تم تهيئة البيانات الافتراضية بنجاح"); refetch(); },
    onError: (e) => toast.error(e.message),
  });

  const [form, setForm] = useState({
    company_name_ar: "",
    company_name_en: "",
    company_registration: "",
    company_vat: "",
    company_address: "",
    company_phone: "",
    company_email: "",
    company_type: "",
    company_capital: "",
    financial_year_start: "",
    currency: "SAR",
  });

  useEffect(() => {
    if (settings) {
      setForm(prev => ({
        ...prev,
        company_name_ar: (settings as Record<string, string>).company_name_ar ?? prev.company_name_ar,
        company_name_en: (settings as Record<string, string>).company_name_en ?? prev.company_name_en,
        company_registration: (settings as Record<string, string>).company_registration ?? prev.company_registration,
        company_vat: (settings as Record<string, string>).company_vat ?? prev.company_vat,
        company_address: (settings as Record<string, string>).company_address ?? prev.company_address,
        company_phone: (settings as Record<string, string>).company_phone ?? prev.company_phone,
        company_email: (settings as Record<string, string>).company_email ?? prev.company_email,
        company_type: (settings as Record<string, string>).company_type ?? prev.company_type,
        company_capital: (settings as Record<string, string>).company_capital ?? prev.company_capital,
        financial_year_start: (settings as Record<string, string>).financial_year_start ?? prev.financial_year_start,
        currency: (settings as Record<string, string>).currency ?? "SAR",
      }));
    }
  }, [settings]);

  const handleSave = () => {
    const filtered = Object.fromEntries(
      Object.entries(form).filter(([, v]) => v !== "")
    );
    setMultiple.mutate(filtered);
  };

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value })),
  });

  const isSeeded = (settings as Record<string, string> | undefined)?.seeded === "true";

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6 max-w-4xl mx-auto" dir="rtl">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">إعدادات النظام</h1>
            <p className="text-gray-500 text-sm mt-1">إدارة بيانات الشركة والإعدادات العامة للنظام المحاسبي</p>
          </div>
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-xs px-3 py-1">
            مدير مالي
          </Badge>
        </div>

        {/* Company Information Card */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                <Building2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <CardTitle className="text-base">بيانات الشركة</CardTitle>
                <CardDescription className="text-xs">المعلومات الرسمية للشركة كما هي في السجل التجاري</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="w-5 h-5 animate-spin text-gray-400" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-gray-400" />
                      اسم الشركة (عربي)
                    </Label>
                    <Input {...field("company_name_ar")} placeholder="شركة إنتيليكشوال هارموني القابضة" className="text-sm h-9" dir="rtl" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-gray-400" />
                      اسم الشركة (إنجليزي)
                    </Label>
                    <Input {...field("company_name_en")} placeholder="Intellectual Harmony Holding Co." className="text-sm h-9" dir="ltr" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-gray-400" />
                      رقم السجل التجاري
                    </Label>
                    <Input {...field("company_registration")} placeholder="7053364357" className="text-sm h-9" dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-gray-400" />
                      الرقم الضريبي / الوطني الموحد
                    </Label>
                    <Input {...field("company_vat")} placeholder="7052224040" className="text-sm h-9" dir="ltr" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-gray-400" />
                      نوع الشركة
                    </Label>
                    <Input {...field("company_type")} placeholder="شركة ذات مسؤولية محدودة - قابضة" className="text-sm h-9" dir="rtl" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-gray-400" />
                      رأس المال (ريال سعودي)
                    </Label>
                    <Input {...field("company_capital")} placeholder="99000" type="number" className="text-sm h-9" dir="ltr" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-gray-400" />
                    العنوان
                  </Label>
                  <Input {...field("company_address")} placeholder="الرياض، المملكة العربية السعودية" className="text-sm h-9" dir="rtl" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-gray-400" />
                      رقم الهاتف
                    </Label>
                    <Input {...field("company_phone")} placeholder="+966 XX XXX XXXX" className="text-sm h-9" dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-gray-400" />
                      البريد الإلكتروني
                    </Label>
                    <Input {...field("company_email")} placeholder="info@ihc.com.sa" type="email" className="text-sm h-9" dir="ltr" />
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Financial Settings Card */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-base">الإعدادات المالية</CardTitle>
                <CardDescription className="text-xs">إعدادات السنة المالية والعملة</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-gray-700">بداية السنة المالية</Label>
                <Input {...field("financial_year_start")} type="date" className="text-sm h-9" dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-gray-700">العملة</Label>
                <Input {...field("currency")} placeholder="SAR" className="text-sm h-9 bg-gray-50" dir="ltr" readOnly />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={setMultiple.isPending || isLoading}
            className="gap-2 bg-emerald-700 hover:bg-emerald-800 text-white px-6"
          >
            {setMultiple.isPending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            حفظ الإعدادات
          </Button>
        </div>

        <Separator />

        {/* System Initialization Card */}
        <Card className="border-0 shadow-sm" style={{ borderRight: "4px solid #f59e0b" }}>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
                <Database className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <CardTitle className="text-base">تهيئة البيانات الافتراضية</CardTitle>
                <CardDescription className="text-xs">
                  إنشاء دليل الحسابات الافتراضي وفئات المصروفات — يُستخدم مرة واحدة فقط عند بدء تشغيل النظام
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 border border-amber-100 mb-4">
              <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700 leading-relaxed">
                سيتم إنشاء 32 حساباً محاسبياً افتراضياً وفئات المصروفات الأساسية. إذا كانت البيانات موجودة مسبقاً، لن يتم تكرارها.
              </p>
            </div>
            {isSeeded && (
              <div className="flex items-center gap-2 text-emerald-700 text-sm mb-4">
                <CheckCircle2 className="w-4 h-4" />
                <span>تم تهيئة البيانات الافتراضية بنجاح</span>
              </div>
            )}
            <Button
              variant="outline"
              onClick={() => seedMut.mutate()}
              disabled={seedMut.isPending}
              className="gap-2 border-amber-300 text-amber-700 hover:bg-amber-50"
            >
              {seedMut.isPending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
              تهيئة البيانات الافتراضية
            </Button>
          </CardContent>
        </Card>
      </div>
    </AccountingLayout>
  );
}
