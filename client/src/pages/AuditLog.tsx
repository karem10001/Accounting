import AccountingLayout from "@/components/AccountingLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Shield, Search } from "lucide-react";
import { useState } from "react";

const ACTION_COLORS: Record<string, string> = {
  CREATE: "bg-green-100 text-green-700",
  UPDATE: "bg-blue-100 text-blue-700",
  DELETE: "bg-red-100 text-red-700",
  APPROVE: "bg-purple-100 text-purple-700",
  REJECT: "bg-orange-100 text-orange-700",
  LOGIN: "bg-gray-100 text-gray-700",
  CLOSE: "bg-yellow-100 text-yellow-700",
};

const ENTITY_LABELS: Record<string, string> = {
  journal_entries: "قيود يومية",
  employees: "موظفون",
  advances: "سلفيات",
  custodies: "عهدة",
  payroll: "رواتب",
  accounts: "حسابات",
  users: "مستخدمون",
  rent_settings: "إيجارات",
  expense_categories: "فئات مصروفات",
  partners: "شركاء",
  monthly_closing: "إغلاق شهري",
};

export default function AuditLog() {
  const [search, setSearch] = useState("");
  const [entity, setEntity] = useState("all");

  const [page, setPage] = useState(1);
  const { data: logs } = trpc.auditLog.list.useQuery({ entity: entity === "all" ? undefined : entity, limit: 50, offset: (page - 1) * 50 });

  const filtered = ((logs as any)?.logs ?? []).filter((l: any) =>
    !search || l.userName?.includes(search) || l.entity?.includes(search) || l.action?.includes(search)
  );

  return (
    <AccountingLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">سجل التدقيق</h1>
        </div>

        <div className="flex gap-3">
          <div className="relative flex-1"><Search className="absolute right-3 top-2.5 w-4 h-4 text-muted-foreground" /><Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" /></div>
          <Select value={entity} onValueChange={setEntity}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الكيانات</SelectItem>
              {Object.entries(ENTITY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">السجلات ({filtered.length})</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b bg-muted/30">
                  <th className="text-right p-3">التاريخ والوقت</th>
                  <th className="text-right p-3">المستخدم</th>
                  <th className="text-center p-3">الإجراء</th>
                  <th className="text-right p-3">الكيان</th>
                  <th className="text-center p-3">المعرف</th>
                </tr></thead>
                <tbody>
                  {filtered.map((l: any) => (
                    <tr key={l.id} className="border-b hover:bg-muted/20">
                      <td className="p-3 text-xs text-muted-foreground">{new Date(l.createdAt).toLocaleString("ar-SA")}</td>
                      <td className="p-3 font-medium">{l.userName ?? l.userId}</td>
                      <td className="p-3 text-center"><span className={`text-xs px-2 py-0.5 rounded-full ${ACTION_COLORS[l.action] ?? "bg-gray-100 text-gray-700"}`}>{l.action}</span></td>
                      <td className="p-3"><Badge variant="outline" className="text-xs">{ENTITY_LABELS[l.entity] ?? l.entity}</Badge></td>
                      <td className="p-3 text-center text-xs text-muted-foreground">{l.entityId ?? "-"}</td>
                    </tr>
                  ))}
                  {filtered.length === 0 && <tr><td colSpan={5} className="text-center p-8 text-muted-foreground">لا توجد سجلات</td></tr>}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AccountingLayout>
  );
}
