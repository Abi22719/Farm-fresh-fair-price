const AI_SERVICE_URL = process.env.AI_PRICE_SERVICE_URL || 'http://127.0.0.1:8001';

function fallbackPredictPrice(payload) {
  const historyVals = (payload.historicalPrices || [])
    .map((p) => Number(p.avgMarketPrice))
    .filter((n) => Number.isFinite(n) && n > 0);

  let projected = Number(payload.referenceMarketPrice);
  let slope = 0;
  if (historyVals.length >= 2) {
    const n = historyVals.length;
    const xMean = (n - 1) / 2;
    const yMean = historyVals.reduce((a, b) => a + b, 0) / n;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      num += (i - xMean) * (historyVals[i] - yMean);
      den += (i - xMean) * (i - xMean);
    }
    slope = den > 0 ? num / den : 0;
    projected = yMean + slope * (n - xMean);
  }

  const categoryDiscounts = {
    vegetables: 0.76,
    fruits: 0.78,
    grains: 0.8,
    pulses: 0.79,
    dairy: 0.82,
  };
  const baseRatio = categoryDiscounts[String(payload.categorySlug).toLowerCase()] || 0.78;

  const avail = Number(payload.availableStock || 20);
  const sold = Number(payload.soldCount || 0);
  const totalVol = Math.max(1, avail + sold);
  const demandRatio = sold / totalVol;

  let supplyFactor = 1.0;
  let supplyNote = 'balanced local supply and demand';
  if (avail <= 8 && demandRatio > 0.6) {
    supplyFactor = 1.06;
    supplyNote = 'tight local stock with high buyer demand';
  } else if (avail >= 45 && demandRatio < 0.35) {
    supplyFactor = 0.94;
    supplyNote = 'abundant harvest supply available';
  }

  const seasonalFactor = Math.max(0.85, Math.min(1.18, Number(payload.seasonalFactor || 1.0)));
  const blended = projected * 0.6 + Number(payload.referenceMarketPrice) * 0.4;
  const optimal = Number((blended * baseRatio * supplyFactor * seasonalFactor).toFixed(2));
  const suggestedMinPrice = Number(Math.max(0.5, optimal * 0.92).toFixed(2));
  let suggestedMaxPrice = Number(
    Math.min(Number(payload.referenceMarketPrice) * 0.98, optimal * 1.08).toFixed(2)
  );
  if (suggestedMaxPrice < suggestedMinPrice) {
    suggestedMaxPrice = Number((suggestedMinPrice * 1.1).toFixed(2));
  }

  const diff = Number((payload.farmerPrice - payload.referenceMarketPrice).toFixed(2));
  const diffPct = Number(((diff / payload.referenceMarketPrice) * 100).toFixed(1));
  const trend = slope > 0.08 ? 'rising' : slope < -0.08 ? 'seasonal_dip' : 'stable';

  let pricePosition = 'Optimal Fair Price Range';
  if (payload.farmerPrice < suggestedMinPrice) pricePosition = 'Below Suggested Fair Range';
  else if (payload.farmerPrice > suggestedMaxPrice) pricePosition = 'Above Suggested Fair Range';

  return {
    isAiRecommendation: true,
    engine: 'Statistical Trend Model (Node Fallback)',
    suggestedMinPrice,
    suggestedMaxPrice,
    suggestedOptimalPrice: optimal,
    farmerPrice: Number(Number(payload.farmerPrice).toFixed(2)),
    referenceMarketPrice: Number(Number(payload.referenceMarketPrice).toFixed(2)),
    priceDifference: diff,
    priceDifferencePct: diffPct,
    pricePosition,
    trend,
    explanation: `AI-generated estimate for ${payload.productName} (${payload.categorySlug}) in ${payload.location}: trend over ${historyVals.length} historical reference periods projects $${projected.toFixed(2)} retail benchmark (${trend}). Adjusting for farm-gate margin, seasonal index (${seasonalFactor.toFixed(2)}x), and ${supplyNote}, suggested fair-price range is $${suggestedMinPrice.toFixed(2)}–$${suggestedMaxPrice.toFixed(2)}.`,
  };
}

export async function getAiPriceRecommendation(payload) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(`${AI_SERVICE_URL}/predict-price`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // FastAPI service optional if offline; use deterministic regression fallback
  }
  return fallbackPredictPrice(payload);
}
