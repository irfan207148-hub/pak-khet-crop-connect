import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Truck, Phone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { check } from "@/lib/marketplace";
import { NeedAccount } from "@/components/AppShell";

export const Route = createFileRoute("/drivers")({
  head: () => ({
    meta: [
      { title: "Drivers & vehicles – CropConnect Pakistan" },
      { name: "description", content: "Find verified drivers and vehicles to ship your crop, or register your own vehicle." },
      { property: "og:title", content: "Verified crop transport drivers – CropConnect Pakistan" },
      { property: "og:description", content: "Buyers and farmers arrange trucks, Mazdas and trolleys with verified drivers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Drivers,
});

const BUCKET = "driver-files";
const GOV_LINKS = [
  { label: "NADRA CNIC check (SMS CNIC to 8300)", url: "https://www.nadra.gov.pk" },
  { label: "Punjab licence (DLIMS)", url: "https://dlims.punjab.gov.pk/verify/" },
  { label: "Sindh licence", url: "https://dls.sindhpolice.gov.pk" },
  { label: "Punjab vehicle (Excise MTMIS)", url: "https://mtmis.excise.punjab.gov.pk" },
  { label: "Sindh vehicle (Excise)", url: "https://excise.gos.pk/vehicle/vehicle_search" },
  { label: "KP vehicle (Excise)", url: "https://www.mtmis.excise-kp.gov.pk" },
];

function useSignedUrl(path: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!path) return;
    supabase.storage.from(BUCKET).createSignedUrl(path, 3600).then(({ data }) => setUrl(data?.signedUrl ?? null));
  }, [path]);
  return url;
}

function Photo({ path, alt }: { path: string; alt: string }) {
  const url = useSignedUrl(path);
  return url ? <img src={url} alt={alt} className="h-40 w-full rounded-lg object-cover" /> : <div className="h-40 w-full rounded-lg bg-muted" />;
}

async function vehiclePath(userId: string) {
  const { data } = await supabase.storage.from(BUCKET).list(userId);
  const f = data?.find((x) => x.name.startsWith("vehicle"));
  return f ? `${userId}/${f.name}` : null;
}

function Drivers() {
  const { t } = useT();
  const user = useCurrentUser();
  const qc = useQueryClient();
  const { data: drivers = [] } = useQuery({
    queryKey: ["drivers", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const r = await supabase.from("drivers").select("*").order("created_at", { ascending: false });
      check(r);
      return Promise.all((r.data ?? []).map(async (d) => ({ ...d, photo: await vehiclePath(d.user_id) })));
    },
  });
  if (!user) return <NeedAccount />;
  const mine = drivers.find((d) => d.user_id === user.id);
  const verified = drivers.filter((d) => d.status === "verified");
  const refresh = () => qc.invalidateQueries({ queryKey: ["drivers"] });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">{t("drivers")}</h1>
        <p className="text-muted-foreground">{t("driversIntro")}</p>
      </div>
      <section className="grid gap-4 md:grid-cols-3">
        {verified.length === 0 && <p>{t("noDrivers")}</p>}
        {verified.map((d) => (
          <div key={d.user_id} className="surface space-y-2 p-4">
            {d.photo && <Photo path={d.photo} alt={d.vehicle_type} />}
            <p className="flex items-center gap-2 font-bold"><Truck className="size-5 text-primary" />{d.vehicle_type} · {d.capacity_tons} {t("ton")}</p>
            <p className="text-sm">{d.name} · {d.area}</p>
            <p className="text-xs text-muted-foreground">{d.vehicle_reg} · ✅ {t("verified")}</p>
            <a href={`tel:${d.phone}`} className="btn btn-primary w-full"><Phone className="size-4" />{t("call")} {d.phone}</a>
          </div>
        ))}
      </section>
      {mine ? (
        <section className="surface max-w-xl space-y-1 p-5">
          <h2 className="text-xl font-bold">{t("yourDriverStatus")}</h2>
          <p className="text-lg">{mine.status === "verified" ? `✅ ${t("verified")}` : mine.status === "rejected" ? `❌ ${t("rejectedStatus")}` : `⏳ ${t("awaitingCheck")}`}</p>
          {mine.admin_note && <p className="text-sm text-muted-foreground">{mine.admin_note}</p>}
        </section>
      ) : (
        <RegisterDriver userId={user.id} onDone={refresh} />
      )}
      {user.role === "admin" && <AdminReview drivers={drivers.filter((d) => d.status !== "verified" || true)} onDone={refresh} />}
    </div>
  );
}

