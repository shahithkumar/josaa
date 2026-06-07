import pandas as pd
import numpy as np
import pickle
import os
import time

start_time = time.time()
print("="*80)
print("PREPROCESSING DATA & GENERATING PREDICTIONS (OPTIMIZED)")
print("="*80)

# Paths
csv_path = "c:/Users/shahi/OneDrive/Documents/merged_jee_cutoff_2018_2025.csv"
model_path = "c:/Users/shahi/OneDrive/Documents/AI INTERVIEW/josaa_cutoff_model.pkl"
output_pred_path = "c:/Users/shahi/OneDrive/Documents/AI INTERVIEW/predicted_2026.csv"
output_cleaned_path = "c:/Users/shahi/OneDrive/Documents/AI INTERVIEW/cleaned_dataset.csv"
output_frontend_path = "c:/Users/shahi/OneDrive/Documents/AI INTERVIEW/josaa-predictor/public/josaa_data.csv"

# Load raw data
print(f"Loading raw data from: {csv_path}...")
df = pd.read_csv(csv_path, engine="python", on_bad_lines="skip")

# Clean Columns
df.columns = (
    df.columns
      .str.strip()
      .str.lower()
      .str.replace(" ", "_")
)

df = df.rename(columns={
    "academic_program_name": "program",
    "seat_type": "category"
})

# Remove IITs
print("Filtering out IITs...")
df = df[
    ~df["institute"].str.contains(
        "indian institute of technology|iit",
        case=False,
        na=False
    )
]

# Numeric conversion
print("Converting rank, year, and round columns to numeric...")
for col in ["closing_rank", "opening_rank", "year", "round"]:
    if col in df.columns:
        df[col] = pd.to_numeric(df[col], errors="coerce")

# Drop rows with missing crucial fields
df = df.dropna(subset=[
    "institute",
    "program",
    "quota",
    "category",
    "gender",
    "closing_rank",
    "year",
    "round"
])

# Remove Duplicates by grouping and taking mean closing rank
print("Deduplicating entries...")
df = (
    df.groupby([
        "institute",
        "program",
        "quota",
        "category",
        "gender",
        "round",
        "year"
    ], as_index=False)
    .agg({
        "closing_rank": "mean",
        "opening_rank": "mean"
    })
)

# Sort
KEY = [
    "institute",
    "program",
    "quota",
    "category",
    "gender",
    "round"
]
print("Sorting data...")
df = df.sort_values(KEY + ["year"])

# Preserve a copy of cleaned dataframe before feature engineering and before 2026 rows
cleaned_df = df.copy()

# Create 2026 placeholder rows to project 2026 cutoffs
print("Creating 2026 placeholder rows...")
keys_df = df[KEY].drop_duplicates().copy()
keys_df["year"] = 2026
keys_df["closing_rank"] = np.nan
keys_df["opening_rank"] = np.nan

# Concatenate placeholder rows
df = pd.concat([df, keys_df], ignore_index=True)
df = df.sort_values(KEY + ["year"]).reset_index(drop=True)

# Optimized Vectorized Feature Engineering
print("Generating features (vectorized shifts)...")
t0 = time.time()
df["lag1"] = df.groupby(KEY)["closing_rank"].shift(1)
df["lag2"] = df.groupby(KEY)["closing_rank"].shift(2)
s3 = df.groupby(KEY)["closing_rank"].shift(3)
s4 = df.groupby(KEY)["closing_rank"].shift(4)
s5 = df.groupby(KEY)["closing_rank"].shift(5)

# Vectorized mean3 (rolling window of 3 shifted by 1)
sum3 = df["lag1"].fillna(0) + df["lag2"].fillna(0) + s3.fillna(0)
count3 = df["lag1"].notna().astype(int) + df["lag2"].notna().astype(int) + s3.notna().astype(int)
df["mean3"] = sum3 / count3.replace(0, np.nan)

# Vectorized rolling5 (rolling window of 5 shifted by 1)
sum5 = df["lag1"].fillna(0) + df["lag2"].fillna(0) + s3.fillna(0) + s4.fillna(0) + s5.fillna(0)
count5 = df["lag1"].notna().astype(int) + df["lag2"].notna().astype(int) + s3.notna().astype(int) + s4.notna().astype(int) + s5.notna().astype(int)
df["rolling5"] = sum5 / count5.replace(0, np.nan)

df["trend1"] = df["lag1"] - df["lag2"]

df["change_pct"] = (
    (df["lag1"] - df["lag2"])
    /
    (df["lag2"] + 1)
)
print(f"Features generated in {time.time() - t0:.2f} seconds.")

# Keep a version of the dataset with lags for model predictions
pred_ready_df = df.dropna(subset=["lag1"]).copy()

# Features list
FEATURES = [
    "institute",
    "program",
    "quota",
    "category",
    "gender",
    "year",
    "lag1",
    "lag2",
    "mean3",
    "rolling5",
    "trend1",
    "change_pct"
]

# Separate test set (2026)
test_df = pred_ready_df[pred_ready_df["year"] == 2026].copy()

print(f"Test Rows for 2026: {len(test_df)}")

# Load CatBoost model
print(f"Loading pickled model from: {model_path}...")
with open(model_path, "rb") as f:
    model_dict = pickle.load(f)

if isinstance(model_dict, dict) and "model" in model_dict:
    print("Extracted model from pickled dictionary.")
    model = model_dict["model"]
else:
    model = model_dict

# Predict
print("Predicting 2026 cutoffs...")
pred_log = model.predict(test_df[FEATURES])
pred = np.expm1(pred_log)

test_df["predicted_cutoff"] = pred

# Save precalculated predictions
print(f"Saving 2026 predictions to: {output_pred_path}...")
test_df.to_csv(output_pred_path, index=False)

# Save cleaned historical dataset (for trend plotting in app)
print(f"Saving cleaned dataset to: {output_cleaned_path}...")
cleaned_df.to_csv(output_cleaned_path, index=False)

# Save pivoted data for React Frontend
print("Generating pivoted dataset for React frontend...")
pivoted = cleaned_df.pivot(
    index=KEY,
    columns='year',
    values='closing_rank'
).reset_index()

# Rename columns (e.g. 2018 -> y2018, 2025 -> y2025)
rename_dict = {y: f'y{int(y)}' for y in pivoted.columns if isinstance(y, (int, float, np.integer)) or str(y).replace('.0','').isdigit()}
pivoted = pivoted.rename(columns=rename_dict)

# Merge 2026 predictions
pred_subset = test_df[KEY + ["predicted_cutoff"]].copy()
pred_subset = pred_subset.rename(columns={"predicted_cutoff": "pred2026"})

frontend_df = pd.merge(
    pivoted,
    pred_subset,
    on=KEY,
    how="left"
)

print(f"Saving pivoted frontend dataset to: {output_frontend_path}...")
frontend_df.to_csv(output_frontend_path, index=False)

print("="*80)
print(f"SUCCESSFULLY PRE-CALCULATED ALL DATA in {time.time() - start_time:.2f} seconds!")
print("="*80)
