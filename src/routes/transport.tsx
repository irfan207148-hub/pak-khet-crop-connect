import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Warehouse, Truck } from "lucide-react";
import { useT } from "@/lib/i18n";
import { act, COLLECTION_POINTS, uid, useCurrentUser, useStore } from "@/lib/store";
import { ContactBox } from "@/components/ContactBox";

export const Route = createFileRoute("/transport")({
  head: () => ({
    meta: [
      { title: "Shared transport & collection points – CropConnect Pakistan" },
      { name: "description", content: "Share trucks to the mandi and find village crop collection points." },
      { property: "og:title", content: "Shared transport – CropConnect Pakistan" },
      { property: "og:description", content: "Cut transport costs by sharing vehicles with nearby farmers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Transport,
});

function Transport() {
  const { t } = useT();
  const s = useStore();
  const user = useCurrentUser();
  const [f, setF] = useState({ from: "", to: "", date: "", space: "", note: "" });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !f.from || !f.to || !f.date || !f.space) return;
    act((st) => ({ ...st, transport: [{ id: uid(), userId: user.id, fromVillage: f.from.slice(0, 80), toMarket: f.to.slice(0, 80), date: f.date, spaceTons: Number(f.space), note: f.note.slice(0, 200) }, ...st.transport] }));
    setF({ from: "", to: "", date: "", space: "", note: "" });
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">{t("transportTitle")}</h1>
        <p className="text-muted-foreground">{t("transportIntro")}</p>
        <Link to="/drivers" className="btn btn-primary mt-3"><Truck className="size-5" />{t("drivers")}</Link>
      </div>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">{t("collectionPoints")}</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {COLLECTION_POINTS.map((c) => (
            <div key={c.id} className="surface space-y-1 p-4">
              <Warehouse className="size-7 text-primary" />
              <p className="font-bold">{c.name}</p>
              <p className="text-sm">{c.district} · {c.crops}</p>
              <p className="text-sm text-muted-foreground">{t("open")}: {c.hours}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-2xl font-bold">{t("sharedTransport")}</h2>
          {s.transport.map((p) => (
            <div key={p.id} className="surface space-y-2 p-4">
              <p className="flex items-center gap-2 font-bold"><Truck className="size-5 text-primary" />{p.fromVillage} → {p.toMarket}</p>
              <p className="text-sm">{p.date} · {p.spaceTons} {t("ton")}</p>
              {p.note && <p className="text-sm text-muted-foreground">{p.note}</p>}
              <p className="text-sm">{s.users.find((u) => u.id === p.userId)?.name}</p>
              <ContactBox userId={p.userId} />
            </div>
          ))}
        </div>
        {user ? (
          <form onSubmit={submit} className="surface h-fit space-y-3 p-5">
            <h2 className="text-xl font-bold">{t("offerSpace")}</h2>
            <input className="field" placeholder={t("from")} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
            <input className="field" placeholder={t("to")} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <input className="field" type="date" aria-label={t("date")} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
              <input className="field" type="number" min={0} step="0.5" placeholder={t("space")} value={f.space} onChange={(e) => setF({ ...f, space: e.target.value })} />
            </div>
            <input className="field" placeholder={t("note")} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
            <button className="btn btn-primary w-full">{t("post")}</button>
          </form>
        ) : null}
      </section>
    </div>
  );
}
