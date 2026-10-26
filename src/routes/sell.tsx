import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Camera, X } from "lucide-react";
import { useT } from "@/lib/i18n";
import { act, uid, useCurrentUser } from "@/lib/store";
import { CROPS, UNITS, createListing, type CropId, type Quality, type UnitId } from "@/lib/rules";
import { NeedAccount } from "@/components/AppShell";

export const Route = createFileRoute("/sell")({
  head: () => ({
    meta: [
      { title: "Sell your crop – CropConnect Pakistan" },
      { name: "description", content: "List your crop with quantity, quality, price in PKR and photos." },
      { property: "og:title", content: "Sell your crop – CropConnect Pakistan" },
      { property: "og:description", content: "List your crop and get offers from buyers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Sell,
});

// Shrinks a phone photo so it fits in demo storage. With Lovable Cloud this becomes a file upload.
function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 800 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = img.width * scale; c.height = img.height * scale;
      const ctx = c.getContext("2d");
      if (!ctx) { reject(new Error("Photo unavailable")); return; }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.7));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

function Sell() {
  const { t } = useT();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [f, setF] = useState({ crop: "wheat" as CropId, quantity: "", unit: "maund" as UnitId, quality: "A" as Quality, price: "", district: "", village: "", harvestDate: "" });
  const [photos, setPhotos] = useState<string[]>([]);
  const [err, setErr] = useState("");

  if (!user) return <NeedAccount />;
  if (user.role !== "farmer") return <p className="surface mx-auto max-w-md p-6 text-center text-lg">{t("farmersOnly")}</p>;

  const district = f.district || user.district;
  const village = f.village || user.village || "";

  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    const imgs = [...files].filter((x) => x.type.startsWith("image/")).slice(0, 4 - photos.length);
    const urls = await Promise.all(imgs.map(resizeImage));
    setPhotos((p) => [...p, ...urls].slice(0, 4));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.quantity || !district || !village || !f.harvestDate) { setErr(t("errRequired")); return; }
    const id = uid();
    const error = await act((st) => createListing(st, st.currentUserId, {
      id, crop: f.crop, quantity: Number(f.quantity), unit: f.unit, quality: f.quality, pricePerUnit: f.price ? Number(f.price) : null,
      district: district.trim().slice(0, 50), village: village.trim().slice(0, 60), harvestDate: f.harvestDate, photos,
    }));
    if (error) setErr(error); else navigate({ to: "/listing/$id", params: { id } });
  };

  const label = "block space-y-1 font-semibold";
  return (
    <form onSubmit={submit} className="surface mx-auto max-w-xl space-y-4 p-5">
      <h1 className="text-2xl font-bold">{t("newListing")}</h1>
      <label className={label}>{t("crop")}
        <select className="field" value={f.crop} onChange={(e) => setF({ ...f, crop: e.target.value as CropId })}>
          {CROPS.map((c) => <option key={c} value={c}>{t(c)}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>{t("quantity")}<input className="field" type="number" inputMode="numeric" min={1} value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} /></label>
        <label className={label}>{t("unit")}
          <select className="field" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value as UnitId })}>
            {UNITS.map((u) => <option key={u} value={u}>{t(u)}</option>)}
          </select>
        </label>
      </div>
      <label className={label}>{t("priceOptional")}<input className="field" type="number" inputMode="numeric" min={1} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
      <fieldset className="space-y-1">
        <legend className="font-semibold">{t("quality")}</legend>
        <div className="grid grid-cols-3 gap-2">
          {(["A", "B", "C"] as const).map((q) => (
            <button type="button" key={q} onClick={() => setF({ ...f, quality: q })} className={`btn px-2 text-sm ${f.quality === q ? "btn-primary" : "btn-outline"}`}>{t(`quality${q}`)}</button>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>{t("location")}<input className="field" value={district} onChange={(e) => setF({ ...f, district: e.target.value })} /></label>
        <label className={label}>{t("village")}<input className="field" value={village} onChange={(e) => setF({ ...f, village: e.target.value })} /></label>
      </div>
      <label className={label}>{t("harvestDate")}<input className="field" type="date" value={f.harvestDate} onChange={(e) => setF({ ...f, harvestDate: e.target.value })} /></label>
      <div className="space-y-2">
        <p className="font-semibold">{t("photos")} (max 4)</p>
        <div className="flex flex-wrap gap-2">
          {photos.map((p, i) => (
            <div key={i} className="relative">
              <img src={p} alt="" className="size-20 rounded-lg object-cover" />
              <button type="button" aria-label="Remove photo" onClick={() => setPhotos(photos.filter((_, j) => j !== i))} className="absolute -end-2 -top-2 rounded-full bg-destructive p-1 text-destructive-foreground"><X className="size-3" /></button>
            </div>
          ))}
          {photos.length < 4 && (
            <label className="flex size-20 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-primary text-primary">
              <Camera className="size-6" />
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addPhotos(e.target.files)} />
            </label>
          )}
        </div>
      </div>
      {err && <p className="font-semibold text-destructive">{err}</p>}
      <button className="btn btn-primary w-full text-lg">{t("publish")}</button>
    </form>
  );
}
