"""
Manager Intelligence — Phase 6 of the ROADMAP.

Goes beyond manager_profiles.py to build opponent-specific scouting
cards covering:
  - Spend distribution by tier (how much goes to elite vs depth)
  - Position bias over career
  - Stars-and-scrubs vs. balanced roster tendencies
  - Bidding war likelihood (coefficient of variation of bids)
  - Known player archetypes they chase
  - 2026 predicted behavior and counter-strategies

Uses the full 2020-2025 auction_picks history plus manager_history
for display names.

Outputs:
  manager_intelligence.csv    - machine-readable profile per manager
  manager_intel_cards.md      - human-readable opponent scouting cards
"""

import os

import pandas as pd

from db_utils import load_table, save_report, save_table

LEAGUE_BUDGET = 200
ROSTER_SIZE = 16

# Foozeball-specific manager metadata (from league knowledge)
# Manager ID -> known tendencies/notes for narrative enrichment
MANAGER_NOTES = {
    "default": {
        "archetype": "Unknown",
        "known_targets": [],
        "counter": "Monitor spending patterns as draft progresses.",
    },
}

TIER_LABELS = {
    "elite": (50, 999),
    "star": (30, 49),
    "mid": (10, 29),
    "value": (2, 9),
    "dart": (0, 1),
}


def tier_of(bid):
    for label, (lo, hi) in TIER_LABELS.items():
        if lo <= bid <= hi:
            return label
    return "dart"


def compute_profiles(picks, manager_history):
    """One row per manager with behavioral metrics across all seasons."""

    # Join manager names
    if not manager_history.empty and "manager_name" in manager_history.columns:
        name_map = manager_history.set_index("manager_id")["manager_name"].to_dict()
    else:
        name_map = {}

    rows = []

    for team_id, group in picks.groupby("fantasy_team_id"):
        manager_id = group["manager_id"].iloc[0] if "manager_id" in group.columns else None
        manager_name = name_map.get(manager_id, group["fantasy_team"].iloc[0])
        seasons = sorted(group["season"].unique())

        # Tier distribution
        group["tier"] = group["bid_amount"].apply(tier_of)
        tier_counts = group["tier"].value_counts()
        tier_spend = group.groupby("tier")["bid_amount"].sum()
        total_spend = group["bid_amount"].sum()

        elite_pct = tier_spend.get("elite", 0) / total_spend * 100 if total_spend else 0
        star_pct = tier_spend.get("star", 0) / total_spend * 100 if total_spend else 0
        dart_count = tier_counts.get("dart", 0)

        # Position distribution
        pos_spend = group.groupby("position")["bid_amount"].sum()
        pos_pct = (pos_spend / total_spend * 100).round(1)
        top_pos = pos_pct.idxmax() if not pos_pct.empty else None
        rb_pct = pos_pct.get("RB", 0)
        wr_pct = pos_pct.get("WR", 0)
        qb_pct = pos_pct.get("QB", 0)
        te_pct = pos_pct.get("TE", 0)

        # Stars-and-scrubs score: CV of bid amounts (higher = more concentrated)
        bids = group["bid_amount"]
        cv = (bids.std() / bids.mean()) if bids.mean() > 0 else 0

        # Biggest single purchases ever
        top_picks = (
            group.nlargest(5, "bid_amount")[
                ["season", "player_name", "position", "bid_amount"]
            ]
            .to_dict("records")
        )

        # Average budget utilization per season
        avg_season_spend = group.groupby("season")["bid_amount"].sum().mean()
        avg_pct_budget = avg_season_spend / LEAGUE_BUDGET * 100

        # Max single bid as % of budget
        max_bid = group["bid_amount"].max()
        max_bid_pct = max_bid / LEAGUE_BUDGET * 100

        # How early do they make their big purchase? (pick_number of max bid)
        max_bid_pick = group.loc[group["bid_amount"].idxmax(), "pick_number"] \
            if "pick_number" in group.columns else None

        rows.append({
            "team_id": team_id,
            "manager_id": manager_id,
            "manager_name": manager_name,
            "seasons": len(seasons),
            "season_range": f"{min(seasons)}-{max(seasons)}",
            "avg_pct_budget_used": round(avg_pct_budget, 1),
            "elite_spend_pct": round(elite_pct, 1),
            "star_spend_pct": round(star_pct, 1),
            "dart_picks": int(dart_count),
            "rb_spend_pct": round(rb_pct, 1),
            "wr_spend_pct": round(wr_pct, 1),
            "qb_spend_pct": round(qb_pct, 1),
            "te_spend_pct": round(te_pct, 1),
            "stars_scrubs_cv": round(cv, 2),
            "max_single_bid": int(max_bid),
            "max_bid_pct_budget": round(max_bid_pct, 1),
            "max_bid_pick_number": max_bid_pick,
            "top_historical_picks": str(top_picks),
            "archetype": classify_archetype(elite_pct, cv, qb_pct, rb_pct, wr_pct),
        })

    return pd.DataFrame(rows)


