import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Users, UserPlus, Copy, Trash2, Link2, Info } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
  financial_manager: { label: "مدير مالي", color: "bg-purple-100 text-purple-700" },
  accountant: { label: "محاسب", color: "bg-blue-100 text-blue-700" },
  cashier: { label: "أمين صندوق", color: "bg-green-100 text-green-700" },
  operations_manager: { label: "مدير عمليات", color: "bg-orange-100 text-orange-700" },
};

export default function UsersManagement() {
  const utils = trpc.useUtils();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<string>("accountant");
  const [createdInviteUrl, setCreatedInviteUrl] = useState<string | null>(null);

  const { data: users } = trpc.users.list.useQuery();
  const { data: invites, refetch: refetchInvites } = trpc.users.listInvites.useQuery();

  const updateRoleMut = trpc.users.updateRole.useMutation({
    onSuccess: () => { toast.success("تم تحديث الدور"); utils.users.list.invalidate(); },
    onError: e => toast.error(e.message)
  });

  const createInviteMut = trpc.users.createInvite.useMutation({
    onSuccess: (data) => {
      toast.success("تم إنشاء رابط الدعوة");
      setCreatedInviteUrl((data as any).inviteUrl);
      refetchInvites();
    },
    onError: e => toast.error(e.message)
  });

  const deleteInviteMut = trpc.users.deleteInvite.useMutation({
    onSuccess: () => { toast.success("تم حذف الدعوة"); refetchInvites(); },
    onError: e => toast.error(e.message)
  });

  const handleCreateInvite = () => {
    if (!inviteName.trim()) { toast.error("يرجى إدخال اسم المستخدم"); return; }
    if (!inviteRole) { toast.error("يرجى اختيار الدور"); return; }
    createInviteMut.mutate({ nameAr: inviteName.trim(), accountingRole: inviteRole as any, origin: window.location.origin });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => toast.success("تم نسخ الرابط")).catch(() => toast.error("تعذر النسخ"));
  };

  const resetInviteDialog = () => {
    setInviteName("");
    setInviteRole("accountant");
    setCreatedInviteUrl(null);
    setInviteOpen(false);
  };

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold">إدارة المستخدمين والصلاحيات</h1>
          </div>

          {/* Invite Dialog */}
          <Dialog open={inviteOpen} onOpenChange={open => { if (!open) resetInviteDialog(); else setInviteOpen(true); }}>
            <DialogTrigger asChild>
              <Button className="gap-2" size="sm">
                <UserPlus className="w-4 h-4" />
                دعوة مستخدم جديد
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md" dir="rtl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-primary" />
                  دعوة مستخدم جديد
                </DialogTitle>
              </DialogHeader>

              {!createdInviteUrl ? (
                <div className="space-y-4 pt-2">
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex gap-2">
                    <Info className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                    <p className="text-xs text-blue-700">
                      سيتم إنشاء رابط دعوة خاص. المستخدم الجديد يسجل الدخول أولاً عبر الرابط، ثم يُعيَّن له الدور تلقائياً.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>اسم المستخدم (بالعربية)</Label>
                    <Input
                      placeholder="مثال: أحمد محمد"
                      value={inviteName}
                      onChange={e => setInviteName(e.target.value)}
                      dir="rtl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>الدور الوظيفي</Label>
                    <Select value={inviteRole} onValueChange={setInviteRole}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(ROLE_LABELS).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button
                      className="flex-1"
                      onClick={handleCreateInvite}
                      disabled={createInviteMut.isPending}
                    >
                      {createInviteMut.isPending ? "جاري الإنشاء..." : "إنشاء رابط الدعوة"}
                    </Button>
                    <Button variant="outline" onClick={resetInviteDialog}>إلغاء</Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 pt-2">
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm font-medium text-green-700 mb-1">✓ تم إنشاء رابط الدعوة بنجاح</p>
                    <p className="text-xs text-green-600">أرسل هذا الرابط للمستخدم الجديد ليسجل الدخول ويحصل على صلاحياته تلقائياً:</p>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={createdInviteUrl}
                      readOnly
                      className="text-xs font-mono bg-muted"
                      dir="ltr"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(createdInviteUrl)}
                      className="shrink-0 gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      نسخ
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    ⚠️ الرابط صالح لمرة واحدة فقط. بعد استخدامه سيُحذف تلقائياً.
                  </p>
                  <Button className="w-full" onClick={resetInviteDialog}>إغلاق</Button>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(ROLE_LABELS).map(([role, info]) => (
            <Card key={role}>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold">{(users as any[] ?? []).filter((u: any) => u.accountingRole === role).length}</p>
                <p className="text-xs text-muted-foreground mt-1">{info.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Pending Invites */}
        {(invites as any[] ?? []).length > 0 && (
          <Card className="border-amber-200 bg-amber-50/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Link2 className="w-4 h-4 text-amber-600" />
                الدعوات المعلقة ({(invites as any[] ?? []).length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {(invites as any[] ?? []).map((inv: any) => (
                  <div key={inv.inviteToken} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-medium">{inv.nameAr}</p>
                      <p className="text-xs text-muted-foreground">
                        {ROLE_LABELS[inv.accountingRole]?.label ?? inv.accountingRole}
                        {inv.createdAt && ` • ${new Date(inv.createdAt).toLocaleDateString("ar-SA")}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-7"
                        onClick={() => {
                          const url = `${window.location.origin}/join?token=${inv.inviteToken}`;
                          copyToClipboard(url);
                        }}
                      >
                        <Copy className="w-3 h-3" />
                        نسخ الرابط
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive h-7 w-7 p-0"
                        onClick={() => deleteInviteMut.mutate({ token: inv.inviteToken })}
                        disabled={deleteInviteMut.isPending}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Users Table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">قائمة المستخدمين ({(users as any[] ?? []).length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-right p-3">الاسم</th>
                  <th className="text-right p-3">البريد الإلكتروني</th>
                  <th className="text-center p-3">الدور الحالي</th>
                  <th className="text-center p-3">تغيير الدور</th>
                  <th className="text-center p-3">آخر دخول</th>
                </tr>
              </thead>
              <tbody>
                {(users as any[] ?? []).map((u: any) => {
                  const roleInfo = ROLE_LABELS[u.accountingRole] ?? { label: u.accountingRole ?? "غير محدد", color: "bg-gray-100 text-gray-700" };
                  return (
                    <tr key={u.id} className="border-b hover:bg-muted/20">
                      <td className="p-3 font-medium">{u.name ?? "غير معروف"}</td>
                      <td className="p-3 text-muted-foreground text-xs">{u.email ?? "-"}</td>
                      <td className="p-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${roleInfo.color}`}>{roleInfo.label}</span>
                      </td>
                      <td className="p-3 text-center">
                        <Select
                          value={u.accountingRole ?? ""}
                          onValueChange={v => updateRoleMut.mutate({ userId: u.id, accountingRole: v as any })}
                        >
                          <SelectTrigger className="w-36 h-7 text-xs">
                            <SelectValue placeholder="اختر الدور" />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(ROLE_LABELS).map(([k, v]) => (
                              <SelectItem key={k} value={k} className="text-xs">{v.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-3 text-center text-xs text-muted-foreground">
                        {u.lastSignedIn ? new Date(u.lastSignedIn).toLocaleDateString("ar-SA") : "-"}
                      </td>
                    </tr>
                  );
                })}
                {(users as any[] ?? []).length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center p-8 text-muted-foreground">لا يوجد مستخدمون مسجلون بعد</td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Role Permissions */}
        <Card className="bg-muted/20">
          <CardContent className="p-4">
            <p className="text-sm font-semibold mb-2">صلاحيات الأدوار:</p>
            <div className="grid grid-cols-2 gap-3 text-xs text-muted-foreground">
              <div><Badge variant="outline" className="mb-1">مدير مالي</Badge><p>وصول كامل لجميع الميزات والتقارير وسجل التدقيق</p></div>
              <div><Badge variant="outline" className="mb-1">محاسب</Badge><p>إدخال القيود، تقارير الموظفين والرواتب والمصاريف والعهد والسلفيات</p></div>
              <div><Badge variant="outline" className="mb-1">أمين صندوق</Badge><p>واجهة مبسطة لترحيل المعاملات المالية فقط</p></div>
              <div><Badge variant="outline" className="mb-1">مدير عمليات</Badge><p>تقارير الموظفين والرواتب والمصاريف والعهد والسلفيات</p></div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AccountingLayout>
  );
}
