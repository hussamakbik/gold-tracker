import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

export async function GET() {
  try {
    const res = await fetch("https://uaegoldprices.com/", {
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Source request failed with status ${res.status}`);
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    const bodyText = $("body").text().replace(/\s+/g, " ").trim();

    // نلتقط النص بعد "سعر جرام الذهب عيار 24"
    const priceMatch = bodyText.match(/سعر جرام الذهب عيار 24\s*([0-9.,]+)/);
    const timeMatch = bodyText.match(/الساعة\s*([0-9]{1,2}:[0-9]{2})/);
    const dateMatch = bodyText.match(/آخر تحديث:\s*\(([0-9/]+)\)/);

    const rawPrice = priceMatch?.[1]?.replace(/,/g, "") ?? null;
    const price_aed = rawPrice ? Number(rawPrice) : null;

    return NextResponse.json({
      success: true,
      price_aed: Number.isFinite(price_aed) ? price_aed : null,
      last_update: timeMatch?.[1] ?? null,
      last_update_date: dateMatch?.[1] ?? null,
    });
  } catch (error) {
    console.error("gold-price route error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch gold price",
      },
      { status: 500 }
    );
  }
}