def classify_archetype(elite_pct, cv, qb_pct, rb_pct, wr_pct):
    """Label a manager's primary auction style."""
    if cv > 1.2 and elite_pct > 45:
        return "Whale (stars-and-scrubs, elite concentration)"
    if qb_pct > 20:
        return "QB Chaser (overpays for elite QB)"
    if rb_pct > 45:
        return "RB Heavy (loads up on RBs)"
    if wr_pct > 45:
        return "WR Heavy (loads up on WRs)"
    if elite_pct > 40:
        return "Star Hunter (pays for ceilings)"
    if cv < 0.6:
        return "Balanced Builder (spreads budget evenly)"
    return "Opportunist (reactive, hard to predict)"


def generate_counter_strategy(row):
    """Per-manager draft day exploit based on their profile."""
    arch = row["archetype"]
    name = row["manager_name"]
    strategies = []

    if "Whale" in arch or "stars-and-scrubs" in arch:
        strategies.append(
            f"Nominate expensive players {name} loves early — "
            f"they concentrate heavily on elites and get trapped. "
            f"Once their elite budget is gone, ignore them."
        )
    if "QB Chaser" in arch:
        strategies.append(
            f"Let {name} set the QB market. Do not bid against them on QBs. "
            f"They reliably inflate prices 30-50% above value."
        )
    if "RB Heavy" in arch:
        strategies.append(
            f"{name} will fight hard for elite RBs. "
            f"Nominate RB1s to drain their budget, then pivot to WR value."
        )
    if "WR Heavy" in arch:
        strategies.append(
            f"{name} drives WR1 prices up. "
            f"Nominate elite WRs to drain them, then target RB value."
        )
    if "Balanced" in arch:
        strategies.append(
            f"{name} is the hardest to exploit — they don't panic. "
            f"Don't get into incremental bidding wars with them late. "
            f"Instead target positions they haven't filled yet to force their hand."
        )

    if row["dart_picks"] > 8:
        strategies.append(
            f"{name} stockpiles dart throws ($1 players). "
            f"They likely run out of real budget mid-draft — "
            f"watch for their max bid to drop below $10 after pick ~8."
        )

    if row["max_bid_pct_budget"] > 35:
        strategies.append(
            f"Warning: {name} has a history of spending "
            f"${row['max_single_bid']} on a single player "
            f"({row['max_bid_pct_budget']}% of budget). "
            f"They can destroy a nomination for any top-5 player."
        )

    return " | ".join(strategies) if strategies else "Insufficient history to profile."


def build_scouting_cards(profiles):
    lines = [
        "# Foozeball 2026 — Manager Intelligence Cards",
        "",
        "Pre-draft scouting report. Read before the auction.",
        "",
    ]

    for _, row in profiles.sort_values("elite_spend_pct", ascending=False).iterrows():
        lines.append(f"---")
        lines.append(f"## {row['manager_name']}")
        lines.append(f"**Archetype:** {row['archetype']}")
        lines.append(
            f"**Seasons tracked:** {row['seasons']} ({row['season_range']})"
        )
        lines.append("")

        lines.append("**Spending DNA:**")
        lines.append(f"- Elite tier (≥$50): {row['elite_spend_pct']}% of budget")
        lines.append(f"- Star tier ($30–49): {row['star_spend_pct']}% of budget")
        lines.append(f"- Dart picks ($1): {row['dart_picks']} avg per season")
        lines.append(
            f"- Stars-and-scrubs index: {row['stars_scrubs_cv']} "
            f"({'concentrated' if row['stars_scrubs_cv'] > 1.0 else 'spread'})"
        )
        lines.append("")

        lines.append("**Position allocation:**")
        lines.append(
            f"- RB {row['rb_spend_pct']}% | "
            f"WR {row['wr_spend_pct']}% | "
            f"QB {row['qb_spend_pct']}% | "
            f"TE {row['te_spend_pct']}%"
        )
        lines.append("")

        lines.append(
            f"**Biggest bid ever:** ${row['max_single_bid']} "
            f"({row['max_bid_pct_budget']}% of budget)"
        )
        lines.append("")

        counter = generate_counter_strategy(row)
        lines.append("**Your counter-strategy:**")
        for part in counter.split(" | "):
            lines.append(f"- {part}")

        lines.append("")

    return "\n".join(lines)


def main():
    picks = load_table("auction_picks")

    try:
        manager_history = load_table("manager_history")
    except Exception:
        manager_history = pd.DataFrame()

    # Join manager_id from auction_features if available
    try:
        features = load_table("auction_features")
        id_map = features[["fantasy_team_id", "manager_id"]].drop_duplicates()
        picks = picks.merge(id_map, on="fantasy_team_id", how="left")
    except Exception:
        picks["manager_id"] = None

    profiles = compute_profiles(picks, manager_history)

    save_table(profiles, "manager_intelligence")
    save_report(
        profiles.drop(columns=["top_historical_picks"], errors="ignore"),
        "manager_intelligence.csv",
    )

    cards = build_scouting_cards(profiles)
    reports_dir = os.path.join(
        os.path.dirname(__file__), "..", "exports", "reports"
    )
    os.makedirs(reports_dir, exist_ok=True)
    with open(os.path.join(reports_dir, "manager_intel_cards.md"), "w", encoding="utf-8") as f:
        f.write(cards)
    print(f"  -> manager_intel_cards.md ({len(profiles)} managers profiled)")

    return profiles


if __name__ == "__main__":
    main()
