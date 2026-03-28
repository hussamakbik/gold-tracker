"use client";

import { useEffect, useMemo, useState } from "react";
import DatePicker from "react-datepicker";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";
import AuthForm from "@/components/AuthForm";

type Holding = {
  id: number;
  purchase_date: string;
  weight_label: string;
  weight_grams: number;
  brand: string;
  shop: string;
  item_serial_number: string;
  purchase_price_per_gram_aed: number;
  purchase_total_aed: number;
};

type DisplayHolding = Holding & {
  serialNumber: number;
};

const USD_AED_RATE = 3.65;
const OUNCE_GRAMS = 31.1034768;

const weightOptions = [
  { label: "10 g", grams: 10 },
  { label: "20 g", grams: 20 },
  { label: "1 oz", grams: OUNCE_GRAMS },
  { label: "50 g", grams: 50 },
  { label: "100 g", grams: 100 },
];


const brandOptions = ["Valcambi", "PAMP", "Emirates Gold"];

function formatNumber(value: number, maxFractionDigits = 2) {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  });
}

function formatAed(value: number, maxFractionDigits = 2) {
  return `AED ${formatNumber(value, maxFractionDigits)}`;
}

function formatUsd(value: number, maxFractionDigits = 2) {
  return `USD ${formatNumber(value, maxFractionDigits)}`;
}

function formatPercent(value: number, maxFractionDigits = 2) {
  return `${formatNumber(value, maxFractionDigits)}%`;
}

