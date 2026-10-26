import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useT } from "@/lib/i18n";
import { act, useStore } from "@/lib/store";
import { formatPKR, respondToOffer, type Offer } from "@/lib/rules";
import { StatusBadge } from "./AppShell";
import { ContactBox } from "./ContactBox";

export function OfferRow({ offer, view }: { offer: Offer; view: "farmer" | "buyer" }) {
  const { t } = useT();
  const s = useStore();
  const [err, setErr] = useState<string | null>(null);
  const l = s.listings.find((x) => x.id === offer.listingId);
  if (!l) return null;
  const other = s.users.find((u) => u.id === (view === "farmer" ? offer.buyerId : l.farmerId));
  const respond = async (status: "accepted" | "rejected") => setErr(await act((st) => respondToOffer(st, st.currentUserId, offer.id, status)));

  return (
    <div className="space-y-2 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/listing/$id" params={{ id: l.id }} className="font-bold text-primary">{t(l.crop)} · {l.district}</Link>
        <StatusBadge status={offer.status} />
      </div>
      <p className="text-lg font-semibold">{formatPKR(offer.pricePerUnit)} {t("per")} {t(l.unit)} × {offer.quantity} = {formatPKR(offer.pricePerUnit * offer.quantity)}</p>
      <p className="text-sm text-muted-foreground">{view === "farmer" ? t("buyer") : t("farmer")}: {other?.name}</p>
      {offer.message && <p className="rounded-lg bg-muted p-2 text-sm">“{offer.message}”</p>}
      {view === "farmer" && offer.status === "pending" && (
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => respond("accepted")} className="btn btn-primary">{t("accept")}</button>
          <button onClick={() => respond("rejected")} className="btn btn-danger">{t("reject")}</button>
        </div>
      )}
      {offer.status === "accepted" && other && <ContactBox userId={other.id} />}
      {err && <p className="text-sm text-destructive">{err}</p>}
    </div>
  );
}
