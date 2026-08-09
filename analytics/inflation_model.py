"""
Inflation model: calibrates price multipliers for this specific league
based on 2020–2025 historical auction data vs. standard ESPN auction
values for the same players in the same years.

Standard auction values come from public ADP/auction data. Because we
don't have an exact year-matched "standard value" for every player, we
use position-rank as a proxy: the Nth-best player at a position in a
given year maps to a known standard auction value band. This gives us
per-position, per-tier multipliers that reflect how much THIS ROOM
overpays relative to consensus.

Outputs:
    inflation_model.csv     - per position/tier multipliers
    inflation_summary.md    - human-readable pre-draft cheat sheet
    inflation_model table   - written to DB for use by auction_board
"""

import os

import pandas as pd

from db_utils import load_table, save_report, save_table

# Standard PPR auction value bands by position rank within a season.
# Source: consensus of historical FantasyPros/ESPN auction data.
# These are "what a normal 12-team $200 PPR auction would pay."
STANDARD_VALUES = {
    "QB": {1: 35, 2: 28, 3: 22, 4: 16, 5: 10, "default": 5},
    "RB": {
        1: 65, 2: 55, 3: 45, 4: 38, 5: 32, 6: 26, 7: 20,
        8: 15, 9: 10, 10: 7, "default": 3,
    },
    "WR": {
        1: 60, 2: 50, 3: 42, 4: 35, 5: 28, 6: 22, 7: 17,
        8: 12, 9: 8, 10: 5, "default": 2,
    },
    "TE": {1: 40, 2: 28, 3: 18, 4: 10, 5: 5, "default": 2},
    "K":  {"default": 1},
    "D/ST": {1: 5, 2: 3, "default": 1},
}

# Price tiers by bid amount (league-specific thresholds)
def classify_tier(bid):
    if bid >= 50:
        return "Elite ($50+)"
    elif bid >= 30:
        return "Star ($30-49)"
    elif bid >= 10:
        return "Mid ($10-29)"
    elif bid >= 2:
        return "Value ($2-9)"
    else:
        return "Dart ($1)"


def get_standard_value(position, pos_rank):
    """Look up what a normal league would pay for the Nth player at a position."""
    table = STANDARD_VALUES.get(position, {})
    if pos_rank in table:
        return table[pos_rank]
    # Interpolate for ranks beyond the table
    max_rank = max((k for k in table if isinstance(k, int)), default=1)
    if pos_rank > max_rank:
        return table.get("default", 1)
    return table.get(pos_rank, table.get("default", 1))


def compute_inflation(picks):
    """
    For each pick, assign a position rank within that season (by bid
    amount — imperfect but consistent) and look up the standard value
    for that rank. Multiplier = actual / standard.
    """
    rows = []

    for season, season_df in picks.groupby("season"):
        for position, pos_df in season_df.groupby("position"):
            # Rank by bid descending within position+season
            pos_df = pos_df.copy().sort_values("bid_amount", ascending=False)
            pos_df["pos_rank"] = range(1, len(pos_df) + 1)

            for _, row in pos_df.iterrows():
                std_val = get_standard_value(position, row["pos_rank"])
                actual = row["bid_amount"]

                multiplier = actual / std_val if std_val > 0 else None
                dollar_premium = actual - std_val

                rows.append({
                    "season": season,
                    "position": position,
                    "pos_rank": row["pos_rank"],
                    "player_name": row["player_name"],
                    "fantasy_team": row.get("fantasy_team"),
                    "actual_price": actual,
                    "standard_value": std_val,
                    "dollar_premium": dollar_premium,
                    "multiplier": round(multiplier, 3) if multiplier else None,
                    "tier": classify_tier(actual),
                })

    return pd.DataFrame(rows)


def build_position_tier_summary(df):
    """
    Aggregate multipliers by position + tier — the actual cheat sheet
    numbers you use to adjust ESPN's values at the draft.
    """
    summary = (
        df[df["multiplier"].notna() & (df["actual_price"] > 1)]
        .groupby(["position", "tier"])
        .agg(
            avg_multiplier=("multiplier", "mean"),
            avg_dollar_premium=("dollar_premium", "mean"),
            sample_size=("multiplier", "count"),
            avg_actual=("actual_price", "mean"),
            avg_standard=("standard_value", "mean"),
        )
        .round(3)
        .reset_index()
        .sort_values(["position", "avg_actual"], ascending=[True, False])
    )
    summary["avg_multiplier"] = summary["avg_multiplier"].round(2)
    summary["avg_dollar_premium"] = summary["avg_dollar_premium"].round(1)
    return summary


