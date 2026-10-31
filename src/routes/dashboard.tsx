import { createFileRoute, Link } from "@tanstack/react-router";
import { useT } from "@/lib/i18n";
import { act, useCurrentUser, useStore } from "@/lib/store";
import { deleteListing, formatPKR, updateListing } from "@/lib/rules";
import { NeedAccount, StatusBadge } from "@/components/AppShell";
import { OfferRow } from "@/components/OfferRow";
import { ListingCard } from "@/components/ListingCard";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "My dashboard – CropConnect Pakistan" },
      { name: "description", content: "Manage your crop listings and buyer offers." },
      { property: "og:title", content: "Dashboard – CropConnect Pakistan" },
      { property: "og:description", content: "Manage listings and offers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { t } = useT();
  const s = useStore();
  const user = useCurrentUser();
  if (!user) return <NeedAccount />;
  if (user.role === "admin") return <div className="space-y-4"><h1 className="text-3xl font-bold">{t("adminTitle")}</h1><Link to="/admin" className="btn btn-primary">{t("adminTitle")}</Link></div>;

  if (user.role === "farmer") {
    const mine = s.listings.filter((l) => l.farmerId === user.id);
    const ids = new Set(mine.map((l) => l.id));
    const offers = s.offers.filter((o) => ids.has(o.listingId));
    return (
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">{t("dashFarmer")}</h1>
          <Link to="/sell" className="btn btn-primary text-lg">+ {t("newListing")}</Link>
        </div>
        <section className="space-y-3">
          <h2 className="text-2xl font-bold">{t("incomingOffers")} ({offers.filter((o) => o.status === "pending").length} {t("pending")})</h2>
          {offers.length === 0 ? <p className="surface p-4">{t("noOffers")}</p> : <div className="grid gap-3 md:grid-cols-2">{offers.map((o) => <OfferRow key={o.id} offer={o} view="farmer" />)}</div>}
        </section>
        <section className="space-y-3">
          <h2 className="text-2xl font-bold">{t("myListings")}</h2>
          {mine.length === 0 && <p className="surface p-4">{t("noListings")}</p>}
          {mine.map((l) => (
            <div key={l.id} className="surface flex flex-wrap items-center gap-3 p-4">
              <Link to="/listing/$id" params={{ id: l.id }} className="min-w-40 flex-1">
                <p className="text-lg font-bold">{t(l.crop)} · {l.quantity} {t(l.unit)}</p>
                <p className="text-primary">{l.pricePerUnit === null ? t("priceUnset") : formatPKR(l.pricePerUnit)} {t("per")} {t(l.unit)}</p>
              </Link>
              <StatusBadge status={l.status} />
              <button className="btn btn-outline min-h-10" onClick={() => act((st) => updateListing(st, st.currentUserId, l.id, { status: l.status === "active" ? "sold" : "active" }))}>
                {l.status === "active" ? t("markSold") : t("markActive")}
              </button>
              <button className="btn btn-danger min-h-10" onClick={() => confirm(t("remove") + "?") && act((st) => deleteListing(st, st.currentUserId, l.id))}>{t("remove")}</button>
            </div>
          ))}
        </section>
      </div>
    );
  }

  const myOffers = s.offers.filter((o) => o.buyerId === user.id);
  const available = s.listings.filter((l) => l.status === "active").slice(0, 6);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{t("dashBuyer")}</h1>
        <Link to="/browse" className="btn btn-primary text-lg">{t("browseCrops")}</Link>
      </div>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">{t("myOffers")}</h2>
        {myOffers.length === 0 ? <p className="surface p-4">{t("noOffers")}</p> : <div className="grid gap-3 md:grid-cols-2">{myOffers.map((o) => <OfferRow key={o.id} offer={o} view="buyer" />)}</div>}
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">{t("latestListings")}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{available.map((l) => <ListingCard key={l.id} listing={l} />)}</div>
      </section>
    </div>
  );
}
