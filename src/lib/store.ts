// Demo data store. Saves to this browser only (localStorage).
// Later, replace these functions with Lovable Cloud database calls.
import { useSyncExternalStore } from "react";
import { RuleError, type State } from "./rules";

const KEY = "cropconnect-demo-v1";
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
      { id: "l1", farmerId: "f1", crop: "wheat", quantity: 200, unit: "maund", quality: "A", pricePerUnit: 3900, district: "Okara", village: "Chak 32/2L", harvestDate: d(-10), photos: [], status: "active", createdAt: d(-3), isDemo: true },
      { id: "l2", farmerId: "f2", crop: "rice", quantity: 150, unit: "maund", quality: "A", pricePerUnit: 7200, district: "Larkana", village: "Ratodero", harvestDate: d(-20), photos: [], status: "active", createdAt: d(-5), isDemo: true },
      { id: "l3", farmerId: "f3", crop: "maize", quantity: 12, unit: "ton", quality: "B", pricePerUnit: 68000, district: "Mardan", village: "Takht Bhai", harvestDate: d(5), photos: [], status: "active", createdAt: d(-2), isDemo: true },
      { id: "l4", farmerId: "f1", crop: "sugarcane", quantity: 900, unit: "maund", quality: "B", pricePerUnit: 425, district: "Okara", village: "Renala Khurd", harvestDate: d(15), photos: [], status: "active", createdAt: d(-1), isDemo: true },
      { id: "l5", farmerId: "f2", crop: "cotton", quantity: 80, unit: "maund", quality: "A", pricePerUnit: 8500, district: "Larkana", village: "Dokri", harvestDate: d(-7), photos: [], status: "active", createdAt: d(-4), isDemo: true },
      { id: "l6", farmerId: "f3", crop: "potato", quantity: 300, unit: "bori", quality: "B", pricePerUnit: 2600, district: "Mardan", village: "Katlang", harvestDate: d(-2), photos: [], status: "active", createdAt: d(-1), isDemo: true },
      { id: "l7", farmerId: "f1", crop: "onion", quantity: 4000, unit: "kg", quality: "C", pricePerUnit: 95, district: "Okara", village: "Depalpur", harvestDate: d(3), photos: [], status: "active", createdAt: d(0), isDemo: true },
      { id: "l8", farmerId: "f2", crop: "tomato", quantity: 2500, unit: "kg", quality: "A", pricePerUnit: 120, district: "Larkana", village: "Bakrani", harvestDate: d(1), photos: [], status: "active", createdAt: d(0), isDemo: true },
    ],
    offers: [
      { id: "o1", listingId: "l1", buyerId: "b1", pricePerUnit: 3800, quantity: 200, message: "Can collect next week.", status: "pending", createdAt: d(-1) },
      { id: "o2", listingId: "l2", buyerId: "b2", pricePerUnit: 7100, quantity: 100, message: "", status: "accepted", createdAt: d(-2) },
    ],
    transport: [
      { id: "t1", userId: "f1", fromVillage: "Chak 32/2L, Okara", toMarket: "Okara Grain Market", date: d(2), spaceTons: 4, note: "Tractor trolley, sharing fuel cost" },
    ],
  };
}

let state: State = seed();
const serverState = seed();
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = JSON.parse(raw);
  } catch { /* ignore broken data */ }
}

function commit(next: State) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { alert("Storage full: try fewer or smaller photos."); }
  listeners.forEach((l) => l());
}

export function useStore(): State {
  return useSyncExternalStore(
    (l) => { load(); listeners.add(l); return () => listeners.delete(l); },
    () => { load(); return state; },
    () => serverState,
  );
}

/** Run a rule; returns an error message or null. */
export function act(op: (s: State) => State): string | null {
  try { commit(op(state)); return null; }
  catch (e) { if (e instanceof RuleError) return e.message; throw e; }
}

export const setCurrentUser = (id: string | null) => commit({ ...state, currentUserId: id });
export const resetDemo = () => commit(seed());
export const uid = () => Math.random().toString(36).slice(2, 10);
export function useCurrentUser() {
  const s = useStore();
  return s.users.find((u) => u.id === s.currentUserId) ?? null;
}

export const COLLECTION_POINTS = [
  { id: "c1", name: "Chak 32/2L Community Godown (Demo)", district: "Okara", crops: "Wheat, Maize", hours: "8am – 5pm" },
  { id: "c2", name: "Ratodero Rice Collection Yard (Demo)", district: "Larkana", crops: "Rice, Cotton", hours: "7am – 4pm" },
  { id: "c3", name: "Takht Bhai Vegetable Point (Demo)", district: "Mardan", crops: "Potato, Onion, Tomato", hours: "6am – 1pm" },
];
