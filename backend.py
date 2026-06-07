import os
import pandas as pd
import numpy as np
from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="JOSAA Cutoff Predictor 2026 API")
#a
# Configure CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Paths
DATA_PATH = "josaa-predictor/public/josaa_data.csv"
PRED_2025_PATH = "predicted_2025.csv"

# Load dataset once on startup
print(f"Loading pivoted dataset from {DATA_PATH}...")
if not os.path.exists(DATA_PATH):
    raise FileNotFoundError(f"Pivoted dataset not found at: {DATA_PATH}. Please run generate_predictions.py first.")

df = pd.read_csv(DATA_PATH)
print(f"Loaded JOSAA dataset with {len(df)} rows.")

@app.get("/api/filters")
def get_filters():
    try:
        categories = sorted(df["category"].dropna().unique().tolist())
        genders = sorted(df["gender"].dropna().unique().tolist())
        quotas = sorted(df["quota"].dropna().unique().tolist())
        rounds = sorted(df["round"].dropna().unique().astype(int).tolist())
        
        return {
            "categories": categories,
            "genders": genders,
            "quotas": quotas,
            "rounds": [str(r) for r in rounds]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/predict")
def predict(
    rank: int = 15000,
    category: str = "OPEN",
    gender: str = "Gender-Neutral",
    quota: str = "",
    round: str = "All",
    matchType: str = "eligible",
    searchInst: str = "",
    searchProg: str = ""
):
    try:
        quotas = [q.strip() for q in quota.split(",") if q.strip()]
        search_inst = searchInst.strip().lower()
        search_prog = searchProg.strip().lower()

        # Step 1: Filter by category and gender
        f_df = df[
            (df["category"] == category) &
            (df["gender"] == gender)
        ]

        if quotas:
            f_df = f_df[f_df["quota"].isin(quotas)]
        
        if round != "All":
            f_df = f_df[f_df["round"] == int(round)]
            
        if search_inst:
            f_df = f_df[f_df["institute"].str.lower().str.contains(search_inst, na=False)]
            
        if search_prog:
            f_df = f_df[f_df["program"].str.lower().str.contains(search_prog, na=False)]

        # Drop rows that don't have predictions
        f_df = f_df.dropna(subset=["pred2026"]).copy()
        
        # Calculate safety margins
        f_df["predCutoff"] = f_df["pred2026"].astype(float)
        f_df["safetyMargin"] = (f_df["predCutoff"] - rank).round().astype(int)

        # Step 2: Compile KPIs on the initial filtered dataset
        eligible_count = int((f_df["safetyMargin"] >= 0).sum())
        dream_count = int(((f_df["safetyMargin"] >= -2000) & (f_df["safetyMargin"] < 0)).sum())

        safest = "N/A"
        closest = "N/A"
        if len(f_df) > 0:
            # Safest choice
            safest_idx = f_df["safetyMargin"].idxmax()
            safest_inst = f_df.loc[safest_idx, "institute"]
            safest = safest_inst

            # Closest match to 0 safety margin
            elig_df = f_df[f_df["safetyMargin"] >= 0].sort_values("safetyMargin")
            if len(elig_df) > 0:
                closest_inst = elig_df.iloc[0]["institute"]
            else:
                closest_inst = f_df.sort_values(by="safetyMargin", key=abs).iloc[0]["institute"]
            closest = closest_inst

        # Step 3: Apply Match Type filter
        if matchType == "eligible":
            res_df = f_df[f_df["safetyMargin"] >= 0]
        elif matchType == "dream":
            res_df = f_df[(f_df["safetyMargin"] >= -2000) & (f_df["safetyMargin"] < 0)]
        else:
            res_df = f_df

        # Sort results: closest matches first
        res_df = res_df.sort_values(by="safetyMargin")

        # Step 4: Slice results to top 200 items for UI speed
        results_limit = res_df.head(200)
        results = []
        for _, r in results_limit.iterrows():
            row_dict = {
                "institute": r["institute"],
                "program": r["program"],
                "quota": r["quota"],
                "category": r["category"],
                "gender": r["gender"],
                "round": str(int(r["round"])),
                "predCutoff": float(r["predCutoff"]),
                "safetyMargin": int(r["safetyMargin"]),
            }
            # Add historical years dynamically
            for y in range(2018, 2026):
                col = f"y{y}"
                row_dict[col] = float(r[col]) if col in r and not pd.isna(r[col]) else None
            results.append(row_dict)

        return {
            "kpis": {
                "eligible": eligible_count,
                "dream": dream_count,
                "safest": safest,
                "closest": closest
            },
            "results": results,
            "totalMatches": len(res_df)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/trend")
def get_trend(
    institute: str,
    program: str,
    quota: str,
    category: str,
    gender: str,
    round: int,
    predCutoff: float
):
    try:
        # Query the exact row in dataset
        match = df[
            (df["institute"] == institute) &
            (df["program"] == program) &
            (df["quota"] == quota) &
            (df["category"] == category) &
            (df["gender"] == gender) &
            (df["round"] == round)
        ]

        chart_data = []
        if len(match) > 0:
            row = match.iloc[0]
            for y in range(2018, 2027):
                actual = None
                predicted = None
                if y == 2026:
                    predicted = predCutoff
                else:
                    col = f"y{y}"
                    actual = float(row[col]) if col in row and not pd.isna(row[col]) else None
                
                if actual is not None or predicted is not None:
                    chart_data.append({
                        "year": str(y),
                        "Actual": actual,
                        "Predicted": predicted
                    })

        # Calculate 2025 accuracy benchmark if historical predicted_2025.csv exists
        accuracy_insight = None
        if os.path.exists(PRED_2025_PATH) and len(match) > 0:
            try:
                pred_2025_df = pd.read_csv(PRED_2025_PATH)
                match_2025_pred = pred_2025_df[
                    (pred_2025_df["institute"] == institute) &
                    (pred_2025_df["program"] == program) &
                    (pred_2025_df["quota"] == quota) &
                    (pred_2025_df["category"] == category) &
                    (pred_2025_df["gender"] == gender) &
                    (pred_2025_df["round"] == round)
                ]
                row = match.iloc[0]
                if len(match_2025_pred) > 0 and "y2025" in row and not pd.isna(row["y2025"]):
                    pred_2025_val = float(match_2025_pred["predicted_cutoff"].iloc[0])
                    actual_2025_val = float(row["y2025"])
                    err = abs(actual_2025_val - pred_2025_val)
                    mape_val = (err / actual_2025_val) * 100
                    accuracy_insight = f"🎯 Model Accuracy for 2025: Actual was {int(actual_2025_val):,}, predicted was {int(pred_2025_val):,} (Error of {int(err):,} ranks / {mape_val:.1f}%)."
            except Exception:
                pass

        return {
            "chartData": chart_data,
            "accuracyInsight": accuracy_insight
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/institutes")
def get_institutes(q: str = ""):
    """Return all unique institute names (optionally filtered by query)."""
    try:
        institutes = df["institute"].dropna().unique().tolist()
        institutes = sorted(set(institutes))
        if q.strip():
            ql = q.strip().lower()
            institutes = [i for i in institutes if ql in i.lower()]
        return {"institutes": institutes[:80]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/programs")
def get_programs(institute: str = "", q: str = ""):
    """Return unique branch/program names for a given institute."""
    try:
        sub = df
        if institute.strip():
            sub = df[df["institute"] == institute.strip()]
        programs = sub["program"].dropna().unique().tolist()
        programs = sorted(set(programs))
        if q.strip():
            ql = q.strip().lower()
            programs = [p for p in programs if ql in p.lower()]
        return {"programs": programs[:60]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/compare-info")
def compare_info(
    institute_a: str, program_a: str,
    institute_b: str, program_b: str,
    category: str = "OPEN", gender: str = "Gender-Neutral"
):
    """Return aggregated cutoff data for two institute+program combos."""
    try:
        def get_info(institute, program):
            sub = df[
                (df["institute"] == institute) &
                (df["program"] == program) &
                (df["category"] == category) &
                (df["gender"] == gender)
            ].dropna(subset=["pred2026"])
            if len(sub) == 0:
                # fallback: ignore category/gender filter
                sub = df[
                    (df["institute"] == institute) &
                    (df["program"] == program)
                ].dropna(subset=["pred2026"])
            if len(sub) == 0:
                return None
            # Pick best round (lowest cutoff = most selective)
            sub = sub.copy()
            sub["predCutoff"] = sub["pred2026"].astype(float)
            best = sub.sort_values("predCutoff").iloc[0]
            hist = {}
            for y in range(2019, 2026):
                col = f"y{y}"
                if col in best and not pd.isna(best[col]):
                    hist[str(y)] = int(best[col])
            return {
                "institute": best["institute"],
                "program": best["program"],
                "category": best["category"],
                "gender": best["gender"],
                "quota": best["quota"],
                "round": str(int(best["round"])),
                "predCutoff2026": float(best["predCutoff"]),
                "history": hist,
            }

        info_a = get_info(institute_a, program_a)
        info_b = get_info(institute_b, program_b)
        return {"a": info_a, "b": info_b}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend:app", host="127.0.0.1", port=5000, reload=True)

