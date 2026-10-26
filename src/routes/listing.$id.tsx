import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { MapPin, Calendar } from "lucide-react";
import { useT } from "@/lib/i18n";
import { act, uid, useCurrentUser, useStore } from "@/lib/store";
import { formatPKR, makeOffer } from "@/lib/rules";
import { CropPhoto } from "@/components/ListingCard";
import { ContactBox } from "@/components/ContactBox";
import { OfferRow } from "@/components/OfferRow";

export const Route = createFileRoute("/listing/$id")({
  head: () => ({
    meta: [
      { title: "Crop for sale – CropConnect Pakistan" },
      { name: "description", content: "Crop details, asking price in PKR and how to make an offer to the farmer." },
      { property: "og:title", content: "Crop for sale – CropConnect Pakistan" },
      { property: "og:description", content: "See crop details and send an offer directly to the farmer." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ListingPage,
});

function ListingPage() {
  const { id } = Route.useParams();
  const { t } = useT();
  const s = useStore();
  const user = useCurrentUser();
  const l = s.listings.find((x) => x.id === id);
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("");
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  if (!l) return <p className="surface p-6 text-center">{t("noResults")} <Link to="/browse" className="text-primary underline">{t("back")}</Link></p>;
  const farmer = s.users.find((u) => u.id === l.farmerId);
  const isOwner = user?.id === l.farmerId;
  const offers = s.offers.filter((o) => o.listingId === l.id);
  const myOffers = offers.filter((o) => o.buyerId === user?.id);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await act((st) => makeOffer(st, st.currentUserId, { id: uid(), listingId: l.id, pricePerUnit: Number(price), quantity: Number(qty || l.quantity), message: msg.trim().slice(0, 300) }));
    setNote(err ? { ok: false, text: err } : { ok: true, text: t("offerSent") });
    if (!err) { setPrice(""); setQty(""); setMsg(""); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <Link to="/browse" className="font-semibold text-primary">← {t("back")}</Link>
        <CropPhoto listing={l} className="h-72 w-full rounded-2xl" />
        {l.photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto">{l.photos.slice(1).map((p, i) => <img key={i} src={p} alt="" className="h-20 w-20 rounded-lg object-cover" />)}</div>
        )}
      </div>
      <div className="space-y-5">
        <div className="surface space-y-3 p-5">
          <h1 className="text-3xl font-bold">{t(l.crop)} {l.isDemo && <span className="align-middle text-sm text-accent-foreground">({t("demoTag")})</span>}</h1>
          <p className="text-3xl font-bold text-primary">{l.pricePerUnit === null ? t("priceUnset") : formatPKR(l.pricePerUnit)} <span className="text-base font-normal text-muted-foreground">{l.pricePerUnit !== null && <>{t("per")} {t(l.unit)}</>}</span></p>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-muted-foreground">{t("quantity")}</dt><dd className="text-lg font-semibold">{l.quantity.toLocaleString()} {t(l.unit)}</dd></div>
            <div><dt className="text-muted-foreground">{t("quality")}</dt><dd className="text-lg font-semibold">{t(`quality${l.quality}`)}</dd></div>
            <div><dt className="text-muted-foreground">{t("total")}</dt><dd className="text-lg font-semibold">{l.pricePerUnit === null ? "—" : formatPKR(l.quantity * l.pricePerUnit)}</dd></div>
            <div><dt className="text-muted-foreground">{t("harvestDate")}</dt><dd className="flex items-center gap-1 text-lg font-semibold"><Calendar className="size-4" />{l.harvestDate}</dd></div>
          </dl>
          <p className="flex items-center gap-1"><MapPin className="size-4" />{l.village}, {l.district}</p>
        </div>

        <div className="surface space-y-2 p-5">
          <h2 className="text-xl font-bold">{t("farmer")}: {farmer?.name}</h2>
          {farmer && <ContactBox userId={farmer.id} />}
        </div>

        {isOwner ? (
          <div className="surface space-y-3 p-5">
            <h2 className="text-xl font-bold">{t("incomingOffers")}</h2>
            {offers.length === 0 ? <p>{t("noOffers")}</p> : offers.map((o) => <OfferRow key={o.id} offer={o} view="farmer" />)}
          </div>
        ) : user?.role === "buyer" ? (
          <form onSubmit={submit} className="surface space-y-3 p-5">
            <h2 className="text-xl font-bold">{t("makeOffer")}</h2>
            {l.status !== "active" && <p className="text-destructive">{t("sold")}</p>}
            <input className="field" type="number" inputMode="numeric" required min={1} placeholder={t("yourPrice")} value={price} onChange={(e) => setPrice(e.target.value)} />
            <input className="field" type="number" inputMode="numeric" min={1} max={l.quantity} placeholder={`${t("quantity")} (${t(l.unit)}) – max ${l.quantity}`} value={qty} onChange={(e) => setQty(e.target.value)} />
            <textarea className="field" maxLength={300} placeholder={t("message")} value={msg} onChange={(e) => setMsg(e.target.value)} />
            <button className="btn btn-primary w-full text-lg" disabled={l.status !== "active"}>{t("sendOffer")}</button>
            {note && <p className={note.ok ? "font-semibold text-success" : "font-semibold text-destructive"}>{note.text}</p>}
            {myOffers.map((o) => <OfferRow key={o.id} offer={o} view="buyer" />)}
          </form>
        ) : (
          <Link to="/register" search={{ role: "buyer" }} className="btn btn-primary w-full text-lg">{t("loginToOffer")}</Link>
        )}
      </div>
    </div>
  );
}
