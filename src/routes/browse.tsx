import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { CROPS, emptyFilters, filterListings, type Filters } from "@/lib/rules";
import { ListingCard } from "@/components/ListingCard";
import { FairPrices } from "@/components/FairPrices";

const searchSchema = z.object({
  q: z.string().optional(), crop: z.string().optional(), district: z.string().optional(),
  minPrice: z.string().optional(), maxPrice: z.string().optional(), minQty: z.string().optional(),
});

export const Route = createFileRoute("/browse")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Browse crops – CropConnect Pakistan" },
      { name: "description", content: "Search wheat, rice, maize, sugarcane, cotton and vegetables by district, price and quantity." },
      { property: "og:title", content: "Browse crops – CropConnect Pakistan" },
      { property: "og:description", content: "Find crops for sale directly from Pakistani farmers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Browse,
});

function Browse() {
  const { t } = useT();
  const s = useStore();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/browse" });
  const f: Filters = { q:search.q ?? "", crop:search.crop ?? "", district:search.district ?? "", minPrice:search.minPrice ?? "", maxPrice:search.maxPrice ?? "", minQty:search.minQty ?? "" };
  const set = (k: keyof Filters, v: string) => navigate({ search: (p) => ({ ...p, [k]: v || undefined }), replace: true });
  const districts = [...new Set(s.listings.map((l) => l.district))].sort();
  const results = filterListings(s.listings, f);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t("browseCrops")}</h1>
      <FairPrices />
      <div className="surface grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <input className="field sm:col-span-2 lg:col-span-3" placeholder={t("search")} value={f.q} onChange={(e) => set("q", e.target.value)} />
        <select className="field" value={f.crop} onChange={(e) => set("crop", e.target.value)} aria-label={t("crop")}>
          <option value="">{t("allCrops")}</option>
          {CROPS.map((c) => <option key={c} value={c}>{t(c)}</option>)}
        </select>
        <select className="field" value={f.district} onChange={(e) => set("district", e.target.value)} aria-label={t("location")}>
          <option value="">{t("allDistricts")}</option>
          {districts.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <input className="field" type="number" inputMode="numeric" placeholder={t("minQty")} value={f.minQty} onChange={(e) => set("minQty", e.target.value)} />
        <input className="field" type="number" inputMode="numeric" placeholder={t("minPrice")} value={f.minPrice} onChange={(e) => set("minPrice", e.target.value)} />
        <input className="field" type="number" inputMode="numeric" placeholder={t("maxPrice")} value={f.maxPrice} onChange={(e) => set("maxPrice", e.target.value)} />
        <button className="btn btn-outline" onClick={() => navigate({ search: {}, replace: true })}>{t("clear")}</button>
      </div>
      <p className="font-semibold text-muted-foreground">{results.length} {t("results")}</p>
      {results.length === 0 ? (
        <p className="surface p-6 text-center">{t("noResults")}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((l) => <ListingCard key={l.id} listing={l} />)}
        </div>
      )}
    </div>
  );
}
