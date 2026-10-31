import { describe, expect, it } from "vitest";
import { seed } from "@/lib/store";
import { canSeeContact, createListing, filterListings, emptyFilters, makeOffer, respondToOffer, updateListing, RuleError, validateFairPrice } from "@/lib/rules";

const base = { id: "x", crop: "wheat" as const, quantity: 10, unit: "maund" as const, quality: "A" as const, pricePerUnit: 4000, district: "Okara", village: "V", harvestDate: "2026-11-01", photos: [] };

describe("CropConnect rules", () => {
  it("only farmers can create listings", () => {
    expect(() => createListing(seed(), "b1", base)).toThrow(RuleError);
    expect(createListing(seed(), "f1", base).listings[0]?.farmerId).toBe("f1");
  });
  it("users cannot edit someone else's listing", () => {
    expect(() => updateListing(seed(), "f2", "l1", { status: "sold" })).toThrow(RuleError);
  });
  it("only buyers can make offers", () => {
    expect(() => makeOffer(seed(), "f2", { id: "n", listingId: "l1", pricePerUnit: 3000, quantity: 5, message: "" })).toThrow(RuleError);
  });
  it("only the listing owner can accept an offer", () => {
    expect(() => respondToOffer(seed(), "f2", "o1", "accepted")).toThrow(RuleError);
    expect(respondToOffer(seed(), "f1", "o1", "accepted").offers.find((o) => o.id === "o1")?.status).toBe("accepted");
  });
  it("phone is hidden until an offer is accepted", () => {
    const s = seed();
    expect(canSeeContact(s, "b1", "f1")).toBe(false);
    expect(canSeeContact(respondToOffer(s, "f1", "o1", "accepted"), "b1", "f1")).toBe(true);
  });
  it("has no preset demo crop prices", () => { expect(seed().listings.map(l=>l.pricePerUnit)).toEqual(Array(8).fill(null)); });
  it("seller can omit or enter an asking price", () => { expect(createListing(seed(),"f1",{...base,pricePerUnit:null}).listings[0]?.pricePerUnit).toBeNull(); expect(createListing(seed(),"f1",base).listings[0]?.pricePerUnit).toBe(4000); });
  it("admin cannot set seller transaction prices", () => { const s=seed(); s.users.push({id:"a",role:"admin",name:"Admin",phone:"",district:""}); expect(()=>updateListing(s,"a","l1",{pricePerUnit:5000})).toThrow(RuleError); });
  it("only admins publish guidance", () => { expect(()=>validateFairPrice("buyer",3000,4000,"Market")).toThrow(RuleError); expect(()=>validateFairPrice("farmer",3000,4000,"Market")).toThrow(RuleError); expect(()=>validateFairPrice("admin",3000,4000,"Market")).not.toThrow(); });
  it("guidance requires valid range and source", () => { expect(()=>validateFairPrice("admin",4000,3000,"Market")).toThrow(RuleError); expect(()=>validateFairPrice("admin",3000,4000,"")).toThrow(RuleError); });
  it("filters by max price", () => {
    const s=seed(); const first=s.listings[0]; if(!first) throw new Error("Missing test crop");
    expect(filterListings([{...first,pricePerUnit:400},{...first,id:"high",pricePerUnit:600},{...first,id:"unset",pricePerUnit:null}], { ...emptyFilters, maxPrice: "500" }).map(l=>l.id)).toEqual(["l1"]);
  });
});