def build_position_summary(df):
    """Overall per-position multiplier (any tier, bids > $1)."""
    return (
        df[df["multiplier"].notna() & (df["actual_price"] > 1)]
        .groupby("position")
        .agg(
            avg_multiplier=("multiplier", "mean"),
            avg_dollar_premium=("dollar_premium", "mean"),
            avg_actual=("actual_price", "mean"),
            sample_size=("multiplier", "count"),
        )
        .round(2)
        .reset_index()
        .sort_values("avg_multiplier", ascending=False)
    )


def build_narrative(pos_summary, tier_summary):
    lines = [
        "# Foozeball Inflation Model — 2020–2025",
        "",
        "How much this league overpays vs. a standard 12-team $200 PPR auction.",
        "Multiplier > 1.0 = your league pays MORE than consensus.",
        "",
        "## Position-Level Inflation",
        "",
        "| Position | Avg Multiplier | Avg Premium | Avg Actual | Sample |",
        "|---|---|---|---|---|",
    ]
    for _, r in pos_summary.iterrows():
        lines.append(
            f"| {r['position']} | {r['avg_multiplier']}x"
            f" | +${r['avg_dollar_premium']:.1f}"
            f" | ${r['avg_actual']:.0f}"
            f" | {int(r['sample_size'])} picks |"
        )

    lines += [
        "",
        "## Tier Breakdown (where the premiums are concentrated)",
        "",
        "| Position | Tier | Multiplier | $ Premium | Avg Actual |",
        "|---|---|---|---|---|",
    ]
    for _, r in tier_summary.iterrows():
        lines.append(
            f"| {r['position']} | {r['tier']}"
            f" | {r['avg_multiplier']}x"
            f" | +${r['avg_dollar_premium']:.1f}"
            f" | ${r['avg_actual']:.0f} |"
        )

    lines += [
        "",
        "## Draft Day Rules of Thumb",
        "",
    ]

    # Auto-generate rules from the data
    for _, r in pos_summary.iterrows():
        pos = r["position"]
        mult = r["avg_multiplier"]
        prem = r["avg_dollar_premium"]
        if mult > 1.3:
            lines.append(
                f"- **{pos}**: Heavy premium market (+{prem:.0f}$ avg). "
                f"Add ~{int((mult-1)*100)}% to any standard value. "
                f"Elite {pos}s especially — this room will fight."
            )
        elif mult > 1.1:
            lines.append(
                f"- **{pos}**: Moderate premium (+{prem:.0f}$ avg). "
                f"Add ~{int((mult-1)*100)}% to standard values."
            )
        elif mult < 0.95:
            lines.append(
                f"- **{pos}**: Actually *below* market (-${abs(prem):.0f} avg). "
                f"Value available if you're patient."
            )
        else:
            lines.append(
                f"- **{pos}**: Near market rate. Standard values mostly apply."
            )

    return "\n".join(lines)


def main():
    picks = load_table("auction_picks")

    raw = compute_inflation(picks)
    pos_summary = build_position_summary(raw)
    tier_summary = build_position_tier_summary(raw)

    save_table(raw, "inflation_raw")
    save_table(pos_summary, "inflation_by_position")
    save_table(tier_summary, "inflation_by_tier")

    save_report(pos_summary, "inflation_model.csv")
    save_report(tier_summary, "inflation_tiers.csv")

    narrative = build_narrative(pos_summary, tier_summary)
    reports_dir = os.path.join(
        os.path.dirname(__file__), "..", "exports", "reports"
    )
    os.makedirs(reports_dir, exist_ok=True)
    with open(os.path.join(reports_dir, "inflation_summary.md"), "w", encoding="utf-8") as f:
        f.write(narrative)
    print(f"  -> inflation_summary.md")

    print("\nPosition inflation summary:")
    print(pos_summary.to_string(index=False))

    return pos_summary, tier_summary


if __name__ == "__main__":
    main()
