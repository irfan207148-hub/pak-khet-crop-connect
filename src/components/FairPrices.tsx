import { useQuery } from "@tanstack/react-query";
import { getFairPrices } from "@/lib/fair-prices";
import { formatPKR, type CropId, type UnitId } from "@/lib/rules";
import { useT } from "@/lib/i18n";
export function FairPrices() {
  const {t}=useT(); const {data=[]}=useQuery({queryKey:["fair-prices"],queryFn:getFairPrices});
  return <section className="space-y-3"><h2 className="text-2xl font-bold">{t("fairPrice")}</h2><p className="text-sm text-muted-foreground">{t("guidanceOnly")}</p>{data.length===0?<p>{t("noGuidance")}</p>:<div className="grid gap-3 md:grid-cols-3">{data.map(p=><div className="border-b py-3" key={p.id}><h3 className="font-bold">{t(p.crop as CropId)} · {p.district}</h3><p className="font-semibold text-primary">{formatPKR(p.min_price)} – {formatPKR(p.max_price)} {t("per")} {t(p.unit as UnitId)}</p><p className="text-sm text-muted-foreground">{p.source} · {p.as_of}</p></div>)}</div>}</section>;
}