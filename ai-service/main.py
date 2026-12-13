import io
from typing import List, Optional
import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from PIL import Image
from pydantic import BaseModel, Field
from sklearn.linear_model import LinearRegression

app = FastAPI(
    title="Farm Fresh Fair Price — AI Pricing & Plant Health Service",
    version="1.1.0",
)


class HistoricalPoint(BaseModel):
    month: str
    avgMarketPrice: float
    avgFarmPrice: Optional[float] = None


class PricePredictionRequest(BaseModel):
    productName: str
    categorySlug: str
    location: str
    farmerPrice: float = Field(..., gt=0)
    referenceMarketPrice: float = Field(..., gt=0)
    historicalPrices: List[HistoricalPoint] = []
    availableStock: int = 20
    soldCount: int = 0
    seasonalFactor: float = 1.0


@app.get("/health")
def health():
    return {"ok": True, "engine": "fastapi-sklearn-cv"}


@app.post("/predict-price")
def predict_price(req: PricePredictionRequest):
    history_vals = [float(p.avgMarketPrice) for p in req.historicalPrices if p.avgMarketPrice > 0]

    if len(history_vals) >= 2:
        X = np.arange(len(history_vals)).reshape(-1, 1)
        y = np.array(history_vals)
        model = LinearRegression()
        model.fit(X, y)
        next_step = np.array([[len(history_vals)]])
        projected_market = float(model.predict(next_step)[0])
        slope = float(model.coef_[0])
    else:
        projected_market = float(req.referenceMarketPrice)
        slope = 0.0

    category_discounts = {
        "vegetables": 0.76,
        "fruits": 0.78,
        "grains": 0.80,
        "pulses": 0.79,
        "dairy": 0.82,
    }
    base_ratio = category_discounts.get(req.categorySlug.lower(), 0.78)

    total_volume = max(1, req.availableStock + req.soldCount)
    demand_ratio = req.soldCount / total_volume
    if req.availableStock <= 8 and demand_ratio > 0.6:
        supply_factor = 1.06
        supply_note = "tight local stock with high buyer demand"
    elif req.availableStock >= 45 and demand_ratio < 0.35:
        supply_factor = 0.94
        supply_note = "abundant harvest supply available"
    else:
        supply_factor = 1.0
        supply_note = "balanced local supply and demand"

    seasonal_factor = max(0.85, min(1.18, float(req.seasonalFactor)))
    blended_market = (projected_market * 0.6) + (req.referenceMarketPrice * 0.4)
    optimal = round(blended_market * base_ratio * supply_factor * seasonal_factor, 2)
    suggested_min = round(max(0.5, optimal * 0.92), 2)
    suggested_max = round(min(req.referenceMarketPrice * 0.98, optimal * 1.08), 2)
    if suggested_max < suggested_min:
        suggested_max = round(suggested_min * 1.1, 2)

    diff = round(req.farmerPrice - req.referenceMarketPrice, 2)
    diff_pct = round((diff / req.referenceMarketPrice) * 100, 1)

    if req.farmerPrice < suggested_min:
        position = "Below Suggested Fair Range"
    elif req.farmerPrice > suggested_max:
        position = "Above Suggested Fair Range"
    else:
        position = "Optimal Fair Price Range"

    if slope > 0.08:
        trend = "rising"
    elif slope < -0.08:
        trend = "seasonal_dip"
    else:
        trend = "stable"

    explanation = (
        f"AI-generated estimate for {req.productName} ({req.categorySlug}) in {req.location}: "
        f"scikit-learn linear trend over {len(history_vals)} historical reference periods projects "
        f"${projected_market:.2f} retail benchmark ({trend}). Adjusting for direct farm-gate margin, "
        f"seasonal index ({seasonal_factor:.2f}x), and {supply_note}, the suggested fair-price range "
        f"is ${suggested_min:.2f}–${suggested_max:.2f}."
    )

    return {
        "isAiRecommendation": True,
        "engine": "Python FastAPI + scikit-learn",
        "suggestedMinPrice": suggested_min,
        "suggestedMaxPrice": suggested_max,
        "suggestedOptimalPrice": optimal,
        "farmerPrice": round(req.farmerPrice, 2),
        "referenceMarketPrice": round(req.referenceMarketPrice, 2),
        "priceDifference": diff,
        "priceDifferencePct": diff_pct,
        "pricePosition": position,
        "trend": trend,
        "explanation": explanation,
    }


