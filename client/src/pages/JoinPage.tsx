import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";

export default function JoinPage() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [roleName, setRoleName] = useState("");

  // Extract token from URL
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token") ?? "";

  const acceptInviteMut = trpc.users.acceptInvite.useMutation({
    onSuccess: (data: any) => {
      setStatus("success");
      setRoleName(data.accountingRole ?? "");
      setMessage(data.message ?? "تم تفعيل حسابك بنجاح!");
    },
    onError: (e) => {
      setStatus("error");
      setMessage(e.message ?? "حدث خطأ أثناء تفعيل الدعوة");
    }
  });

  // Check if there's a stored token from before login
  const storedToken = typeof window !== "undefined" ? localStorage.getItem("invite_token") : null;
  const effectiveToken = token || storedToken || "";

  useEffect(() => {
    if (!loading && isAuthenticated && effectiveToken && status === "idle") {
      setStatus("loading");
      // Clear stored token
      localStorage.removeItem("invite_token");
      acceptInviteMut.mutate({ token: effectiveToken });
    }
  }, [loading, isAuthenticated, effectiveToken]);

  const ROLE_LABELS: Record<string, string> = {
    financial_manager: "مدير مالي",
    accountant: "محاسب",
    cashier: "أمين صندوق",
    operations_manager: "مدير عمليات",
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl" style={{ background: "linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 100%)" }}>
        <Loader2 className="w-8 h-8 animate-spin text-white" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl" style={{ background: "linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 100%)" }}>
        <div className="text-center p-10 rounded-2xl" style={{ background: "rgba(255,255,255,0.97)", maxWidth: 400, width: "100%", boxShadow: "0 25px 60px rgba(0,0,0,0.4)" }}>
          <img src="/manus-storage/PHOTO-2026-04-27-16-00-082_954f420d.jpg" alt="IHC" className="h-12 object-contain mx-auto mb-6" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">دعوة للانضمام</h2>
          <p className="text-gray-500 text-sm mb-6">
            لقبول الدعوة، يرجى تسجيل الدخول أولاً ثم ستُعيَّن لك الصلاحيات تلقائياً.
          </p>
          <Button
            className="w-full h-11"
            style={{ background: "linear-gradient(135deg, #1a4a2e, #2d7a4f)" }}
            onClick={() => { localStorage.setItem('invite_token', token); window.location.href = getLoginUrl(); }}
          >
            تسجيل الدخول لقبول الدعوة
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center" dir="rtl" style={{ background: "linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 100%)" }}>
      <div className="text-center p-10 rounded-2xl" style={{ background: "rgba(255,255,255,0.97)", maxWidth: 420, width: "100%", boxShadow: "0 25px 60px rgba(0,0,0,0.4)" }}>
        <img src="/manus-storage/PHOTO-2026-04-27-16-00-082_954f420d.jpg" alt="IHC" className="h-12 object-contain mx-auto mb-6" />

        {status === "loading" && (
          <>
            <Loader2 className="w-10 h-10 animate-spin text-green-600 mx-auto mb-4" />
            <h2 className="text-lg font-bold text-gray-900 mb-2">جاري تفعيل الدعوة...</h2>
            <p className="text-gray-500 text-sm">يرجى الانتظار</p>
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle className="w-14 h-14 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">مرحباً بك!</h2>
            <p className="text-gray-600 text-sm mb-2">{message}</p>
            {roleName && (
              <div className="inline-block px-4 py-1.5 bg-green-100 text-green-700 rounded-full text-sm font-medium mb-6">
                دورك: {ROLE_LABELS[roleName] ?? roleName}
              </div>
            )}
            <Button
              className="w-full h-11"
              style={{ background: "linear-gradient(135deg, #1a4a2e, #2d7a4f)" }}
              onClick={() => { window.location.href = "/"; }}
            >
              الانتقال إلى النظام
            </Button>
          </>
        )}

        {status === "error" && (
          <>
            <XCircle className="w-14 h-14 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">تعذر تفعيل الدعوة</h2>
            <p className="text-red-600 text-sm mb-6">{message}</p>
            <p className="text-gray-500 text-xs mb-4">قد تكون الدعوة منتهية الصلاحية أو تم استخدامها مسبقاً. يرجى التواصل مع المدير المالي للحصول على دعوة جديدة.</p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => { window.location.href = "/"; }}
            >
              العودة للرئيسية
            </Button>
          </>
        )}

        {status === "idle" && !token && (
          <>
            <XCircle className="w-14 h-14 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">رابط غير صالح</h2>
            <p className="text-gray-500 text-sm mb-6">لا يوجد رمز دعوة في الرابط. يرجى التحقق من الرابط أو التواصل مع المدير المالي.</p>
            <Button variant="outline" className="w-full" onClick={() => { window.location.href = "/"; }}>
              العودة للرئيسية
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
