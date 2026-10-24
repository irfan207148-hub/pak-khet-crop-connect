import { Phone, MessageCircle, Lock } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { canSeeContact } from "@/lib/rules";

/** Shows a phone number only when the privacy rule allows it. */
export function ContactBox({ userId }: { userId: string }) {
  const { t } = useT();
  const s = useStore();
  const other = s.users.find((u) => u.id === userId);
  if (!other) return null;
  if (!canSeeContact(s, s.currentUserId, userId)) {
    return <p className="flex items-center gap-2 rounded-lg bg-muted p-3 text-sm text-muted-foreground"><Lock className="size-4 shrink-0" />{t("contactLocked")}</p>;
  }
  const intl = "92" + other.phone.slice(1);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-semibold">{other.phone}</span>
      <a href={`tel:${other.phone}`} className="btn btn-primary min-h-10"><Phone className="size-4" />{t("call")}</a>
      <a href={`https://wa.me/${intl}`} target="_blank" rel="noreferrer" className="btn btn-outline min-h-10"><MessageCircle className="size-4" />{t("whatsapp")}</a>
    </div>
  );
}
