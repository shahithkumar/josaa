import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go
import os

# Set page config
st.set_page_config(
    page_title="JOSAA Cutoff Predictor 2026",
    page_icon="🎓",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Premium Custom styling
st.markdown("""
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&family=Playfair+Display:ital,wght@0,600;1,400&display=swap');
        
        /* Font styles */
        html, body, [class*="css"] {
            font-family: 'Outfit', sans-serif;
        }
        
        h1, h2, h3 {
            font-family: 'Outfit', sans-serif;
            font-weight: 800;
        }
        
        /* Main title styling with gradient */
        .main-title {
            background: linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            font-size: 3rem;
            font-weight: 800;
            margin-bottom: 0.2rem;
            text-align: center;
        }
        .subtitle {
            font-size: 1.15rem;
            color: #64748b;
            text-align: center;
            margin-bottom: 2rem;
            font-weight: 400;
        }
        
        /* Glassmorphism containers */
        .metric-card {
            background: rgba(255, 255, 255, 0.05);
            border-radius: 16px;
            padding: 1.5rem;
            border: 1px solid rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(10px);
            box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);
            text-align: center;
            transition: all 0.3s ease;
        }
        
        .metric-card:hover {
            transform: translateY(-5px);
            border-color: rgba(99, 102, 241, 0.4);
            box-shadow: 0 10px 30px rgba(99, 102, 241, 0.15);
        }
        
        .metric-value {
            font-size: 2.2rem;
            font-weight: 800;
            color: #6366f1;
            margin-bottom: 0.3rem;
        }
        
        .metric-label {
            font-size: 0.9rem;
            color: #94a3b8;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        
        /* Section styling */
        .section-header {
            border-bottom: 2px solid rgba(99, 102, 241, 0.2);
            padding-bottom: 0.5rem;
            margin-top: 1.5rem;
            margin-bottom: 1rem;
            color: #f1f5f9;
        }
        
        /* Custom Table Styling */
        div[data-testid="stDataFrame"] {
            border-radius: 12px;
            overflow: hidden;
            border: 1px solid rgba(255, 255, 255, 0.05);
        }
    </style>
""", unsafe_allow_html=True)

# App Data paths
pred_path = "c:/Users/shahi/OneDrive/Documents/AI INTERVIEW/predicted_2026.csv"
cleaned_path = "c:/Users/shahi/OneDrive/Documents/AI INTERVIEW/cleaned_dataset.csv"
pred_path_2025 = "c:/Users/shahi/OneDrive/Documents/AI INTERVIEW/predicted_2025.csv"

# Load Datasets with caching
@st.cache_data
def load_data():
    if not os.path.exists(pred_path) or not os.path.exists(cleaned_path):
        return None, None
    pred_df = pd.read_csv(pred_path)
    hist_df = pd.read_csv(cleaned_path)
    return pred_df, hist_df

pred_df, hist_df = load_data()

# Header Section
st.markdown("<h1 class='main-title'>JOSAA College Predictor & Trend Analyzer</h1>", unsafe_allow_html=True)
st.markdown("<p class='subtitle'>Forecast JOSAA cutoff trends and find eligible colleges using machine learning predictions for 2026</p>", unsafe_allow_html=True)

if pred_df is None or hist_df is None:
    st.error("⚠️ Precalculated data files (`predicted_2026.csv` and `cleaned_dataset.csv`) were not found.")
    st.info("💡 Please run the precalculation script `generate_predictions.py` to process the data and generate predictions using the CatBoost model.")
    st.stop()

# Sidebar inputs
st.sidebar.markdown("### 🔍 Search Criteria")

# Input for Rank
user_rank = st.sidebar.number_input(
    "Enter JEE Rank (CRL or Category Rank)", 
    min_value=1, 
    max_value=1000000, 
    value=15000, 
    step=100
)

# Extract options from data
categories = sorted(pred_df["category"].dropna().unique())
quotas = sorted(pred_df["quota"].dropna().unique())
genders = sorted(pred_df["gender"].dropna().unique())
rounds = sorted(pred_df["round"].dropna().unique())

selected_category = st.sidebar.selectbox("Category", categories, index=categories.index("OPEN") if "OPEN" in categories else 0)
selected_gender = st.sidebar.selectbox("Gender", genders, index=0)
selected_quota = st.sidebar.multiselect("Quota (Select all that apply)", quotas, default=quotas)
selected_round = st.sidebar.selectbox("Counseling Round", ["All"] + list(rounds), index=0)

# Sidebar Filter Options
st.sidebar.markdown("### ⚙️ Filters")
margin_type = st.sidebar.radio("College Matches Type", ["Eligible Only (Cutoff >= Rank)", "Dream & Eligible (Cutoff >= Rank - 2000)", "All Predicted Colleges"])

# Input filter for search
search_inst = st.sidebar.text_input("Search Institute Name", "").strip()
search_prog = st.sidebar.text_input("Search Program / Branch", "").strip()

# Apply Filters to 2026 Predictions
filtered_df = pred_df.copy()

# Filter Category
filtered_df = filtered_df[filtered_df["category"] == selected_category]

# Filter Gender
filtered_df = filtered_df[filtered_df["gender"] == selected_gender]

# Filter Quota
if selected_quota:
    filtered_df = filtered_df[filtered_df["quota"].isin(selected_quota)]

# Filter Round
if selected_round != "All":
    filtered_df = filtered_df[filtered_df["round"] == selected_round]

# Filter text
if search_inst:
    filtered_df = filtered_df[filtered_df["institute"].str.contains(search_inst, case=False, na=False)]
if search_prog:
    filtered_df = filtered_df[filtered_df["program"].str.contains(search_prog, case=False, na=False)]

# Calculate safety margin: predicted_cutoff - user_rank
filtered_df["predicted_cutoff"] = filtered_df["predicted_cutoff"].round(1)
filtered_df["safety_margin"] = (filtered_df["predicted_cutoff"] - user_rank).astype(int)

# Filter by Match Type
if margin_type == "Eligible Only (Cutoff >= Rank)":
    results_df = filtered_df[filtered_df["predicted_cutoff"] >= user_rank].copy()
elif margin_type == "Dream & Eligible (Cutoff >= Rank - 2000)":
    results_df = filtered_df[filtered_df["predicted_cutoff"] >= (user_rank - 2000)].copy()
else:
    results_df = filtered_df.copy()

# Sort results by safety margin (closest match first)
results_df = results_df.sort_values(by="safety_margin")

# --- UI layout ---
# 1. KPIs Row
col1, col2, col3, col4 = st.columns(4)

total_matches = len(results_df[results_df["predicted_cutoff"] >= user_rank])
dream_matches = len(results_df[(results_df["predicted_cutoff"] < user_rank) & (results_df["predicted_cutoff"] >= user_rank - 2000)])

with col1:
    st.markdown(f"""
        <div class="metric-card">
            <div class="metric-value">{total_matches:,}</div>
            <div class="metric-label">Eligible Options</div>
        </div>
    """, unsafe_allow_html=True)

with col2:
    st.markdown(f"""
        <div class="metric-card">
            <div class="metric-value" style="color: #fb7185;">{dream_matches:,}</div>
            <div class="metric-label">Dream/Ambitious Options</div>
        </div>
    """, unsafe_allow_html=True)

with col3:
    safest_margin = results_df["safety_margin"].max() if len(results_df) > 0 else 0
    st.markdown(f"""
        <div class="metric-card">
            <div class="metric-value" style="color: #34d399;">{"+" if safest_margin >= 0 else ""}{safest_margin:,}</div>
            <div class="metric-label">Max Safety Margin</div>
        </div>
    """, unsafe_allow_html=True)

with col4:
    best_opt = results_df[results_df["predicted_cutoff"] >= user_rank].head(1)
    best_opt_name = best_opt["institute"].iloc[0][:20] + "..." if len(best_opt) > 0 else "N/A"
    st.markdown(f"""
        <div class="metric-card">
            <div class="metric-value" style="color: #f59e0b; font-size: 1.3rem; padding: 0.65rem 0;">{best_opt_name}</div>
            <div class="metric-label">Closest Match</div>
        </div>
    """, unsafe_allow_html=True)

st.markdown("<br>", unsafe_allow_html=True)

# 2. Results Dataframe & Trend chart columns
left_panel, right_panel = st.columns([1.1, 0.9])

with left_panel:
    st.markdown("<h3 class='section-header'>Eligible & Dream Colleges (2026 Forecasts)</h3>", unsafe_allow_html=True)
    if len(results_df) == 0:
        st.info("🔍 No colleges found matching the selected filters and rank. Try adjusting your rank or changing categories/filters.")
    else:
        # Style dataframe for view
        display_cols = ["institute", "program", "quota", "round", "predicted_cutoff", "safety_margin"]
        
        # Format the df to display beautifully
        view_df = results_df[display_cols].copy()
        view_df.columns = ["Institute", "Academic Program", "Quota", "Round", "Predicted Cutoff", "Safety Margin"]
        
        # Add color indicators for safety margins
        def color_margin(val):
            if val < 0:
                return 'color: #f87171; font-weight: bold;'  # Dream/Ambitious (red)
            elif val < 2000:
                return 'color: #fbbf24;'  # Close match (orange)
            else:
                return 'color: #34d399;'  # Very safe (green)
        
        st.write("👉 *Select a row in the table below to view historical cutoff trend charts in the right panel.*")
        
        # Interactive selection using streamilit data_editor or dataframe selection
        event = st.dataframe(
            view_df,
            use_container_width=True,
            hide_index=True,
            on_select="rerun",
            selection_mode="single-row"
        )
        
        # Get selected row index
        selected_row_idx = None
        if event and 'selection' in event and 'rows' in event['selection'] and event['selection']['rows']:
            selected_row_idx = event['selection']['rows'][0]

with right_panel:
    st.markdown("<h3 class='section-header'>Historical Trend Analysis</h3>", unsafe_allow_html=True)
    
    # Identify which college to plot
    if selected_row_idx is not None and selected_row_idx < len(results_df):
        row = results_df.iloc[selected_row_idx]
        inst = row["institute"]
        prog = row["program"]
        quota = row["quota"]
        cat = row["category"]
        gend = row["gender"]
        rnd = row["round"]
        pred_val = row["predicted_cutoff"]
    else:
        # Default to the top choice if no row is selected
        if len(results_df) > 0:
            row = results_df.iloc[0]
            inst = row["institute"]
            prog = row["program"]
            quota = row["quota"]
            cat = row["category"]
            gend = row["gender"]
            rnd = row["round"]
            pred_val = row["predicted_cutoff"]
        else:
            inst = None
            
    if inst is None:
        st.info("📈 Select a college from the left table to visualize its cutoff trend from 2018 to 2026.")
    else:
        # Query historical data
        hist_match = hist_df[
            (hist_df["institute"] == inst) &
            (hist_df["program"] == prog) &
            (hist_df["quota"] == quota) &
            (hist_df["category"] == cat) &
            (hist_df["gender"] == gend) &
            (hist_df["round"] == rnd)
        ].sort_values("year")
        
        st.markdown(f"**Institute:** `{inst}`")
        st.markdown(f"**Program:** *{prog}*")
        st.markdown(f"**Category:** `{cat}` | **Quota:** `{quota}` | **Gender:** `{gend}` | **Round:** `{rnd}`")
        
        if len(hist_match) == 0:
            st.warning("⚠️ No historical data matches found for the exact combination. Here's the prediction info:")
            st.metric(label="Predicted 2026 Cutoff", value=f"{int(pred_val):,}")
        else:
            # Build historical data points
            plot_df = hist_match[["year", "closing_rank"]].copy()
            plot_df = plot_df.rename(columns={"closing_rank": "Cutoff Rank"})
            
            # Create interactive Plotly chart
            fig = go.Figure()
            
            # Plot historical actuals
            actual_df = plot_df[plot_df["year"] <= 2025]
            fig.add_trace(go.Scatter(
                x=actual_df["year"],
                y=actual_df["Cutoff Rank"],
                mode='lines+markers',
                name='Actual Cutoff (2018-2025)',
                line=dict(color='#8b5cf6', width=3),
                marker=dict(size=8, symbol='circle')
            ))
            
            # Plot 2026 prediction point & connect it to 2025
            last_actual_year = actual_df["year"].max()
            last_actual_val = actual_df[actual_df["year"] == last_actual_year]["Cutoff Rank"].iloc[0] if len(actual_df) > 0 else None
            
            pred_years = [last_actual_year, 2026] if last_actual_year else [2026]
            pred_vals = [last_actual_val, pred_val] if last_actual_val else [pred_val]
            
            fig.add_trace(go.Scatter(
                x=pred_years,
                y=pred_vals,
                mode='lines+markers',
                name='Predicted Cutoff 2026',
                line=dict(color='#ec4899', width=3, dash='dash'),
                marker=dict(size=10, symbol='star', color='#ec4899')
            ))
            
            # Plot user rank line for reference
            fig.add_shape(
                type="line",
                x0=plot_df["year"].min(),
                y0=user_rank,
                x1=2026,
                y1=user_rank,
                line=dict(color="#f43f5e", width=2, dash="dashdot"),
                name="Your Rank"
            )
            
            # Customize chart aesthetics
            fig.update_layout(
                title=dict(
                    text="Cutoff Rank Trend Over Years",
                    font=dict(size=16, family="Outfit")
                ),
                xaxis=dict(
                    title="Year",
                    tickmode='linear',
                    gridcolor='rgba(255,255,255,0.05)',
                    tickfont=dict(family="Outfit")
                ),
                yaxis=dict(
                    title="Closing Cutoff Rank",
                    autorange="reversed", # Standard for rank plots (smaller rank is better / higher on y-axis)
                    gridcolor='rgba(255,255,255,0.05)',
                    tickfont=dict(family="Outfit")
                ),
                legend=dict(
                    orientation="h",
                    yanchor="bottom",
                    y=1.02,
                    xanchor="right",
                    x=1,
                    font=dict(family="Outfit")
                ),
                paper_bgcolor='rgba(0,0,0,0)',
                plot_bgcolor='rgba(0,0,0,0)',
                font=dict(color='#f1f5f9'),
                margin=dict(l=40, r=40, t=80, b=40)
            )
            
            st.plotly_chart(fig, use_container_width=True)
            
            # Text analysis of the trend
            if len(actual_df) > 1:
                first_year = actual_df["year"].min()
                last_year = actual_df["year"].max()
                first_val = actual_df["Cutoff Rank"].iloc[0]
                last_val = actual_df["Cutoff Rank"].iloc[-1]
                trend_direction = "increased (easier to get in)" if last_val > first_val else "decreased (harder to get in)"
                st.markdown(f"ℹ️ **Trend analysis:** Between {first_year} and {last_year}, the cutoff rank for this course has **{trend_direction}** by **{abs(int(last_val - first_val)):,}** ranks.")
                
                # Check accuracy of 2025 prediction if predicted_2025.csv exists
                if os.path.exists(pred_path_2025):
                    try:
                        pred_df_2025 = pd.read_csv(pred_path_2025)
                        match_2025_pred = pred_df_2025[
                            (pred_df_2025["institute"] == inst) &
                            (pred_df_2025["program"] == prog) &
                            (pred_df_2025["quota"] == quota) &
                            (pred_df_2025["category"] == cat) &
                            (pred_df_2025["gender"] == gend) &
                            (pred_df_2025["round"] == rnd)
                        ]
                        if len(match_2025_pred) > 0 and 2025 in actual_df["year"].values:
                            pred_2025_val = match_2025_pred["predicted_cutoff"].iloc[0]
                            actual_2025_val = actual_df[actual_df["year"] == 2025]["Cutoff Rank"].iloc[0]
                            err = abs(actual_2025_val - pred_2025_val)
                            mape_val = (err / actual_2025_val) * 100
                            st.markdown(f"🎯 **Model Accuracy for 2025:** Actual was **{int(actual_2025_val):,}**, predicted was **{int(pred_2025_val):,}** (Error of **{int(err):,}** ranks / **{mape_val:.1f}%**).")
                    except Exception:
                        pass
