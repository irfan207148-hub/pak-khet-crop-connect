import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

// Every visible word lives here: [English, Urdu]. Add a key to add a new label.
const dict = {
  appName: ["CropConnect Pakistan", "کراپ کنیکٹ پاکستان"],
  tagline: ["Sell your crop directly to buyers. Fair price, no middleman.", "اپنی فصل براہ راست خریداروں کو بیچیں۔ مناسب قیمت، بغیر آڑھتی کے۔"],
  navHome: ["Home", "ہوم"],
  navBrowse: ["Crops", "فصلیں"],
  navSell: ["Sell", "بیچیں"],
  navDashboard: ["Dashboard", "ڈیش بورڈ"],
  navTransport: ["Transport", "ٹرانسپورٹ"],
  navAccount: ["Account", "اکاؤنٹ"],
  demoBanner: ["Demo mode: sample data is saved only on this device. Not connected to a database yet.", "ڈیمو موڈ: نمونہ ڈیٹا صرف اس ڈیوائس پر محفوظ ہے۔ ابھی ڈیٹا بیس سے منسلک نہیں۔"],
  demoTag: ["Demo", "ڈیمو"],
  iAmFarmer: ["I am a Farmer", "میں کسان ہوں"],
  iAmBuyer: ["I am a Buyer", "میں خریدار ہوں"],
  browseCrops: ["Browse crops", "فصلیں دیکھیں"],
  sellCrop: ["Sell my crop", "اپنی فصل بیچیں"],
  howItWorks: ["How it works", "یہ کیسے کام کرتا ہے"],
  step1: ["Farmer lists the crop with photos and price", "کسان تصاویر اور قیمت کے ساتھ فصل لگاتا ہے"],
  step2: ["Buyer sends a price offer", "خریدار قیمت کی پیشکش بھیجتا ہے"],
  step3: ["Farmer accepts, then both can call directly", "کسان قبول کرے، پھر دونوں براہ راست بات کریں"],
  latestListings: ["Latest crops", "نئی فصلیں"],
  search: ["Search crop or place", "فصل یا جگہ تلاش کریں"],
  crop: ["Crop", "فصل"],
  allCrops: ["All crops", "تمام فصلیں"],
  location: ["District", "ضلع"],
  allDistricts: ["All districts", "تمام اضلاع"],
  minPrice: ["Min price (Rs)", "کم از کم قیمت (روپے)"],
  maxPrice: ["Max price (Rs)", "زیادہ سے زیادہ قیمت (روپے)"],
  minQty: ["Min quantity", "کم از کم مقدار"],
  clear: ["Clear filters", "فلٹر صاف کریں"],
  results: ["crops found", "فصلیں ملیں"],
  noResults: ["No crops found. Try fewer filters.", "کوئی فصل نہیں ملی۔ فلٹر کم کریں۔"],
  quantity: ["Quantity", "مقدار"],
  unit: ["Unit", "اکائی"],
  quality: ["Quality", "معیار"],
  price: ["Asking price (Rs per unit)", "مطلوبہ قیمت (روپے فی اکائی)"],
  village: ["Village / Area", "گاؤں / علاقہ"],
  harvestDate: ["Harvest date", "کٹائی کی تاریخ"],
  photos: ["Photos", "تصاویر"],
  per: ["per", "فی"],
  farmer: ["Farmer", "کسان"],
  buyer: ["Buyer", "خریدار"],
  qualityA: ["A – Best", "اے – بہترین"],
  qualityB: ["B – Good", "بی – اچھا"],
  qualityC: ["C – Average", "سی – درمیانہ"],
  makeOffer: ["Make an offer", "پیشکش کریں"],
  yourPrice: ["Your price (Rs per unit)", "آپ کی قیمت (روپے فی اکائی)"],
  message: ["Message (optional)", "پیغام (اختیاری)"],
  sendOffer: ["Send offer", "پیشکش بھیجیں"],
  offerSent: ["Offer sent! The farmer will reply soon.", "پیشکش بھیج دی گئی! کسان جلد جواب دے گا۔"],
  contact: ["Contact", "رابطہ"],
  contactLocked: ["Phone number is shown after the farmer accepts an offer.", "پیشکش قبول ہونے کے بعد فون نمبر نظر آئے گا۔"],
  call: ["Call", "کال کریں"],
  whatsapp: ["WhatsApp", "واٹس ایپ"],
  loginToOffer: ["Register as a buyer to make an offer", "پیشکش کے لیے بطور خریدار رجسٹر کریں"],
  offers: ["Offers", "پیشکشیں"],
  accept: ["Accept", "قبول کریں"],
  reject: ["Reject", "رد کریں"],
  pending: ["Waiting", "زیر غور"],
  accepted: ["Accepted", "قبول شدہ"],
  rejected: ["Rejected", "رد شدہ"],
  myListings: ["My crops", "میری فصلیں"],
  incomingOffers: ["Offers received", "موصول پیشکشیں"],
  myOffers: ["My offers", "میری پیشکشیں"],
  markSold: ["Mark sold", "فروخت شدہ کریں"],
  markActive: ["Make available", "دوبارہ دستیاب کریں"],
  remove: ["Delete", "حذف کریں"],
  sold: ["Sold", "فروخت شدہ"],
  active: ["Available", "دستیاب"],
  noListings: ["You have no crops listed yet.", "آپ نے ابھی کوئی فصل نہیں لگائی۔"],
  noOffers: ["No offers yet.", "ابھی کوئی پیشکش نہیں۔"],
  registerTitle: ["Create your account", "اپنا اکاؤنٹ بنائیں"],
  name: ["Full name", "پورا نام"],
  phone: ["Mobile number", "موبائل نمبر"],
  business: ["Business name (optional)", "کاروبار کا نام (اختیاری)"],
  create: ["Create account", "اکاؤنٹ بنائیں"],
  demoAccounts: ["Or try a demo account", "یا ڈیمو اکاؤنٹ آزمائیں"],
  signedInAs: ["Signed in as", "آپ بطور"],
  logout: ["Sign out", "سائن آؤٹ"],
  resetDemo: ["Reset demo data", "ڈیمو ڈیٹا ری سیٹ کریں"],
  needAccount: ["Please register or choose a demo account first.", "پہلے رجسٹر کریں یا ڈیمو اکاؤنٹ چنیں۔"],
  goRegister: ["Register / Sign in", "رجسٹر / سائن ان"],
  farmersOnly: ["Only farmers can list crops. Please use a farmer account.", "صرف کسان فصل لگا سکتے ہیں۔ کسان اکاؤنٹ استعمال کریں۔"],
  newListing: ["List a new crop", "نئی فصل لگائیں"],
  publish: ["Publish listing", "فصل شائع کریں"],
  transportTitle: ["Shared transport & collection points", "مشترکہ ٹرانسپورٹ اور کلیکشن پوائنٹس"],
  transportIntro: ["Optional: share a truck with nearby farmers to cut costs.", "اختیاری: خرچ کم کرنے کے لیے قریبی کسانوں کے ساتھ ٹرک شیئر کریں۔"],
  collectionPoints: ["Village collection points", "گاؤں کے کلیکشن پوائنٹس"],
  sharedTransport: ["Shared transport", "مشترکہ ٹرانسپورٹ"],
  offerSpace: ["Share space in a vehicle", "گاڑی میں جگہ شیئر کریں"],
  from: ["From village", "گاؤں سے"],
  to: ["To market / mandi", "منڈی تک"],
  date: ["Date", "تاریخ"],
  space: ["Free space (tons)", "خالی جگہ (ٹن)"],
  note: ["Note", "نوٹ"],
  post: ["Post", "شائع کریں"],
  errPhone: ["Enter a valid number like 03001234567", "درست نمبر لکھیں جیسے 03001234567"],
  errRequired: ["Please fill all required fields", "تمام ضروری خانے پُر کریں"],
  total: ["Total", "کل"],
  back: ["Back", "واپس"],
  dashFarmer: ["Farmer dashboard", "کسان ڈیش بورڈ"],
  dashBuyer: ["Buyer dashboard", "خریدار ڈیش بورڈ"],
  open: ["Open", "اوقات"],
  maund: ["Maund (40 kg)", "من (40 کلو)"],
  kg: ["Kg", "کلو"],
  ton: ["Ton", "ٹن"],
  bori: ["Bag (50 kg)", "بوری (50 کلو)"],
  wheat: ["Wheat", "گندم"],
  rice: ["Rice", "چاول"],
  maize: ["Maize", "مکئی"],
  sugarcane: ["Sugarcane", "گنا"],
  cotton: ["Cotton", "کپاس"],
  potato: ["Potato", "آلو"],
  onion: ["Onion", "پیاز"],
  tomato: ["Tomato", "ٹماٹر"],
} as const;

export type TKey = keyof typeof dict;
export type Lang = "en" | "ur";

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string };
const LangContext = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (k) => dict[k][0] });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const saved = localStorage.getItem("cropconnect-lang");
    if (saved === "ur" || saved === "en") setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
  }, [lang]);
  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("cropconnect-lang", l);
  };
  const t = (k: TKey) => dict[k][lang === "ur" ? 1 : 0];
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export const useT = () => useContext(LangContext);
