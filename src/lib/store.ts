import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { type State, type Role, type CropId, type UnitId, type Quality } from "./rules";
import { check, listingRow, offerRow, transportRow, verifiedIdentity } from "./marketplace";
const d = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

export function seed(): State {
  return {
    currentUserId: null,
    users: [
      { id: "f1", role: "farmer", name: "Muhammad Aslam (Demo)", phone: "03001234501", district: "Okara", village: "Chak 32/2L", isDemo: true },
      { id: "f2", role: "farmer", name: "Bibi Zainab (Demo)", phone: "03001234502", district: "Larkana", village: "Ratodero", isDemo: true },
      { id: "f3", role: "farmer", name: "Gul Khan (Demo)", phone: "03001234503", district: "Mardan", village: "Takht Bhai", isDemo: true },
      { id: "b1", role: "buyer", name: "Al-Noor Flour Mills (Demo)", phone: "03001234504", district: "Lahore", business: "Flour mill", isDemo: true },
      { id: "b2", role: "buyer", name: "Sindh Rice Traders (Demo)", phone: "03001234505", district: "Hyderabad", business: "Rice exporter", isDemo: true },
    ],
    listings: [
      { id: "l1", farmerId: "f1", crop: "wheat", quantity: 200, unit: "maund", quality: "A", pricePerUnit: null, district: "Okara", village: "Chak 32/2L", harvestDate: d(-10), photos: [], status: "active", createdAt: d(-3), isDemo: true },
      { id: "l2", farmerId: "f2", crop: "rice", quantity: 150, unit: "maund", quality: "A", pricePerUnit: null, district: "Larkana", village: "Ratodero", harvestDate: d(-20), photos: [], status: "active", createdAt: d(-5), isDemo: true },
      { id: "l3", farmerId: "f3", crop: "maize", quantity: 12, unit: "ton", quality: "B", pricePerUnit: null, district: "Mardan", village: "Takht Bhai", harvestDate: d(5), photos: [], status: "active", createdAt: d(-2), isDemo: true },
      { id: "l4", farmerId: "f1", crop: "sugarcane", quantity: 900, unit: "maund", quality: "B", pricePerUnit: null, district: "Okara", village: "Renala Khurd", harvestDate: d(15), photos: [], status: "active", createdAt: d(-1), isDemo: true },
      { id: "l5", farmerId: "f2", crop: "cotton", quantity: 80, unit: "maund", quality: "A", pricePerUnit: null, district: "Larkana", village: "Dokri", harvestDate: d(-7), photos: [], status: "active", createdAt: d(-4), isDemo: true },
      { id: "l6", farmerId: "f3", crop: "potato", quantity: 300, unit: "bori", quality: "B", pricePerUnit: null, district: "Mardan", village: "Katlang", harvestDate: d(-2), photos: [], status: "active", createdAt: d(-1), isDemo: true },
      { id: "l7", farmerId: "f1", crop: "onion", quantity: 4000, unit: "kg", quality: "C", pricePerUnit: null, district: "Okara", village: "Depalpur", harvestDate: d(3), photos: [], status: "active", createdAt: d(0), isDemo: true },
      { id: "l8", farmerId: "f2", crop: "tomato", quantity: 2500, unit: "kg", quality: "A", pricePerUnit: null, district: "Larkana", village: "Bakrani", harvestDate: d(1), photos: [], status: "active", createdAt: d(0), isDemo: true },
    ],
    offers: [
      { id: "o1", listingId: "l1", buyerId: "b1", pricePerUnit: 3800, quantity: 200, message: "", status: "pending", createdAt: d(-1) },
      { id: "o2", listingId: "l2", buyerId: "b2", pricePerUnit: 7100, quantity: 100, message: "", status: "accepted", createdAt: d(-2) },
    ],
    transport: [],
  };
}

