import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { useT } from "@/lib/i18n";
import { CROP_EMOJI, formatPKR, type Listing } from "@/lib/rules";

export function CropPhoto({ listing, className = "" }: { listing: Listing; className?: string }) {
  if (listing.photos[0]) return <img src={listing.photos[0]} alt={listing.crop} loading="lazy" className={`object-cover ${className}`} />;
  return <div className={`flex items-center justify-center bg-secondary text-6xl ${className}`}>{CROP_EMOJI[listing.crop]}</div>;
}

export function ListingCard({ listing }: { listing: Listing }) {
  const { t } = useT();
  return (
    <Link to="/listing/$id" params={{ id: listing.id }} className="surface block overflow-hidden transition hover:-translate-y-0.5">
      <div className="relative">
        <CropPhoto listing={listing} className="h-40 w-full" />
        {listing.isDemo && <span className="absolute start-2 top-2 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">{t("demoTag")}</span>}
      </div>
      <div className="space-y-1 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-lg font-bold">{t(listing.crop)}</h3>
          <span className="text-sm text-muted-foreground">{t("quality")}: {listing.quality}</span>
        </div>
        <p className="text-xl font-bold text-primary">{listing.pricePerUnit === null ? t("priceUnset") : formatPKR(listing.pricePerUnit)} <span className="text-sm font-normal text-muted-foreground">{listing.pricePerUnit !== null && <>{t("per")} {t(listing.unit)}</>}</span></p>
        <p className="text-sm">{listing.quantity.toLocaleString()} × {t(listing.unit)}</p>
        <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-4" />{listing.village}, {listing.district}</p>
      </div>
    </Link>
  );
}
