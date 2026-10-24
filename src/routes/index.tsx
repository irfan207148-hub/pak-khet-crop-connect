import { createFileRoute, Link } from "@tanstack/react-router";
import hero from "@/assets/hero.jpg";
import { useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { ListingCard } from "@/components/ListingCard";
import { CROPS, CROP_EMOJI } from "@/lib/rules";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CropConnect Pakistan – Sell crops directly to buyers" },
      { name: "description", content: "Pakistani farmers list wheat, rice, maize, cotton and vegetables and get offers from buyers in PKR. Urdu and English." },
      { property: "og:title", content: "CropConnect Pakistan" },
      { property: "og:description", content: "Connect farmers directly with agricultural buyers across Pakistan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useT();
  const s = useStore();
  const latest = s.listings.filter((l) => l.status === "active").slice(0, 6);
  return (
    <div className="space-y-10">
      <section className="relative -mx-4 overflow-hidden sm:mx-0 sm:rounded-2xl">
        <img src={hero} alt="Farmer in a wheat field" width={1536} height={864} className="h-[420px] w-full object-cover" />
        <div className="hero-overlay absolute inset-0 flex flex-col justify-center gap-4 p-6 text-primary-foreground sm:p-10">
          <h1 className="max-w-xl text-3xl font-bold leading-tight sm:text-5xl">{t("tagline")}</h1>
          <div className="flex flex-wrap gap-3">
            <Link to="/register" search={{ role: "farmer" }} className="btn btn-accent text-lg">🧑‍🌾 {t("iAmFarmer")}</Link>
            <Link to="/register" search={{ role: "buyer" }} className="btn btn-primary text-lg">🏪 {t("iAmBuyer")}</Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-4 gap-3 sm:grid-cols-8">
        {CROPS.map((c) => (
          <Link key={c} to="/browse" search={{ crop: c }} className="surface flex flex-col items-center gap-1 p-3 text-center font-semibold hover:bg-secondary">
            <span className="text-3xl">{CROP_EMOJI[c]}</span>
            <span className="text-sm">{t(c)}</span>
          </Link>
        ))}
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-bold">{t("howItWorks")}</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {(["step1", "step2", "step3"] as const).map((k, i) => (
            <li key={k} className="surface flex items-center gap-4 p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground">{i + 1}</span>
              <span className="font-medium">{t(k)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">{t("latestListings")}</h2>
          <Link to="/browse" className="font-semibold text-primary">{t("browseCrops")} →</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {latest.map((l) => <ListingCard key={l.id} listing={l} />)}
        </div>
      </section>
    </div>
  );
}