const empty: State = { users: [], listings: [], offers: [], transport: [], currentUserId: null };
let state: State = empty;
const listeners = new Set<() => void>();
let refreshVersion = 0;
export function storeSnapshot() { return state; }
export function notify() { listeners.forEach((l) => l()); }
export async function refreshStore() {
  const version = ++refreshVersion;
  const identity = await verifiedIdentity();
  const [profiles, listings, offers, contacts, roles, transport] = await Promise.all([
    supabase.from("profiles").select("*"), supabase.from("listings").select("*"),
    identity ? supabase.from("offers").select("*") : Promise.resolve({ data: [], error: null }),
    identity ? supabase.from("private_contacts").select("*") : Promise.resolve({ data: [], error: null }),
    identity ? supabase.from("user_roles").select("*") : Promise.resolve({ data: [], error: null }),
    supabase.from("transport_posts").select("*"),
  ]);
  for (const r of [profiles,listings,offers,contacts,roles,transport]) check(r);
  if (version !== refreshVersion) return;
  state = {
    currentUserId: identity?.id ?? null,
    users: (profiles.data ?? []).map((p) => ({ id: p.id, name: p.name, district: p.district, ...(p.village ? {village:p.village} : {}), ...(p.business ? {business:p.business} : {}), phone: contacts.data?.find(c => c.user_id === p.id)?.phone ?? "", role: (roles.data?.find(r => r.user_id === p.id && r.role === "admin")?.role ?? roles.data?.find(r => r.user_id === p.id)?.role ?? "farmer") as Role })),
    listings: (listings.data ?? []).map(l => ({ id: l.id, farmerId: l.farmer_id, crop: l.crop as CropId, quantity: l.quantity, unit: l.unit as UnitId, quality: l.quality as Quality, pricePerUnit: l.price_per_unit, district: l.district, village: l.village, harvestDate: l.harvest_date, photos: l.photos, status: l.status as "active" | "sold", createdAt: l.created_at })),
    offers: (offers.data ?? []).map(o => ({ id: o.id, listingId: o.listing_id, buyerId: o.buyer_id, pricePerUnit: o.price_per_unit, quantity: o.quantity, message: o.message, status: o.status as "pending" | "accepted" | "rejected", createdAt: o.created_at })),
    transport: (transport.data ?? []).map(p => ({ id: p.id, userId: p.user_id, fromVillage: p.from_village, toMarket: p.to_market, date: p.date, spaceTons: p.space_tons, note: p.note })),
  };
  notify();
}
export function clearStore() { ++refreshVersion; state = empty; notify(); }
export function useStore(): State { return useSyncExternalStore(l => { listeners.add(l); return () => listeners.delete(l); }, () => state, () => empty); }
export async function act(op: (s: State) => State): Promise<string | null> {
  try {
    const identity = await verifiedIdentity();
    if (!identity || identity.id !== state.currentUserId) throw new Error("Please sign in first");
    const prev = state;
    const next = op(prev);
    for (const l of next.listings) {
      const old = prev.listings.find(x => x.id === l.id);
      if (!old) check(await supabase.from("listings").insert(listingRow(l)));
      else if (old !== l) check(await supabase.from("listings").update({ status: l.status, price_per_unit: l.pricePerUnit, quantity: l.quantity }).eq("id",l.id));
    }
    for (const l of prev.listings) if (!next.listings.some(x=>x.id===l.id)) check(await supabase.from("listings").delete().eq("id",l.id));
    for (const o of next.offers) {
      const old = prev.offers.find(x=>x.id===o.id);
      if (!old) check(await supabase.from("offers").insert(offerRow(o)));
      else if (old !== o) check(await supabase.from("offers").update({status:o.status}).eq("id",o.id));
    }
    for (const p of next.transport) if (!prev.transport.some(x=>x.id===p.id)) check(await supabase.from("transport_posts").insert(transportRow(p)));
    await refreshStore();
    return null;
  } catch (e) { return e instanceof Error ? e.message : "Please try again"; }
}
export const uid = () => crypto.randomUUID();
export function useCurrentUser() { const s = useStore(); return s.users.find(u => u.id === s.currentUserId) ?? null; }

export const COLLECTION_POINTS = [
  { id: "c1", name: "Chak 32/2L Community Godown (Demo)", district: "Okara", crops: "Wheat, Maize", hours: "8am – 5pm" },
  { id: "c2", name: "Ratodero Rice Collection Yard (Demo)", district: "Larkana", crops: "Rice, Cotton", hours: "7am – 4pm" },
  { id: "c3", name: "Takht Bhai Vegetable Point (Demo)", district: "Mardan", crops: "Potato, Onion, Tomato", hours: "6am – 1pm" },
];