@app.post("/analyze-leaf")
async def analyze_leaf(leaf: UploadFile = File(...)):
    if leaf.content_type not in {"image/jpeg", "image/png", "image/webp", "image/jpg"}:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Upload a JPG, PNG, or WebP crop-leaf image.",
        )

    raw_bytes = await leaf.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded image is empty.")
    if len(raw_bytes) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image exceeds 5 MB size limit.")

    try:
        pil_img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Could not decode uploaded image file.") from exc

    resized = pil_img.resize((256, 256))
    rgb = np.array(resized)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)

    h = hsv[:, :, 0]
    s = hsv[:, :, 1]
    v = hsv[:, :, 2]

    total_pixels = float(rgb.shape[0] * rgb.shape[1])

    # OpenCV HSV Hue ranges: 0-179
    healthy_green_mask = (h >= 34) & (h <= 88) & (s >= 40) & (v >= 35)
    yellow_chlorosis_mask = (h >= 18) & (h < 34) & (s >= 45) & (v >= 55)
    brown_necrosis_mask = (h >= 5) & (h < 18) & (s >= 40) & (v >= 25) & (v <= 170)
    powdery_white_mask = (s <= 35) & (v >= 185)

    green_pct = float(np.sum(healthy_green_mask) / total_pixels) * 100.0
    yellow_pct = float(np.sum(yellow_chlorosis_mask) / total_pixels) * 100.0
    brown_pct = float(np.sum(brown_necrosis_mask) / total_pixels) * 100.0
    white_pct = float(np.sum(powdery_white_mask) / total_pixels) * 100.0

    # Texture edge density to detect spotting
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    edges = cv2.Canny(gray, 75, 160)
    edge_density = float(np.sum(edges > 0) / total_pixels) * 100.0

    foliage_signal = green_pct + yellow_pct + brown_pct

    if foliage_signal < 12.0:
        condition = "Inconclusive — Low Foliage Signal"
        confidence = 0.34
        preventive = [
            "Ensure the photo focuses closely on a single crop leaf in natural daylight.",
            "Avoid cluttered backgrounds so leaf surface lesions or discoloration are clearly visible.",
            "Consult a local agricultural extension specialist if symptoms are visible in the field.",
        ]
    elif brown_pct >= 10.0 or (brown_pct >= 5.5 and edge_density >= 8.0):
        condition = "Possible Fungal Leaf Spot / Early Blight Indicators"
        confidence = round(min(0.84, 0.58 + (brown_pct / 45.0)), 2)
        preventive = [
            "Prune and dispose of heavily spotted lower leaves away from healthy rows (do not compost).",
            "Water at the root zone early in the morning to avoid prolonged leaf wetness.",
            "Improve plant spacing and airflow; seek lab/agronomist confirmation before applying any fungicide.",
        ]
    elif white_pct >= 18.0 and green_pct >= 12.0:
        condition = "Possible Powdery Mildew / Surface Residue Indicators"
        confidence = round(min(0.81, 0.55 + (white_pct / 60.0)), 2)
        preventive = [
            "Inspect the underside of leaves for white talcum-like fungal colonies.",
            "Increase canopy ventilation and avoid excess nitrogen fertilization.",
            "Confirm diagnosis with an agricultural advisor before spraying organic sulfur or potassium bicarbonate.",
        ]
    elif yellow_pct >= 14.0:
        condition = "Possible Nutrient Chlorosis or Mosaic Stress Indicators"
        confidence = round(min(0.80, 0.54 + (yellow_pct / 55.0)), 2)
        preventive = [
            "Check soil drainage and test pH along with nitrogen, magnesium, and iron availability.",
            "Inspect for sap-sucking pests (aphids/whiteflies) under curling yellow leaves.",
            "Obtain soil/tissue testing confirmation before adjusting fertilizer schedules.",
        ]
    else:
        condition = "Likely Healthy Leaf Foliage"
        confidence = round(min(0.86, 0.62 + (green_pct / 160.0)), 2)
        preventive = [
            "Maintain consistent drip irrigation and balanced organic compost mulching.",
            "Continue weekly scouting of upper and lower leaf surfaces for early pest or spot signs.",
        ]

    return {
        "ok": True,
        "engine": "Python FastAPI + OpenCV Visual Screening",
        "possibleCondition": condition,
        "confidenceScore": confidence,
        "visualIndicators": {
            "healthyGreenPct": round(green_pct, 1),
            "yellowChlorosisPct": round(yellow_pct, 1),
            "brownLesionPct": round(brown_pct, 1),
            "palePatchPct": round(white_pct, 1),
            "textureSpotIndex": round(edge_density, 1),
        },
        "preventiveInformation": preventive,
        "disclaimer": (
            "Advisory Visual Estimate Only: This automated color/texture screening cannot replace "
            "laboratory pathology or field inspection. Do not treat this result as a definitive diagnosis; "
            "consult a certified agronomist or local agricultural extension office before applying treatments."
        ),
    }