function formatSignedAed(value: number, maxFractionDigits = 2) {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}AED ${formatNumber(Math.abs(value), maxFractionDigits)}`;
}

function formatWeight(weightLabel: string, weightGrams: number) {
  if (weightLabel === "1 oz") return "1 oz";
  return `${formatNumber(weightGrams, 3)} g`;
}

function formatDateForStorage(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-GB");
}

function formatDateTimeFromIso(dateString: string) {
  return new Date(dateString).toLocaleString("en-GB", {
    hour12: false,
  });
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4 animate-pulse">
      <div className="mb-3 h-3 w-24 rounded bg-gray-700" />
      <div className="h-6 w-32 rounded bg-gray-600" />
    </div>
  );
}

function SkeletonStats() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
      {Array.from({ length: 7 }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
}

function SkeletonPriceSection() {
  return (
    <section className="rounded-2xl border border-gray-800 bg-gray-900 p-4 mb-8 animate-pulse">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-end">
        <div className="rounded-xl bg-black border border-gray-700 p-4">
          <div className="mb-3 h-3 w-28 rounded bg-gray-700" />
          <div className="h-8 w-40 rounded bg-gray-600" />
          <div className="mt-4 space-y-2">
            <div className="h-3 w-32 rounded bg-gray-700" />
            <div className="h-3 w-48 rounded bg-gray-700" />
            <div className="h-3 w-36 rounded bg-gray-700" />
          </div>
        </div>

        <div>
          <div className="mb-2 h-3 w-40 rounded bg-gray-700" />
          <div className="h-12 w-full rounded-xl bg-black border border-gray-700" />
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="h-12 flex-1 rounded-xl bg-gray-700" />
          <div className="h-12 flex-1 rounded-xl bg-gray-800" />
          <div className="h-12 flex-1 rounded-xl bg-gray-800" />
        </div>
      </div>
    </section>
  );
}

function SkeletonFormSection() {
  return (
    <section className="rounded-2xl border border-gray-800 bg-gray-900 p-4 mb-8 animate-pulse">
      <div className="mb-4 h-6 w-32 rounded bg-gray-700" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-4">
        {Array.from({ length: 7 }).map((_, index) => (
          <div key={index} className="h-12 rounded-xl bg-black border border-gray-700" />
        ))}
      </div>

      <div className="mt-4 flex flex-col sm:flex-row gap-3">
        <div className="h-10 w-32 rounded-xl bg-gray-700" />
        <div className="h-10 w-24 rounded-xl bg-gray-800" />
      </div>
    </section>
  );
}

function SkeletonHoldingsSection() {
  return (
    <section className="rounded-2xl border border-gray-800 bg-gray-900 p-4 animate-pulse">
      <div className="mb-4 h-6 w-24 rounded bg-gray-700" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-gray-800 bg-black p-4 space-y-4"
          >
            <div className="h-4 w-32 rounded bg-gray-700" />
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 6 }).map((_, innerIndex) => (
                <div
                  key={innerIndex}
                  className="h-16 rounded-xl border border-gray-800 bg-gray-900"
                />
              ))}
            </div>
            <div className="flex gap-2">
              <div className="h-10 flex-1 rounded-xl bg-gray-700" />
              <div className="h-10 flex-1 rounded-xl bg-gray-800" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}


export default function HomePage() {
  const [savedGoldPrice, setSavedGoldPrice] = useState<number>(0);
  const [goldPriceInput, setGoldPriceInput] = useState("");
  const [savedOuncePriceUsd, setSavedOuncePriceUsd] = useState<number>(0);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [purchaseDate, setPurchaseDate] = useState<Date | null>(null);
  const [selectedWeightLabel, setSelectedWeightLabel] = useState("");
  const [brand, setBrand] = useState("");
  const [shop, setShop] = useState("");
  const [itemSerialNumber, setItemSerialNumber] = useState("");
  const [purchasePricePerGramAed, setPurchasePricePerGramAed] = useState("");
  const [purchaseTotalAed, setPurchaseTotalAed] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingPrice, setIsSavingPrice] = useState(false);
const [isFetchingGoldPrice, setIsFetchingGoldPrice] = useState(false);
const [lastPriceUpdateSource, setLastPriceUpdateSource] = useState<
  "auto" | "manual" | null
>(null);
const [lastPriceUpdatedAt, setLastPriceUpdatedAt] = useState<string | null>(null);
const [sourceLastUpdateDate, setSourceLastUpdateDate] = useState<string | null>(null);
const [sourceLastUpdateTime, setSourceLastUpdateTime] = useState<string | null>(null);

  const [isSavingHolding, setIsSavingHolding] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showToast, setShowToast] = useState(false);

  



  useEffect(() => {
  let isMounted = true;

  async function initializeApp() {
    setIsAuthLoading(true);

    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (!isMounted) return;

    if (error) {
      console.error("Session error:", error);
      setUser(null);
      setIsAuthLoading(false);
      return;
    }

    setUser(session?.user ?? null);
    setIsAuthLoading(false);
  }

  initializeApp();

  const {
  data: { subscription },
} = supabase.auth.onAuthStateChange((_event, session) => {
  if (!isMounted) return;

  setErrorMessage("");
  setSuccessMessage("");
  setUser(session?.user ?? null);
  setIsAuthLoading(false);
});

  return () => {
    isMounted = false;
    subscription.unsubscribe();
  };
}, []);

useEffect(() => {
  if (isAuthLoading) return;

  loadInitialData(user);
}, [user, isAuthLoading]);

useEffect(() => {
  if (successMessage) {
    setShowToast(true);

    const timer = setTimeout(() => {
      setShowToast(false);
      setSuccessMessage("");
    }, 2500);

    return () => clearTimeout(timer);
  }
}, [successMessage]);

async function loadInitialData(currentUser: User | null) {
  if (holdings.length === 0 && !isFetchingGoldPrice && !isSavingPrice) {
    setIsLoading(true);
  }

  setErrorMessage("");

  if (!currentUser) {
    setHoldings([]);
    setSavedGoldPrice(0);
    setSavedOuncePriceUsd(0);
    setGoldPriceInput("");
    setLastPriceUpdateSource(null);
    setLastPriceUpdatedAt(null);
    setSourceLastUpdateDate(null);
    setSourceLastUpdateTime(null);
    setIsLoading(false);
    return;
  }

  try {
    const holdingsQuery = supabase
      .from("holdings")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("purchase_date", { ascending: false })
      .order("id", { ascending: false });

    const settingsQuery = supabase
      .from("settings")
      .select("*")
      .eq("id", 1)
      .single();

    const [
      { data: holdingsData, error: holdingsError },
      { data: settingsData, error: settingsError },
    ] = await Promise.all([holdingsQuery, settingsQuery]);

    if (holdingsError) throw holdingsError;
    if (settingsError) throw settingsError;

    setHoldings((holdingsData as Holding[]) ?? []);

    const currentGoldPrice = Number(settingsData?.current_gold_price_aed ?? 0);
    const currentOuncePrice = Number(settingsData?.current_ounce_price_usd ?? 0);

    setSavedGoldPrice(currentGoldPrice);
    setSavedOuncePriceUsd(currentOuncePrice);

    if (!goldPriceInput) {
      setGoldPriceInput(currentGoldPrice > 0 ? String(currentGoldPrice) : "");
    }

    const sourceValue = settingsData?.last_update_source;
    const normalizedSource =
      sourceValue === "auto" || sourceValue === "manual" ? sourceValue : null;

    setLastPriceUpdateSource(normalizedSource);
    setLastPriceUpdatedAt(settingsData?.last_updated_at ?? null);
    setSourceLastUpdateDate(settingsData?.source_last_update_date ?? null);
    setSourceLastUpdateTime(settingsData?.source_last_update_time ?? null);
  } catch (error: unknown) {
    console.error("Load error:", error);

    if (error instanceof Error) {
      setErrorMessage(`صار خطأ أثناء تحميل البيانات: ${error.message}`);
    } else {
      setErrorMessage("صار خطأ أثناء تحميل البيانات من قاعدة البيانات.");
    }
  } finally {
    setIsLoading(false);
  }
}


  const currentGramPriceAed = savedGoldPrice;
  const currentOuncePriceUsd = savedOuncePriceUsd;

  const totalWeightGrams = useMemo(
    () => holdings.reduce((sum, item) => sum + Number(item.weight_grams), 0),
    [holdings]
  );
  
  const totalPurchaseCostAed = useMemo(
    () => holdings.reduce((sum, item) => sum + Number(item.purchase_total_aed), 0),
    [holdings]
  );
  
  const totalCurrentValueAed = totalWeightGrams * currentGramPriceAed;
  const totalCurrentValueUsd = totalCurrentValueAed / USD_AED_RATE;
  const totalProfitAed = totalCurrentValueAed - totalPurchaseCostAed;
  const totalProfitUsd = totalProfitAed / USD_AED_RATE;
  const totalProfitPercent =
    totalPurchaseCostAed > 0
      ? (totalProfitAed / totalPurchaseCostAed) * 100
      : 0;

      

  const displayHoldings: DisplayHolding[] = useMemo(() => {
    

    const sortedAscending = [...holdings].sort((a, b) => {
      const dateDiff =
        new Date(a.purchase_date).getTime() - new Date(b.purchase_date).getTime();

      if (dateDiff !== 0) return dateDiff;
      return a.id - b.id;
    });

    const serialMap = new Map<number, number>();
    sortedAscending.forEach((item, index) => {
      serialMap.set(item.id, index + 1);
    });

    const sortedDescending = [...holdings].sort((a, b) => {
      const dateDiff =
        new Date(b.purchase_date).getTime() - new Date(a.purchase_date).getTime();

      if (dateDiff !== 0) return dateDiff;
      return b.id - a.id;
    });

    return sortedDescending.map((item) => ({
      ...item,
      serialNumber: serialMap.get(item.id) ?? 0,
    }));
  }, [holdings]);

 async function saveCurrentGoldPrice() {
  if (!user) {
    setErrorMessage("يجب تسجيل الدخول أولًا.");
    setSuccessMessage("");
    return;
  }

  const trimmed = goldPriceInput.trim();

  if (!trimmed) {
    alert("أدخل سعر الغرام الجديد أولًا");
    return;
  }

  const parsed = Number(trimmed);

  if (Number.isNaN(parsed) || parsed <= 0) {
    alert("أدخل سعر غرام صحيح أكبر من صفر");
    return;
  }

  setIsSavingPrice(true);
  setErrorMessage("");
  setSuccessMessage("");

  try {
    const nowIso = new Date().toISOString();

    const { error } = await supabase
      .from("settings")
      .update({
        current_gold_price_aed: parsed,
        current_ounce_price_usd: null,
        last_update_source: "manual",
        last_updated_at: nowIso,
        source_last_update_date: null,
        source_last_update_time: null,
      })
      .eq("id", 1);

    if (error) throw error;

    await loadInitialData(user);
    setSuccessMessage("تم حفظ السعر يدويًا بنجاح.");
  } catch (error) {
    console.error(error);
    setErrorMessage("صار خطأ أثناء حفظ سعر الغرام الحالي.");
  } finally {
    setIsSavingPrice(false);
  }
}

async function syncGoldPriceWithSource() {
  if (!user) {
    setErrorMessage("يجب تسجيل الدخول أولًا.");
    setSuccessMessage("");
    return;
  }

  setIsFetchingGoldPrice(true);
  setErrorMessage("");
  setSuccessMessage("");

  try {
    const res = await fetch("/api/gold-price", {
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error("فشل الاتصال بمصدر السعر.");
    }

    const data = await res.json();

    if (
      !data.success ||
      typeof data.price_aed !== "number" ||
      typeof data.ounce_price_usd !== "number"
    ) {
      throw new Error("لم يتم العثور على سعر صحيح.");
    }

    const nowIso = new Date().toISOString();

    const { error } = await supabase
      .from("settings")
      .update({
        current_gold_price_aed: data.price_aed,
        current_ounce_price_usd: data.ounce_price_usd,
        last_update_source: "auto",
        last_updated_at: nowIso,
        source_last_update_date: null,
        source_last_update_time: null,
      })
      .eq("id", 1);

    if (error) throw error;

    await loadInitialData(user);

    setSuccessMessage("تمت مزامنة السعر مع المصدر الخارجي بنجاح.");
  } catch (error) {
    console.error(error);
    setErrorMessage("صار خطأ أثناء مزامنة سعر الذهب مع المصدر الخارجي.");
  } finally {
    setIsFetchingGoldPrice(false);
  }
}

async function handleLogout() {
  setErrorMessage("");
  setSuccessMessage("");

  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error(error);
    setErrorMessage("صار خطأ أثناء تسجيل الخروج.");
    return;
  }

  resetForm();
  setHoldings([]);
  setSavedGoldPrice(0);
  setSavedOuncePriceUsd(0);
  setGoldPriceInput("");
  setLastPriceUpdateSource(null);
  setLastPriceUpdatedAt(null);
  setSourceLastUpdateDate(null);
  setSourceLastUpdateTime(null);
}


  function resetForm() {
    setPurchaseDate(null);
    setSelectedWeightLabel("");
    setBrand("");
    setShop("");
    setItemSerialNumber("");
    setPurchasePricePerGramAed("");
    setPurchaseTotalAed("");
    setEditingId(null);
  }

  async function addOrUpdateHolding() {
  const normalizedSerialNumber = itemSerialNumber.trim();
  const normalizedBrand = brand.trim();
  const normalizedShop = shop.trim();

  if (!user) {
    setErrorMessage("يجب تسجيل الدخول أولًا.");
    setSuccessMessage("");
    return;
  }

  if (
    !purchaseDate ||
    !selectedWeightLabel ||
    !normalizedBrand ||
    !normalizedShop ||
    !normalizedSerialNumber ||
    !purchasePricePerGramAed ||
    !purchaseTotalAed
  ) {
    alert("عبّي كل الحقول أولًا");
    return;
  }

  const selectedWeight = weightOptions.find(
    (item) => item.label === selectedWeightLabel
  );

  if (!selectedWeight) {
    alert("اختر وزن صحيح");
    return;
  }

  const duplicateHolding = holdings.find((item) => {
    const sameSerial =
      item.item_serial_number.trim().toLowerCase() ===
      normalizedSerialNumber.toLowerCase();

    if (!sameSerial) return false;

    if (editingId !== null) {
      return item.id !== editingId;
    }

    return true;
  });

  if (duplicateHolding) {
    setErrorMessage("هذا السيريال نمبر موجود مسبقًا. أدخل سيريال مختلف.");
    setSuccessMessage("");
    const serialInput = document.getElementById(
      "serial-input"
    ) as HTMLInputElement | null;
    serialInput?.focus();
    return;
  }

  const payload = {
    purchase_date: formatDateForStorage(purchaseDate),
    weight_label: selectedWeight.label,
    weight_grams: selectedWeight.grams,
    brand: normalizedBrand,
    shop: normalizedShop,
    item_serial_number: normalizedSerialNumber,
    purchase_price_per_gram_aed: Number(purchasePricePerGramAed),
    purchase_total_aed: Number(purchaseTotalAed),
    user_id: user.id,
  };

  const isEditMode = editingId !== null;

  setIsSavingHolding(true);
  setErrorMessage("");
  setSuccessMessage("");

  try {
    if (editingId !== null) {
      const { error } = await supabase
        .from("holdings")
        .update(payload)
        .eq("id", editingId)
        .eq("user_id", user.id);

      if (error) {
        if (error.code === "23505") {
          setErrorMessage("هذا السيريال نمبر موجود مسبقًا (من قاعدة البيانات).");
          return;
        }
        throw error;
      }
    } else {
      const { error } = await supabase.from("holdings").insert(payload);

      if (error) {
        if (error.code === "23505") {
          setErrorMessage("هذا السيريال نمبر موجود مسبقًا (من قاعدة البيانات).");
          return;
        }
        throw error;
      }
    }

    await loadInitialData(user);
    resetForm();

    setSuccessMessage(
      isEditMode ? "تم تعديل السبيكة بنجاح." : "تمت إضافة السبيكة بنجاح."
    );
  } catch (error) {
    console.error(error);
    setErrorMessage("صار خطأ أثناء حفظ السبيكة.");
  } finally {
    setIsSavingHolding(false);
  }
}

  function startEditing(item: Holding) {
    setEditingId(item.id);
    setPurchaseDate(new Date(item.purchase_date));
    setSelectedWeightLabel(item.weight_label);
    setBrand(item.brand);
    setShop(item.shop);
    setItemSerialNumber(item.item_serial_number);
    setPurchasePricePerGramAed(String(item.purchase_price_per_gram_aed));
    setPurchaseTotalAed(String(item.purchase_total_aed));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteHolding(id: number) {
  const confirmed = window.confirm("متأكد أنك تريد حذف هذه السبيكة؟");
  if (!confirmed) return;

  if (!user) {
    setErrorMessage("يجب تسجيل الدخول أولًا.");
    setSuccessMessage("");
    return;
  }

  setErrorMessage("");
  setSuccessMessage("");

  try {
    const { error } = await supabase
      .from("holdings")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) throw error;

    await loadInitialData(user);

    if (editingId === id) {
      resetForm();
    }

    setSuccessMessage("تم حذف السبيكة بنجاح.");
  } catch (error) {
    console.error(error);
    setErrorMessage("صار خطأ أثناء حذف السبيكة.");
  }
}

async function clearAllData() {
  const confirmed = window.confirm("متأكد أنك تريد حذف كل البيانات؟");
  if (!confirmed) return;

  if (!user) {
    setErrorMessage("يجب تسجيل الدخول أولًا.");
    setSuccessMessage("");
    return;
  }

  setErrorMessage("");
  setSuccessMessage("");

  try {
    const [{ error: holdingsDeleteError }, { error: settingsUpdateError }] =
      await Promise.all([
        supabase.from("holdings").delete().eq("user_id", user.id),
        supabase
          .from("settings")
          .update({
            current_gold_price_aed: 0,
            current_ounce_price_usd: null,
            last_update_source: null,
            last_updated_at: null,
            source_last_update_date: null,
            source_last_update_time: null,
          })
          .eq("id", 1),
      ]);

    if (holdingsDeleteError) throw holdingsDeleteError;
    if (settingsUpdateError) throw settingsUpdateError;

    await loadInitialData(user);
    resetForm();

    setSuccessMessage("تم مسح جميع البيانات بنجاح.");
  } catch (error) {
    console.error(error);
    setErrorMessage("صار خطأ أثناء مسح البيانات.");
  }
}

  const lastUpdateSourceLabel =
  lastPriceUpdateSource === "auto"
    ? "تلقائي"
    : lastPriceUpdateSource === "manual"
    ? "يدوي"
    : "---";

const lastUpdateDisplay =
  lastPriceUpdateSource === "auto" &&
  sourceLastUpdateDate &&
  sourceLastUpdateTime
    ? `${sourceLastUpdateDate} - ${sourceLastUpdateTime}`
    : lastPriceUpdatedAt
    ? formatDateTimeFromIso(lastPriceUpdatedAt)
    : "---";

const calculatedOuncePriceUsd =
  currentGramPriceAed > 0
    ? (currentGramPriceAed * OUNCE_GRAMS) / USD_AED_RATE
    : 0;

const displayOuncePriceUsd =
  lastPriceUpdateSource === "auto" && currentOuncePriceUsd > 0
    ? currentOuncePriceUsd
    : calculatedOuncePriceUsd;

const ouncePriceLabel =
  lastPriceUpdateSource === "auto" && currentOuncePriceUsd > 0
    ? "من المصدر"
    : "محسوب من السعر اليدوي";
    
return (
    <main className="min-h-screen bg-black text-white p-4 sm:p-6">
      <div className="max-w-[1600px] mx-auto">
        <h1 className="text-3xl font-bold mb-6">Gold Tracker</h1>

{!user ? (
  <AuthForm />
) : (
  <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-gray-800 bg-gradient-to-r from-gray-900 to-gray-800 p-4 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <p className="text-sm text-gray-400">مسجل الدخول كـ</p>
      <p className="font-medium break-all">{user.email}</p>
    </div>

    <button
      onClick={handleLogout}
      className="rounded-xl border border-gray-600 px-4 py-3 font-medium hover:bg-gray-800"
    >
      تسجيل الخروج
    </button>
  </div>
)}

        {errorMessage && (
          <div className="mb-6 rounded-xl border border-red-700 bg-red-950 p-4 text-red-200">
            {errorMessage}
          </div>
        )}

       

        {isAuthLoading ? (
  <>
    <SkeletonPriceSection />
    <SkeletonStats />
    <SkeletonFormSection />
    <SkeletonHoldingsSection />
  </>
) : !user ? (
  <div className="rounded-2xl border border-gray-800 bg-gray-900 p-6 text-center text-gray-300">
    سجّل الدخول للمتابعة.
  </div>
) : (
  <div className="animate-fade-in">
            <section className="rounded-2xl border border-gray-800 bg-gray-900 p-4 mb-8">
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-end">

                <div>
  <p className="text-sm text-gray-400 mb-2">السعر الحالي المعتمد</p>
  <div className="rounded-xl bg-black border border-gray-700 p-4 shadow-lg">
    <div className="text-4xl font-extrabold tracking-tight">
      {savedGoldPrice > 0 ? formatAed(savedGoldPrice) : "لا يوجد سعر محفوظ بعد"}
    </div>

    <div className="mt-4 space-y-1.5 text-sm">
  <p className="text-gray-400">نوع آخر تحديث: <span className="text-white">{lastUpdateSourceLabel}</span></p>
  <p className="text-gray-400">آخر تحديث: <span className="text-white">{lastUpdateDisplay}</span></p>
  <p className="text-gray-400">
  سعر الأونصة بالدولار:{" "}
  <span className="text-yellow-300">
    {displayOuncePriceUsd > 0 ? formatUsd(displayOuncePriceUsd) : "---"}
  </span>
</p>
<p className="text-gray-500 text-xs">
  {displayOuncePriceUsd > 0 ? ouncePriceLabel : ""}
</p>
</div>
  </div>
</div>

                <div>
                  <label
                    htmlFor="goldPriceInput"
                    className="block text-sm text-gray-400 mb-2"
                  >
                    أدخل سعر الغرام الجديد (AED)
                  </label>

                  <input
                    id="goldPriceInput"
                    type="number"
                    value={goldPriceInput}
                    onChange={(e) => setGoldPriceInput(e.target.value)}
                    className="w-full rounded-xl bg-black border border-gray-700 p-3 text-white"
                    placeholder="مثلاً 515"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
  <button
    onClick={saveCurrentGoldPrice}
    disabled={isSavingPrice || isFetchingGoldPrice}
    className="rounded-xl bg-white text-black px-4 py-3 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
  >
    {isSavingPrice ? "جاري الحفظ..." : "حفظ السعر يدويًا"}
  </button>

  <button
    onClick={syncGoldPriceWithSource}
    disabled={isFetchingGoldPrice || isSavingPrice}
className="rounded-xl bg-yellow-500 text-black px-4 py-3 font-medium hover:bg-yellow-400 disabled:opacity-50 disabled:cursor-not-allowed"  >
    {isFetchingGoldPrice ? "جاري المزامنة..." : "مزامنة مع السعر العالمي"}
  </button>

  <button
    onClick={clearAllData}
    className="rounded-xl bg-red-700 px-4 py-3 font-medium hover:bg-red-800"
  >
    مسح كل البيانات
  </button>
</div>
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
              

              

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4 transition hover:border-gray-600 hover:shadow-lg">
                <p className="text-sm text-gray-400">إجمالي الوزن</p>
                <p className="text-2xl font-semibold mt-2">
                  {formatNumber(totalWeightGrams, 3)} g
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4 transition hover:border-gray-600 hover:shadow-lg">
                <p className="text-sm text-gray-400">إجمالي التكلفة</p>
                <p className="text-2xl font-semibold mt-2">
                  {formatAed(totalPurchaseCostAed)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4 md:col-span-2 transition hover:border-gray-600 hover:shadow-lg">
                <p className="text-sm text-gray-400">القيمة الحالية</p>
                <p className="text-2xl font-semibold mt-2">
                  {formatAed(totalCurrentValueAed)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4 transition hover:border-gray-600 hover:shadow-lg">
                <p className="text-sm text-gray-400">القيمة الحالية بالدولار</p>
                <p className="text-2xl font-semibold mt-2">
                  {formatUsd(totalCurrentValueUsd)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4 transition hover:border-gray-600 hover:shadow-lg">
                <p className="text-sm text-gray-400">الربح / الخسارة</p>
                <p
                  className={`text-2xl font-semibold mt-2 ${
                    totalProfitAed >= 0 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {formatSignedAed(totalProfitAed)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4 transition hover:border-gray-600 hover:shadow-lg">
                <p className="text-sm text-gray-400">الربح / الخسارة بالدولار</p>
                <p
                  className={`text-2xl font-semibold mt-2 ${
                    totalProfitUsd >= 0 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {totalProfitUsd > 0 ? "+" : totalProfitUsd < 0 ? "-" : ""}
                  {formatUsd(Math.abs(totalProfitUsd))}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4 transition hover:border-gray-600 hover:shadow-lg">
                <p className="text-sm text-gray-400">نسبة الربح</p>
                <p
                  className={`text-2xl font-semibold mt-2 ${
                    totalProfitPercent >= 0 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {totalProfitPercent > 0 ? "+" : totalProfitPercent < 0 ? "-" : ""}
                  {formatPercent(Math.abs(totalProfitPercent))}
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-gray-800 bg-gray-900 p-4 mb-8">
              <h2 className="text-xl font-semibold mb-4">
                {editingId !== null ? "تعديل سبيكة" : "إضافة سبيكة"}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-4">
                <DatePicker
                  selected={purchaseDate}
                  onChange={(date: Date | null) => setPurchaseDate(date)}
                  dateFormat="dd/MM/yyyy"
                  placeholderText="اختر تاريخ الشراء"
                  className="w-full rounded-xl bg-black border border-gray-700 p-3 text-white"
                  popperClassName="z-50"
                />

                <select
                  aria-label="وزن السبيكة"
                  value={selectedWeightLabel}
                  onChange={(e) => setSelectedWeightLabel(e.target.value)}
                  className="rounded-xl bg-black border border-gray-700 p-3 text-white"
                >
                  <option value="">اختر الوزن</option>
                  {weightOptions.map((option) => (
                    <option key={option.label} value={option.label}>
                      {option.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="براند السبيكة"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="rounded-xl bg-black border border-gray-700 p-3 text-white"
                >
                  <option value="">اختر البراند</option>
                  {brandOptions.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={shop}
                  onChange={(e) => setShop(e.target.value)}
                  className="rounded-xl bg-black border border-gray-700 p-3 text-white"
                  placeholder="المحل"
                  aria-label="المحل"
                />

                <input
  id="serial-input"
  type="text"
  value={itemSerialNumber}
  onChange={(e) => setItemSerialNumber(e.target.value)}
  className="rounded-xl bg-black border border-gray-700 p-3 text-white"
  placeholder="السيريال نمبر"
  aria-label="السيريال نمبر"
/>

                <input
                  type="number"
                  value={purchasePricePerGramAed}
                  onChange={(e) => setPurchasePricePerGramAed(e.target.value)}
                  className="rounded-xl bg-black border border-gray-700 p-3 text-white"
                  placeholder="سعر الغرام وقت الشراء"
                  aria-label="سعر الغرام وقت الشراء"
                />

                <input
                  type="number"
                  value={purchaseTotalAed}
                  onChange={(e) => setPurchaseTotalAed(e.target.value)}
                  className="rounded-xl bg-black border border-gray-700 p-3 text-white"
                  placeholder="تكلفة الشراء"
                  aria-label="تكلفة الشراء"
                />
              </div>

              <div className="mt-4 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={addOrUpdateHolding}
                  disabled={isSavingHolding}
                  className="rounded-xl bg-white text-black px-4 py-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSavingHolding
                    ? "جاري الحفظ..."
                    : editingId !== null
                    ? "حفظ التعديل"
                    : "إضافة"}
                </button>

                {editingId !== null && (
                  <button
                    onClick={resetForm}
                    className="rounded-xl border border-gray-600 px-4 py-2 font-medium"
                  >
                    إلغاء
                  </button>
                )}
              </div>
            </section>

<section className="rounded-2xl border border-gray-800 bg-gray-900 p-4">  <h2 className="text-xl font-semibold mb-4">السبايك</h2>

  {displayHoldings.length === 0 ? (
<p className="text-gray-400 text-center py-16 text-lg">
  لا توجد سبايك مضافة بعد 👇<br />
  ابدأ بإضافة أول سبيكة
</p> 
 ) : (
    <>
      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-4 lg:hidden">
        {displayHoldings.map((item) => {
          const pureGoldValueAtPurchase =
            Number(item.weight_grams) * Number(item.purchase_price_per_gram_aed);

          const purchaseOuncePriceUsd =
            (Number(item.purchase_price_per_gram_aed) * OUNCE_GRAMS) /
            USD_AED_RATE;

          const certificateFeeAed =
            Number(item.purchase_total_aed) - pureGoldValueAtPurchase;

          const certificatePercent =
            Number(item.purchase_total_aed) > 0
              ? (certificateFeeAed / Number(item.purchase_total_aed)) * 100
              : 0;

          const currentValueAed =
            Number(item.weight_grams) * currentGramPriceAed;

          const profitAed =
            currentValueAed - Number(item.purchase_total_aed);

          const profitPercent =
            Number(item.purchase_total_aed) > 0
              ? (profitAed / Number(item.purchase_total_aed)) * 100
              : 0;

          return (
            <div
              key={item.id}
              className="rounded-2xl border border-gray-800 bg-black p-4 space-y-4 transition hover:border-gray-600 hover:shadow-lg"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-gray-400">رقم السبيكة</p>
                  <p className="text-lg font-semibold">{item.serialNumber}</p>
                </div>

                <div className="text-left">
                  <p className="text-sm text-gray-400">التاريخ</p>
                  <p className="text-sm font-medium">
                    {formatDisplayDate(item.purchase_date)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-gray-800 p-3">
                  <p className="text-gray-400">الوزن</p>
                  <p className="mt-1 font-medium">
                    {formatWeight(item.weight_label, Number(item.weight_grams))}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-800 p-3">
                  <p className="text-gray-400">البراند</p>
                  <p className="mt-1 font-medium">{item.brand}</p>
                </div>

                <div className="rounded-xl border border-gray-800 p-3">
                  <p className="text-gray-400">المحل</p>
                  <p className="mt-1 font-medium">{item.shop}</p>
                </div>

                <div className="rounded-xl border border-gray-800 p-3">
                  <p className="text-gray-400">السيريال نمبر</p>
                  <p className="mt-1 font-medium break-all">
                    {item.item_serial_number}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-800 p-3">
                  <p className="text-gray-400">سعر الغرام وقت الشراء</p>
                  <p className="mt-1 font-medium">
                    {formatAed(Number(item.purchase_price_per_gram_aed))}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-800 p-3">
                  <p className="text-gray-400">سعر الأونصة وقت الشراء</p>
                  <p className="mt-1 font-medium">
                    {formatUsd(purchaseOuncePriceUsd)}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-800 p-3">
  <p className="text-gray-400">سعر السيرتيفيكيت</p>
  <p className="mt-1 font-medium">
    {formatAed(Math.abs(certificateFeeAed))}
  </p>
</div>

                <div className="rounded-xl border border-gray-800 p-3">
                  <p className="text-gray-400">نسبة السيرتيفيكيت</p>
                  <p className="mt-1 font-medium">
  {formatPercent(Math.abs(certificatePercent))}
</p>
                </div>

                <div className="rounded-xl border border-gray-800 p-3">
                  <p className="text-gray-400">تكلفة الشراء</p>
                  <p className="mt-1 font-medium">
                    {formatAed(Number(item.purchase_total_aed))}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-800 p-3">
  <p className="text-gray-400">القيمة الحالية</p>
  <p
    className={`mt-1 font-medium whitespace-nowrap ${
      currentValueAed >= Number(item.purchase_total_aed)
        ? "text-green-400"
        : "text-red-400"
    }`}
  >
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <span>{currentValueAed >= Number(item.purchase_total_aed) ? "⬆️" : "⬇️"}</span>
      <span>{formatAed(currentValueAed)}</span>
    </span>
  </p>
</div>

              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-gray-800 p-3">
  <p className="text-sm text-gray-400">الربح / الخسارة</p>
  <p
    className={`mt-1 text-base font-semibold whitespace-nowrap ${
      profitAed >= 0 ? "text-green-400" : "text-red-400"
    }`}
  >
    {formatSignedAed(profitAed)}
  </p>
</div>

                <div className="rounded-xl border border-gray-800 p-3">
                  <p className="text-sm text-gray-400">نسبة الربح</p>
                  <p
                    className={`mt-1 text-base font-semibold ${
                      profitPercent >= 0 ? "text-green-400" : "text-red-400"
                    }`}
                  >
                    {profitPercent > 0 ? "+" : profitPercent < 0 ? "-" : ""}
                    {formatPercent(Math.abs(profitPercent))}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => startEditing(item)}
                  className="flex-1 rounded-xl bg-yellow-500 px-4 py-2 text-black font-medium hover:bg-yellow-400 whitespace-nowrap"
                >
                  تعديل
                </button>

                <button
                  onClick={() => deleteHolding(item.id)}
                  className="flex-1 rounded-xl bg-red-600 px-4 py-2 font-medium hover:bg-red-700 whitespace-nowrap"
                >
                  حذف
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block overflow-x-auto rounded-xl border border-gray-800">
        <table className="w-full text-right border-collapse min-w-[1750px]">
          <thead>
            <tr className="border-b border-gray-800 text-gray-400">
              <th className="p-3">رقم السبيكة</th>
              <th className="p-3">التاريخ</th>
              <th className="p-3">الوزن</th>
              <th className="p-3">البراند</th>
              <th className="p-3">المحل</th>
              <th className="p-3">السيريال نمبر</th>
              <th className="p-3">سعر الغرام وقت الشراء</th>
              <th className="p-3">سعر الأونصة وقت الشراء بالدولار</th>
              <th className="p-3">سعر السيرتيفيكيت</th>
              <th className="p-3">نسبة السيرتيفيكيت</th>
              <th className="p-3">تكلفة الشراء</th>
              <th className="p-3">القيمة الحالية</th>
              <th className="p-3">الربح / الخسارة</th>
              <th className="p-3">نسبة الربح</th>
              <th className="p-3">إجراء</th>
            </tr>
          </thead>

          <tbody>
            {displayHoldings.map((item) => {
              const pureGoldValueAtPurchase =
                Number(item.weight_grams) *
                Number(item.purchase_price_per_gram_aed);

              const purchaseOuncePriceUsd =
                (Number(item.purchase_price_per_gram_aed) * OUNCE_GRAMS) /
                USD_AED_RATE;

              const certificateFeeAed =
                Number(item.purchase_total_aed) - pureGoldValueAtPurchase;

              const certificatePercent =
                Number(item.purchase_total_aed) > 0
                  ? (certificateFeeAed / Number(item.purchase_total_aed)) * 100
                  : 0;

              const currentValueAed =
                Number(item.weight_grams) * currentGramPriceAed;

              const profitAed =
                currentValueAed - Number(item.purchase_total_aed);

              const profitPercent =
                Number(item.purchase_total_aed) > 0
                  ? (profitAed / Number(item.purchase_total_aed)) * 100
                  : 0;

              return (
                <tr key={item.id} className="border-b border-gray-800 transition hover:bg-gray-900/60">
                  <td className="p-3 whitespace-nowrap">{item.serialNumber}</td>

                  <td className="p-3 whitespace-nowrap">
                    {formatDisplayDate(item.purchase_date)}
                  </td>

                  <td className="p-3 whitespace-nowrap">
                    {formatWeight(item.weight_label, Number(item.weight_grams))}
                  </td>

                  <td className="p-3 whitespace-nowrap">{item.brand}</td>

                  <td className="p-3 whitespace-nowrap">{item.shop}</td>

                  <td className="p-3 whitespace-nowrap">{item.item_serial_number}</td>

                  <td className="p-3 whitespace-nowrap">
                    {formatAed(Number(item.purchase_price_per_gram_aed))}
                  </td>

                  <td className="p-3 whitespace-nowrap">
                    {formatUsd(purchaseOuncePriceUsd)}
                  </td>

                  <td className="p-3 text-white whitespace-nowrap">
  {formatAed(Math.abs(certificateFeeAed))}
</td>

                  <td className="p-3 text-white whitespace-nowrap">
  {formatPercent(Math.abs(certificatePercent))}
</td>

                  <td className="p-3 whitespace-nowrap">
                    {formatAed(Number(item.purchase_total_aed))}
                  </td>

                  <td
  className={`p-3 font-medium whitespace-nowrap ${
    currentValueAed >= Number(item.purchase_total_aed)
      ? "text-green-400"
      : "text-red-400"
  }`}
>
  <span className="inline-flex items-center gap-1 whitespace-nowrap">
    <span>{currentValueAed >= Number(item.purchase_total_aed) ? "⬆️" : "⬇️"}</span>
    <span>{formatAed(currentValueAed)}</span>
  </span>
</td>

                  <td
                    className={`p-3 font-medium whitespace-nowrap ${
                      profitAed >= 0 ? "text-green-400" : "text-red-400"
                    }`}
                  >
                    {formatSignedAed(profitAed)}
                  </td>

                  <td
                    className={`p-3 font-medium whitespace-nowrap ${
                      profitPercent >= 0 ? "text-green-400" : "text-red-400"
                    }`}
                  >
                    {profitPercent > 0 ? "+" : profitPercent < 0 ? "-" : ""}
                    {formatPercent(Math.abs(profitPercent))}
                  </td>

                  <td className="p-3 whitespace-nowrap">
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        onClick={() => startEditing(item)}
                        className="rounded-lg bg-yellow-500 px-3 py-1 text-black hover:bg-yellow-400"
                      >
                        تعديل
                      </button>

                      <button
                        onClick={() => deleteHolding(item.id)}
                        className="rounded-lg bg-red-600 px-3 py-1 hover:bg-red-700"
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  )}
</section>
          </div>
        )}
      </div>

      {showToast && (
  <div className="fixed bottom-5 right-5 z-50 animate-fade-in">
    <div className="bg-green-600 text-white px-4 py-3 rounded-xl shadow-lg">
      {successMessage}
    </div>
  </div>
)}

    </main>
  );
}