import { supabase } from "@/integrations/supabase/client";
import type { Listing, Offer, TransportPost } from "./rules";

export const listingRow = (l: Listing) => ({ id: l.id, farmer_id: l.farmerId, crop: l.crop, quantity: l.quantity, unit: l.unit, quality: l.quality, price_per_unit: l.pricePerUnit, district: l.district, village: l.village, harvest_date: l.harvestDate, photos: l.photos, status: l.status, created_at: l.createdAt });
export const offerRow = (o: Offer) => ({ id: o.id, listing_id: o.listingId, buyer_id: o.buyerId, price_per_unit: o.pricePerUnit, quantity: o.quantity, message: o.message, status: o.status, created_at: o.createdAt });
export const transportRow = (p: TransportPost) => ({ id: p.id, user_id: p.userId, from_village: p.fromVillage, to_market: p.toMarket, date: p.date, space_tons: p.spaceTons, note: p.note });
export function check(result: { error: { message: string } | null }) { if (result.error) throw new Error(result.error.message); }
export async function verifiedIdentity() { const { data } = await supabase.auth.getUser(); return data.user; }