function RegisterDriver({ userId, onDone }: { userId: string; onDone: () => void }) {
  const { t } = useT();
  const [f, setF] = useState({ name: "", phone: "", vehicle_type: "", vehicle_reg: "", capacity: "", area: "", cnic: "", licence: "" });
  const [files, setFiles] = useState<Record<string, File | null>>({ vehicle: null, cnic: null, licence: null });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    if (!/^03\d{9}$/.test(f.phone)) return setMsg("Phone must look like 03XXXXXXXXX");
    if (!/^\d{5}-?\d{7}-?\d$/.test(f.cnic)) return setMsg("CNIC must look like 12345-1234567-1");
    if (!files['vehicle'] || !files['cnic'] || !files['licence']) return setMsg(t("errRequired"));
    setBusy(true);
    try {
      for (const [k, file] of Object.entries(files)) {
        const ext = file!.name.split(".").pop() ?? "jpg";
        const { error } = await supabase.storage.from(BUCKET).upload(`${userId}/${k}.${ext}`, file!, { upsert: true });
        if (error) throw new Error(error.message);
      }
      check(await supabase.from("drivers").insert({ user_id: userId, name: f.name.trim().slice(0, 80), phone: f.phone, vehicle_type: f.vehicle_type.trim().slice(0, 60), vehicle_reg: f.vehicle_reg.trim().toUpperCase().slice(0, 20), capacity_tons: Number(f.capacity), area: f.area.trim().slice(0, 80) }));
      check(await supabase.from("driver_documents").insert({ user_id: userId, cnic: f.cnic, licence_no: f.licence.trim().slice(0, 30) }));
      onDone();
    } catch (e) { setMsg(e instanceof Error ? e.message : t("errRequired")); } finally { setBusy(false); }
  };
  const input = (k: keyof typeof f, label: string, type = "text") => (
    <label className="block space-y-1 font-semibold">{label}<input required className="field" type={type} min={type === "number" ? 0.5 : undefined} step={type === "number" ? 0.5 : undefined} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
  );
  const file = (k: string, label: string) => (
    <label className="block space-y-1 font-semibold">{label}<input required className="field" type="file" accept="image/*" onChange={(e) => setFiles({ ...files, [k]: e.target.files?.[0] ?? null })} /></label>
  );
  return (
    <form onSubmit={submit} className="surface max-w-xl space-y-3 p-5">
      <h2 className="text-2xl font-bold">{t("becomeDriver")}</h2>
      {input("name", t("driverName"))}{input("phone", t("phone"), "tel")}
      {input("vehicle_type", t("vehicleType"))}{input("vehicle_reg", t("vehicleReg"))}
      {input("capacity", t("capacity"), "number")}{input("area", t("area"))}
      {input("cnic", t("cnic"))}{input("licence", t("licenceNo"))}
      {file("vehicle", t("vehiclePhoto"))}{file("cnic", t("cnicPhoto"))}{file("licence", t("licencePhoto"))}
      <button className="btn btn-primary w-full" disabled={busy}>{t("submitReview")}</button>
      {msg && <p role="status" className="text-destructive">{msg}</p>}
    </form>
  );
}

type Driver = { user_id: string; name: string; phone: string; vehicle_type: string; vehicle_reg: string; area: string; status: string };
function AdminReview({ drivers, onDone }: { drivers: Driver[]; onDone: () => void }) {
  const { t } = useT();
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold">{t("verifyDrivers")}</h2>
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="font-semibold">{t("checkOn")}:</span>
        {GOV_LINKS.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="text-primary underline">{l.label}</a>)}
      </div>
      {drivers.map((d) => <ReviewCard key={d.user_id} d={d} onDone={onDone} />)}
    </section>
  );
}

function ReviewCard({ d, onDone }: { d: Driver; onDone: () => void }) {
  const { t } = useT();
  const { data } = useQuery({
    queryKey: ["driver-docs", d.user_id],
    queryFn: async () => {
      const [doc, list] = await Promise.all([supabase.from("driver_documents").select("*").eq("user_id", d.user_id).maybeSingle(), supabase.storage.from(BUCKET).list(d.user_id)]);
      return { doc: doc.data, files: (list.data ?? []).map((f) => `${d.user_id}/${f.name}`) };
    },
  });
  const [note, setNote] = useState("");
  const decide = async (status: "verified" | "rejected") => {
    check(await supabase.from("drivers").update({ status, admin_note: note.slice(0, 200) }).eq("user_id", d.user_id));
    onDone();
  };
  return (
    <div className="surface space-y-3 p-4">
      <p className="font-bold">{d.name} · {d.phone} · {d.status}</p>
      <p className="text-sm">{d.vehicle_type} · {d.vehicle_reg} · {d.area}</p>
      <p className="text-sm">{t("cnic")}: {data?.doc?.cnic} · {t("licenceNo")}: {data?.doc?.licence_no}</p>
      <div className="grid gap-2 sm:grid-cols-3">{data?.files.map((p) => <Photo key={p} path={p} alt={p} />)}</div>
      <input className="field" placeholder={t("note")} value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-primary" onClick={() => decide("verified")}>{t("approve")}</button>
        <button className="btn btn-danger" onClick={() => decide("rejected")}>{t("reject")}</button>
      </div>
    </div>
  );
}
