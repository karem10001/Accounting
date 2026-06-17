import { trpc } from "@/lib/trpc";
import { Bell, Check, CheckCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const TYPE_ICONS: Record<string, string> = {
  advance_due: "⚠️",
  custody_due: "📦",
  expense_approval: "💰",
  monthly_closing: "📅",
  system: "🔔",
};

const TYPE_COLORS: Record<string, string> = {
  advance_due: "border-r-orange-400",
  custody_due: "border-r-blue-400",
  expense_approval: "border-r-green-400",
  monthly_closing: "border-r-purple-400",
  system: "border-r-gray-400",
};

export default function NotificationPanel({ onClose }: { onClose: () => void }) {
  const utils = trpc.useUtils();
  const { data: notifications, isLoading } = trpc.notifications.list.useQuery();
  const markRead = trpc.notifications.markRead.useMutation({ onSuccess: () => utils.notifications.list.invalidate() });
  const markAllRead = trpc.notifications.markAllRead.useMutation({
    onSuccess: () => {
      utils.notifications.list.invalidate();
      toast.success("تم تحديد جميع الإشعارات كمقروءة");
    }
  });

  const unread = notifications?.filter(n => !n.isRead) ?? [];

  return (
    <div className="absolute left-0 top-8 w-80 bg-card border border-border rounded-xl shadow-xl z-50" dir="rtl">
      <div className="flex items-center justify-between p-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-primary" />
          <span className="font-semibold text-sm">الإشعارات</span>
          {unread.length > 0 && (
            <span className="bg-destructive text-white text-xs px-1.5 py-0.5 rounded-full">{unread.length}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {unread.length > 0 && (
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => markAllRead.mutate()}>
              <CheckCheck className="w-3 h-3 ml-1" />
              قراءة الكل
            </Button>
          )}
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <ScrollArea className="max-h-80">
        {isLoading ? (
          <div className="p-4 text-center text-muted-foreground text-sm">جاري التحميل...</div>
        ) : !notifications || notifications.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">لا توجد إشعارات</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {notifications.map(n => (
              <div
                key={n.id}
                className={cn(
                  "p-3 border-r-4 transition-colors cursor-pointer",
                  TYPE_COLORS[n.type] ?? "border-r-gray-400",
                  !n.isRead ? "bg-primary/5" : "bg-card hover:bg-muted/50"
                )}
                onClick={() => !n.isRead && markRead.mutate({ id: n.id })}
              >
                <div className="flex items-start gap-2">
                  <span className="text-lg flex-shrink-0">{TYPE_ICONS[n.type] ?? "🔔"}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{n.titleAr}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{n.messageAr}</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">
                      {new Date(n.createdAt).toLocaleDateString("ar-SA")}
                    </p>
                  </div>
                  {!n.isRead && (
                    <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-1" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
