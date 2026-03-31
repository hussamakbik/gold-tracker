export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import type { Browser } from "playwright";

async function launchBrowser(): Promise<Browser> {
  const isVercel = process.env.VERCEL === "1";

  if (isVercel) {
    const { chromium } = await import("playwright-core");
    const chromiumBinary = (await import("@sparticuz/chromium")).default;

    return chromium.launch({
      args: chromiumBinary.args,
      executablePath: await chromiumBinary.executablePath(
        "https://github.com/Sparticuz/chromium/releases/download/v138.0.1/chromium-v138.0.1-pack.x64.tar"
      ),
      headless: true,
    });
  }

  const { chromium } = await import("playwright");

  return chromium.launch({
    headless: true,
  });
}

export async function GET() {
  let browser: Browser | null = null;

  try {
    browser = await launchBrowser();

    const page = await browser.newPage({
      userAgent: "Mozilla/5.0",
      viewport: { width: 1440, height: 1200 },
    });

    await page.goto("https://bestbullion.ae/", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });

    await page.waitForFunction(
      () => {
        const text = document.body.innerText.replace(/\s+/g, " ");
        return (
          text.includes("GOLD 1 GM") &&
          text.includes("GOLD 1 OZ") &&
          /GOLD 1 GM.*?AED\s*[0-9,.]+.*?AED\s*[0-9,.]+/i.test(text) &&
          /GOLD 1 OZ.*?USD\s*[0-9,.]+.*?USD\s*[0-9,.]+/i.test(text)
        );
      },
      { timeout: 30000 }
    );

    const bodyText = await page.locator("body").innerText();
    const normalized = bodyText.replace(/\s+/g, " ").trim();

    const gold1gmMatch = normalized.match(
      /GOLD 1 GM.*?24 Carat Gold.*?AED\s*([0-9,]+(?:\.[0-9]+)?).*?AED\s*([0-9,]+(?:\.[0-9]+)?)/i
    );

    const gold1ozMatch = normalized.match(
      /GOLD 1 OZ.*?International Spot.*?USD\s*([0-9,]+(?:\.[0-9]+)?).*?USD\s*([0-9,]+(?:\.[0-9]+)?)/i
    );

    const price_aed = gold1gmMatch?.[1]
      ? Number(gold1gmMatch[1].replace(/,/g, ""))
      : null;

    const ounce_price_usd = gold1ozMatch?.[1]
      ? Number(gold1ozMatch[1].replace(/,/g, ""))
      : null;

    const ounce_ask_usd = gold1ozMatch?.[2]
      ? Number(gold1ozMatch[2].replace(/,/g, ""))
      : null;

    return NextResponse.json({
      success: true,
      price_aed: Number.isFinite(price_aed) ? price_aed : null,
      ounce_price_usd: Number.isFinite(ounce_price_usd) ? ounce_price_usd : null,
      ounce_ask_usd: Number.isFinite(ounce_ask_usd) ? ounce_ask_usd : null,
      source_mode: "bestbullion_rendered_dom",
    });
  } catch (error) {
    console.error("gold-price route error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to fetch gold price",
      },
      { status: 500 }
    );
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}