// Pure business rules. No browser code here, so they are easy to test.
// When the database is connected, the same rules are enforced by
// Row Level Security policies in supabase/schema.sql.

export type Role = "farmer" | "buyer" | "admin";
export type CropId = "wheat" | "rice" | "maize" | "sugarcane" | "cotton" | "potato" | "onion" | "tomato";
export type UnitId = "maund" | "kg" | "ton" | "bori";
export type Quality = "A" | "B" | "C";

export const CROPS: CropId[] = ["wheat", "rice", "maize", "sugarcane", "cotton", "potato", "onion", "tomato"];
export const UNITS: UnitId[] = ["maund", "kg", "ton", "bori"];
export const UNIT_KG: Record<UnitId, number> = { maund: 40, kg: 1, ton: 1000, bori: 50 };
export const CROP_EMOJI: Record<CropId, string> = {
  wheat: "🌾", rice: "🍚", maize: "🌽", sugarcane: "🎋", cotton: "☁️", potato: "🥔", onion: "🧅", tomato: "🍅",
};

export interface User { id: string; role: Role; name: string; phone: string; district: string; village?: string; business?: string; isDemo?: boolean }
export interface Listing {
  id: string; farmerId: string; crop: CropId; quantity: number; unit: UnitId; quality: Quality;
  pricePerUnit: number | null; district: string; village: string; harvestDate: string; photos: string[];
  status: "active" | "sold"; createdAt: string; isDemo?: boolean;
}
export interface Offer { id: string; listingId: string; buyerId: string; pricePerUnit: number; quantity: number; message: string; status: "pending" | "accepted" | "rejected"; createdAt: string }
export interface TransportPost { id: string; userId: string; fromVillage: string; toMarket: string; date: string; spaceTons: number; note: string }
export interface State { users: User[]; listings: Listing[]; offers: Offer[]; transport: TransportPost[]; currentUserId: string | null }

export class RuleError extends Error {}

const me = (s: State, userId: string | null) => {
  const u = s.users.find((x) => x.id === userId);
  if (!u) throw new RuleError("Please sign in first");
  return u;
};

export function formatPKR(n: number) {
  return "Rs " + Math.round(n).toLocaleString("en-PK");
}

export function createListing(s: State, userId: string | null, data: Omit<Listing, "farmerId" | "status" | "createdAt">): State {
  const u = me(s, userId);
  if (u.role !== "farmer") throw new RuleError("Only farmers can list crops");
  if (!Number.isFinite(data.quantity) || data.quantity <= 0 || (data.pricePerUnit !== null && (!Number.isFinite(data.pricePerUnit) || data.pricePerUnit <= 0))) throw new RuleError("Quantity and price must be more than zero");
  const listing: Listing = { ...data, farmerId: u.id, status: "active", createdAt: new Date().toISOString() };
  return { ...s, listings: [listing, ...s.listings] };
}

export function updateListing(s: State, userId: string | null, listingId: string, patch: Partial<Pick<Listing, "status" | "pricePerUnit" | "quantity">>): State {
  const u = me(s, userId);
  const l = s.listings.find((x) => x.id === listingId);
  if (!l || l.farmerId !== u.id) throw new RuleError("You can only edit your own listings");
  if (patch.quantity !== undefined && (!Number.isFinite(patch.quantity) || patch.quantity <= 0)) throw new RuleError("Check your quantity");
  if (patch.pricePerUnit !== undefined && patch.pricePerUnit !== null && (!Number.isFinite(patch.pricePerUnit) || patch.pricePerUnit <= 0)) throw new RuleError("Check your price");
  return { ...s, listings: s.listings.map((x) => (x.id === listingId ? { ...x, ...patch } : x)) };
}

export function deleteListing(s: State, userId: string | null, listingId: string): State {
  const u = me(s, userId);
  const l = s.listings.find((x) => x.id === listingId);
  if (!l || l.farmerId !== u.id) throw new RuleError("You can only delete your own listings");
  return { ...s, listings: s.listings.filter((x) => x.id !== listingId), offers: s.offers.filter((o) => o.listingId !== listingId) };
}

export function makeOffer(s: State, userId: string | null, offer: Omit<Offer, "buyerId" | "status" | "createdAt">): State {
  const u = me(s, userId);
  if (u.role !== "buyer") throw new RuleError("Only buyers can make offers");
  const l = s.listings.find((x) => x.id === offer.listingId);
  if (!l || l.status !== "active") throw new RuleError("This crop is no longer available");
  if (!Number.isFinite(offer.pricePerUnit) || !Number.isFinite(offer.quantity) || offer.pricePerUnit <= 0 || offer.quantity <= 0 || offer.quantity > l.quantity) throw new RuleError("Check your price and quantity");
  const o: Offer = { ...offer, buyerId: u.id, status: "pending", createdAt: new Date().toISOString() };
  return { ...s, offers: [o, ...s.offers] };
}

export function respondToOffer(s: State, userId: string | null, offerId: string, status: "accepted" | "rejected"): State {
  const u = me(s, userId);
  const o = s.offers.find((x) => x.id === offerId);
  const l = o && s.listings.find((x) => x.id === o.listingId);
  if (!o || !l || l.farmerId !== u.id) throw new RuleError("Only the crop owner can answer this offer");
  if (o.status !== "pending") throw new RuleError("This offer was already answered");
  return { ...s, offers: s.offers.map((x) => (x.id === offerId ? { ...x, status } : x)) };
}

/** Phone numbers are private: visible only to yourself, or between a farmer and buyer with an accepted offer. */
export function canSeeContact(s: State, viewerId: string | null, otherUserId: string): boolean {
  if (!viewerId) return false;
  if (viewerId === otherUserId) return true;
  return s.offers.some((o) => {
    if (o.status !== "accepted") return false;
    const l = s.listings.find((x) => x.id === o.listingId);
    if (!l) return false;
    return (o.buyerId === viewerId && l.farmerId === otherUserId) || (o.buyerId === otherUserId && l.farmerId === viewerId);
  });
}

export interface Filters { q: string; crop: string; district: string; minPrice: string; maxPrice: string; minQty: string }
export const emptyFilters: Filters = { q: "", crop: "", district: "", minPrice: "", maxPrice: "", minQty: "" };

export function filterListings(listings: Listing[], f: Filters): Listing[] {
  const q = f.q.trim().toLowerCase();
  return listings.filter((l) => {
    if (l.status !== "active") return false;
    if (f.crop && l.crop !== f.crop) return false;
    if (f.district && l.district !== f.district) return false;
    if (f.minPrice && (l.pricePerUnit === null || l.pricePerUnit < Number(f.minPrice))) return false;
    if (f.maxPrice && (l.pricePerUnit === null || l.pricePerUnit > Number(f.maxPrice))) return false;
    if (f.minQty && l.quantity < Number(f.minQty)) return false;
    if (q && ![l.crop, l.district, l.village].some((v) => v.toLowerCase().includes(q))) return false;
    return true;
  });
}

export const PHONE_RE = /^03\d{9}$/;

export function validateFairPrice(role: Role | undefined, min: number, max: number, source: string) {
  if (role !== "admin") throw new RuleError("Admin access required");
  if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max < min || !source.trim()) throw new RuleError("Check the price range and source");
}
