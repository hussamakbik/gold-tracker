"use client";

import { useEffect, useMemo, useState } from "react";
import DatePicker from "react-datepicker";
import { supabase } from "@/lib/supabase";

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

export default function HomePage() {
  const [savedGoldPrice, setSavedGoldPrice] = useState<number>(0);
  const [goldPriceInput, setGoldPriceInput] = useState("");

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
  const [isSavingHolding, setIsSavingHolding] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const [{ data: holdingsData, error: holdingsError }, { data: settingsData, error: settingsError }] =
        await Promise.all([
          supabase
            .from("holdings")
            .select("*")
            .order("purchase_date", { ascending: false })
            .order("id", { ascending: false }),
          supabase
            .from("settings")
            .select("*")
            .eq("id", 1)
            .single(),
        ]);

      if (holdingsError) throw holdingsError;
      if (settingsError) throw settingsError;

      setHoldings((holdingsData as Holding[]) ?? []);

      const currentGoldPrice = Number(settingsData?.current_gold_price_aed ?? 0);
      setSavedGoldPrice(currentGoldPrice);
      setGoldPriceInput(currentGoldPrice > 0 ? String(currentGoldPrice) : "");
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
  const currentOuncePriceUsd =
    currentGramPriceAed > 0
      ? (currentGramPriceAed * OUNCE_GRAMS) / USD_AED_RATE
      : 0;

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

    try {
      const { error } = await supabase
        .from("settings")
        .update({ current_gold_price_aed: parsed })
        .eq("id", 1);

      if (error) throw error;

      setSavedGoldPrice(parsed);
    } catch (error) {
      console.error(error);
      setErrorMessage("صار خطأ أثناء حفظ سعر الغرام الحالي.");
    } finally {
      setIsSavingPrice(false);
    }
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
    if (
      !purchaseDate ||
      !selectedWeightLabel ||
      !brand ||
      !shop ||
      !itemSerialNumber ||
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

    const payload = {
      purchase_date: formatDateForStorage(purchaseDate),
      weight_label: selectedWeight.label,
      weight_grams: selectedWeight.grams,
      brand,
      shop,
      item_serial_number: itemSerialNumber,
      purchase_price_per_gram_aed: Number(purchasePricePerGramAed),
      purchase_total_aed: Number(purchaseTotalAed),
    };

    setIsSavingHolding(true);
    setErrorMessage("");

    try {
      if (editingId !== null) {
        const { error } = await supabase
          .from("holdings")
          .update(payload)
          .eq("id", editingId);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("holdings").insert(payload);

        if (error) throw error;
      }

      await loadInitialData();
      resetForm();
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

    setErrorMessage("");

    try {
      const { error } = await supabase.from("holdings").delete().eq("id", id);

      if (error) throw error;

      await loadInitialData();

      if (editingId === id) {
        resetForm();
      }
    } catch (error) {
      console.error(error);
      setErrorMessage("صار خطأ أثناء حذف السبيكة.");
    }
  }

  async function clearAllData() {
    const confirmed = window.confirm("متأكد أنك تريد حذف كل البيانات؟");
    if (!confirmed) return;

    setErrorMessage("");

    try {
      const [{ error: holdingsDeleteError }, { error: settingsUpdateError }] =
        await Promise.all([
          supabase.from("holdings").delete().gt("id", 0),
          supabase
            .from("settings")
            .update({ current_gold_price_aed: 0 })
            .eq("id", 1),
        ]);

      if (holdingsDeleteError) throw holdingsDeleteError;
      if (settingsUpdateError) throw settingsUpdateError;

      setHoldings([]);
      setSavedGoldPrice(0);
      setGoldPriceInput("");
      resetForm();
    } catch (error) {
      console.error(error);
      setErrorMessage("صار خطأ أثناء مسح البيانات.");
    }
  }

  return (
    <main className="min-h-screen bg-black text-white p-6">
      <div className="max-w-[1600px] mx-auto">
        <h1 className="text-3xl font-bold mb-6">Gold Tracker</h1>

        {errorMessage && (
          <div className="mb-6 rounded-xl border border-red-700 bg-red-950 p-4 text-red-200">
            {errorMessage}
          </div>
        )}

        {isLoading ? (
          <div className="rounded-2xl border border-gray-800 bg-gray-900 p-6 text-center text-gray-300">
            جاري تحميل البيانات...
          </div>
        ) : (
          <>
            <section className="rounded-2xl border border-gray-800 bg-gray-900 p-4 mb-8">
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-end">
                <div>
                  <p className="text-sm text-gray-400 mb-2">السعر الحالي المعتمد</p>
                  <div className="rounded-xl bg-black border border-gray-700 p-3 text-white text-xl font-semibold">
                    {savedGoldPrice > 0
                      ? formatAed(savedGoldPrice)
                      : "لا يوجد سعر محفوظ بعد"}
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

                <div className="flex gap-3 flex-wrap">
                  <button
                    onClick={saveCurrentGoldPrice}
                    disabled={isSavingPrice}
                    className="rounded-xl bg-white text-black px-4 py-3 font-medium disabled:opacity-50"
                  >
                    {isSavingPrice ? "جاري الحفظ..." : "حفظ السعر الحالي"}
                  </button>

                  <button
                    onClick={() => setGoldPriceInput(String(savedGoldPrice || ""))}
                    className="rounded-xl border border-gray-600 px-4 py-3 font-medium"
                  >
                    إعادة تعبئة آخر سعر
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
              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
                <p className="text-sm text-gray-400">سعر الغرام الحالي</p>
                <p className="text-2xl font-semibold mt-2">
                  {formatAed(currentGramPriceAed)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
                <p className="text-sm text-gray-400">سعر الأونصة الحالي بالدولار</p>
                <p className="text-2xl font-semibold mt-2">
                  {formatUsd(currentOuncePriceUsd)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
                <p className="text-sm text-gray-400">إجمالي الوزن</p>
                <p className="text-2xl font-semibold mt-2">
                  {formatNumber(totalWeightGrams, 3)} g
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
                <p className="text-sm text-gray-400">إجمالي التكلفة</p>
                <p className="text-2xl font-semibold mt-2">
                  {formatAed(totalPurchaseCostAed)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
                <p className="text-sm text-gray-400">القيمة الحالية</p>
                <p className="text-2xl font-semibold mt-2">
                  {formatAed(totalCurrentValueAed)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
                <p className="text-sm text-gray-400">القيمة الحالية بالدولار</p>
                <p className="text-2xl font-semibold mt-2">
                  {formatUsd(totalCurrentValueUsd)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
                <p className="text-sm text-gray-400">الربح / الخسارة</p>
                <p
                  className={`text-2xl font-semibold mt-2 ${
                    totalProfitAed >= 0 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {formatSignedAed(totalProfitAed)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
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

              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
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

              <div className="mt-4 flex gap-3">
                <button
                  onClick={addOrUpdateHolding}
                  disabled={isSavingHolding}
                  className="rounded-xl bg-white text-black px-4 py-2 font-medium disabled:opacity-50"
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

            <section className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
              <h2 className="text-xl font-semibold mb-4">السبايك</h2>

              {displayHoldings.length === 0 ? (
                <p className="text-gray-400">لا توجد سبايك مضافة بعد.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse min-w-[1700px]">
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
                          <tr key={item.id} className="border-b border-gray-800">
                            <td className="p-3">{item.serialNumber}</td>

                            <td className="p-3">
                              {new Date(item.purchase_date).toLocaleDateString("en-GB")}
                            </td>

                            <td className="p-3">
                              {formatWeight(item.weight_label, Number(item.weight_grams))}
                            </td>

                            <td className="p-3">{item.brand}</td>

                            <td className="p-3">{item.shop}</td>

                            <td className="p-3">{item.item_serial_number}</td>

                            <td className="p-3">
                              {formatAed(Number(item.purchase_price_per_gram_aed))}
                            </td>

                            <td className="p-3">
                              {formatUsd(purchaseOuncePriceUsd)}
                            </td>

                            <td
                              className={`p-3 ${
                                certificateFeeAed >= 0
                                  ? "text-yellow-300"
                                  : "text-red-400"
                              }`}
                            >
                              {formatSignedAed(certificateFeeAed)}
                            </td>

                            <td
                              className={`p-3 ${
                                certificatePercent >= 0
                                  ? "text-yellow-300"
                                  : "text-red-400"
                              }`}
                            >
                              {certificatePercent > 0
                                ? "+"
                                : certificatePercent < 0
                                ? "-"
                                : ""}
                              {formatPercent(Math.abs(certificatePercent))}
                            </td>

                            <td className="p-3">
                              {formatAed(Number(item.purchase_total_aed))}
                            </td>

                            <td className="p-3">{formatAed(currentValueAed)}</td>

                            <td
                              className={`p-3 font-medium ${
                                profitAed >= 0 ? "text-green-400" : "text-red-400"
                              }`}
                            >
                              {formatSignedAed(profitAed)}
                            </td>

                            <td
                              className={`p-3 font-medium ${
                                profitPercent >= 0
                                  ? "text-green-400"
                                  : "text-red-400"
                              }`}
                            >
                              {profitPercent > 0
                                ? "+"
                                : profitPercent < 0
                                ? "-"
                                : ""}
                              {formatPercent(Math.abs(profitPercent))}
                            </td>

                            <td className="p-3">
                              <div className="flex gap-2 justify-end">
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
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}