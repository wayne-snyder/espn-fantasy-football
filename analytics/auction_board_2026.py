"""
2026 Auction Board — Foozeball-adjusted player values.

Takes the live ESPN auction values fetch_players.py pulled for the
full player pool (falling back to a small embedded list if that
didn't run) and applies your league's historical inflation multipliers
from inflation_model.py.

Outputs:
  auction_board_2026.csv     - full ranked board with Foozeball prices
  auction_board_2026.json    - consumed by the live React dashboard
  tier_targets_2026.md       - narrative tier-by-tier targets
"""

import json
import os

import pandas as pd

from db_utils import load_table, save_report

LEAGUE_BUDGET = 200
NUM_TEAMS = 12
ROSTER_SIZE = 16

# -----------------------------------------------------------------------
# Fallback only — used when fetch_players.py hasn't produced
# exports/player_pool_2026.csv (e.g. ESPN unreachable). The real board
# is built from live ESPN auction values via load_player_pool() below.
# -----------------------------------------------------------------------
STANDARD_PLAYERS_2026 = [
    # QB
    {"player": "Josh Allen", "position": "QB", "nfl_team": "BUF", "std_value": 38},
    {"player": "Lamar Jackson", "position": "QB", "nfl_team": "BAL", "std_value": 35},
    {"player": "Jalen Hurts", "position": "QB", "nfl_team": "PHI", "std_value": 30},
    {"player": "Patrick Mahomes", "position": "QB", "nfl_team": "KC", "std_value": 28},
    {"player": "Joe Burrow", "position": "QB", "nfl_team": "CIN", "std_value": 22},
    {"player": "Jayden Daniels", "position": "QB", "nfl_team": "WAS", "std_value": 20},
    {"player": "Caleb Williams", "position": "QB", "nfl_team": "CHI", "std_value": 16},
    {"player": "Drake Maye", "position": "QB", "nfl_team": "NE", "std_value": 14},
    {"player": "Sam Darnold", "position": "QB", "nfl_team": "MIN", "std_value": 10},
    {"player": "Kyler Murray", "position": "QB", "nfl_team": "ARI", "std_value": 10},
    {"player": "Anthony Richardson", "position": "QB", "nfl_team": "IND", "std_value": 9},
    {"player": "Tua Tagovailoa", "position": "QB", "nfl_team": "MIA", "std_value": 8},
    # RB
    {"player": "Bijan Robinson", "position": "RB", "nfl_team": "ATL", "std_value": 58},
    {"player": "Jahmyr Gibbs", "position": "RB", "nfl_team": "DET", "std_value": 54},
    {"player": "Christian McCaffrey", "position": "RB", "nfl_team": "SF", "std_value": 50},
    {"player": "Breece Hall", "position": "RB", "nfl_team": "NYJ", "std_value": 42},
    {"player": "De'Von Achane", "position": "RB", "nfl_team": "MIA", "std_value": 40},
    {"player": "Saquon Barkley", "position": "RB", "nfl_team": "PHI", "std_value": 38},
    {"player": "Josh Jacobs", "position": "RB", "nfl_team": "GB", "std_value": 30},
    {"player": "Jonathan Taylor", "position": "RB", "nfl_team": "IND", "std_value": 28},
    {"player": "Rachaad White", "position": "RB", "nfl_team": "TB", "std_value": 22},
    {"player": "Kyren Williams", "position": "RB", "nfl_team": "LAR", "std_value": 22},
    {"player": "Tony Pollard", "position": "RB", "nfl_team": "TEN", "std_value": 18},
    {"player": "Joe Mixon", "position": "RB", "nfl_team": "HOU", "std_value": 16},
    {"player": "James Conner", "position": "RB", "nfl_team": "ARI", "std_value": 14},
    {"player": "Derrick Henry", "position": "RB", "nfl_team": "BAL", "std_value": 14},
    {"player": "Isiah Pacheco", "position": "RB", "nfl_team": "KC", "std_value": 14},
    {"player": "Austin Ekeler", "position": "RB", "nfl_team": "FA", "std_value": 8},
    {"player": "Najee Harris", "position": "RB", "nfl_team": "PIT", "std_value": 8},
    {"player": "Jaleel McLaughlin", "position": "RB", "nfl_team": "DEN", "std_value": 6},
    {"player": "Tyjae Spears", "position": "RB", "nfl_team": "TEN", "std_value": 6},
    {"player": "Zach Charbonnet", "position": "RB", "nfl_team": "SEA", "std_value": 5},
    # WR
    {"player": "Ja'Marr Chase", "position": "WR", "nfl_team": "CIN", "std_value": 60},
    {"player": "CeeDee Lamb", "position": "WR", "nfl_team": "DAL", "std_value": 56},
    {"player": "Justin Jefferson", "position": "WR", "nfl_team": "MIN", "std_value": 54},
    {"player": "Puka Nacua", "position": "WR", "nfl_team": "LAR", "std_value": 42},
    {"player": "A.J. Brown", "position": "WR", "nfl_team": "PHI", "std_value": 40},
    {"player": "Amon-Ra St. Brown", "position": "WR", "nfl_team": "DET", "std_value": 38},
    {"player": "Tyreek Hill", "position": "WR", "nfl_team": "MIA", "std_value": 36},
    {"player": "Stefon Diggs", "position": "WR", "nfl_team": "HOU", "std_value": 30},
    {"player": "Davante Adams", "position": "WR", "nfl_team": "NYJ", "std_value": 28},
    {"player": "DeVonta Smith", "position": "WR", "nfl_team": "PHI", "std_value": 24},
    {"player": "Nico Collins", "position": "WR", "nfl_team": "HOU", "std_value": 24},
    {"player": "Rashee Rice", "position": "WR", "nfl_team": "KC", "std_value": 22},
    {"player": "Michael Pittman Jr.", "position": "WR", "nfl_team": "IND", "std_value": 18},
    {"player": "Drake London", "position": "WR", "nfl_team": "ATL", "std_value": 18},
    {"player": "Keenan Allen", "position": "WR", "nfl_team": "CHI", "std_value": 16},
    {"player": "Chris Olave", "position": "WR", "nfl_team": "NO", "std_value": 16},
    {"player": "Jaylen Waddle", "position": "WR", "nfl_team": "MIA", "std_value": 16},
    {"player": "Zay Flowers", "position": "WR", "nfl_team": "BAL", "std_value": 14},
    {"player": "Courtland Sutton", "position": "WR", "nfl_team": "DEN", "std_value": 12},
    {"player": "Tee Higgins", "position": "WR", "nfl_team": "CIN", "std_value": 12},
    {"player": "Terry McLaurin", "position": "WR", "nfl_team": "WAS", "std_value": 12},
    {"player": "Tank Dell", "position": "WR", "nfl_team": "HOU", "std_value": 10},
    {"player": "Brandin Cooks", "position": "WR", "nfl_team": "DAL", "std_value": 6},
    {"player": "Calvin Ridley", "position": "WR", "nfl_team": "TEN", "std_value": 6},
    # TE
    {"player": "Sam LaPorta", "position": "TE", "nfl_team": "DET", "std_value": 28},
    {"player": "Trey McBride", "position": "TE", "nfl_team": "ARI", "std_value": 26},
    {"player": "Brock Bowers", "position": "TE", "nfl_team": "LV", "std_value": 24},
    {"player": "Mark Andrews", "position": "TE", "nfl_team": "BAL", "std_value": 22},
    {"player": "George Kittle", "position": "TE", "nfl_team": "SF", "std_value": 20},
    {"player": "Travis Kelce", "position": "TE", "nfl_team": "KC", "std_value": 18},
    {"player": "T.J. Hockenson", "position": "TE", "nfl_team": "MIN", "std_value": 12},
    {"player": "David Njoku", "position": "TE", "nfl_team": "CLE", "std_value": 10},
    {"player": "Dalton Kincaid", "position": "TE", "nfl_team": "BUF", "std_value": 8},
    {"player": "Jake Ferguson", "position": "TE", "nfl_team": "DAL", "std_value": 7},
    {"player": "Cole Kmet", "position": "TE", "nfl_team": "CHI", "std_value": 6},
    {"player": "Pat Freiermuth", "position": "TE", "nfl_team": "PIT", "std_value": 5},
    # K / DST — minimal inflation expected
    {"player": "Justin Tucker", "position": "K", "nfl_team": "BAL", "std_value": 2},
    {"player": "Harrison Butker", "position": "K", "nfl_team": "KC", "std_value": 2},
    {"player": "Evan McPherson", "position": "K", "nfl_team": "CIN", "std_value": 1},
    {"player": "Kansas City Chiefs D/ST", "position": "D/ST", "nfl_team": "KC", "std_value": 4},
    {"player": "San Francisco 49ers D/ST", "position": "D/ST", "nfl_team": "SF", "std_value": 4},
    {"player": "Dallas Cowboys D/ST", "position": "D/ST", "nfl_team": "DAL", "std_value": 3},
    {"player": "Baltimore Ravens D/ST", "position": "D/ST", "nfl_team": "BAL", "std_value": 3},
]


def load_player_pool():
    """
    Loads the live player pool fetch_players.py pulled from ESPN — every
    fantasy-relevant player ESPN tracks, with a real current average
    auction value, instead of the ~75-name STANDARD_PLAYERS_2026 list
    above. Falls back to that embedded list if the fetch hasn't run or
    came back empty, so the board still builds.
    """
    pool_path = os.path.join(
        os.path.dirname(__file__), "..", "exports", "player_pool_2026.csv"
    )

    if not os.path.exists(pool_path):
        print(
            "  Warning: exports/player_pool_2026.csv not found. Run "
            "fetch_players.py first. Falling back to the embedded "
            f"{len(STANDARD_PLAYERS_2026)}-player list."
        )
        return pd.DataFrame(STANDARD_PLAYERS_2026)

    pool = pd.read_csv(pool_path)
    pool = pool[pool["espn_auction_value"].fillna(0) > 0].copy()

    if pool.empty:
        print(
            "  Warning: player_pool_2026.csv had no valued players. "
            "Falling back to the embedded list."
        )
        return pd.DataFrame(STANDARD_PLAYERS_2026)

    pool["std_value"] = (
        pool["espn_auction_value"].round().clip(lower=1).astype(int)
    )

    return pool[["player", "position", "nfl_team", "std_value"]].reset_index(
        drop=True
    )


def apply_inflation(players_df, inflation_by_position):
    """
    Apply league-specific inflation to standard values.

    The raw multipliers from historical data (e.g. WR 5.97x, RB 3.78x)
    reflect positional scarcity *across all tiers*, not a flat price
    adjustment. Applying them naively sends Bijan to $120+.

    Instead we use the *dollar premium* (avg_dollar_premium from the
    inflation model) as an additive adjustment, then blend with the
    standard value. This captures "this league pays ~$16 more per WR
    than consensus" without producing nonsensical elite-tier prices.

    Historical max bids per position (from 2022-2025 data) serve as
    hard caps so the board stays grounded in what people actually paid.
    """
    # Historical position price ceilings from your actual auction data
    HISTORICAL_CAPS = {
        "QB": 87,   # Jalen Hurts 2023
        "RB": 75,   # Jonathan Taylor 2022
        "WR": 77,   # Justin Jefferson 2022/2023
        "TE": 71,   # Travis Kelce 2022
        "K":  4,
        "D/ST": 5,
    }
    # Additive dollar premiums from your inflation model
    premium_map = (
        inflation_by_position.set_index("position")["avg_dollar_premium"].to_dict()
        if "avg_dollar_premium" in inflation_by_position.columns
        else {}
    )

    players_df = players_df.copy()

    def adjusted_value(row):
        pos = row["position"]
        std = row["std_value"]
        premium = premium_map.get(pos, 0)
        # Blend: 60% additive premium, 40% proportional (captures both
        # flat-dollar and percentage inflation signals)
        val = std + (premium * 0.6) + (std * (premium / max(std, 1)) * 0.4)
        val = max(1, round(val))
        cap = HISTORICAL_CAPS.get(pos, int(LEAGUE_BUDGET * 0.5))
        return min(val, cap)

    players_df["inflation_mult"] = players_df["position"].map(
        inflation_by_position.set_index("position")["avg_multiplier"].to_dict()
        if "avg_multiplier" in inflation_by_position.columns
        else {}
    ).fillna(1.0)
    players_df["foozeball_value"] = players_df.apply(adjusted_value, axis=1)

    # Max bid = absolute ceiling — stop here even if pushed
    players_df["max_bid"] = players_df.apply(
        lambda r: min(
            int(r["foozeball_value"] * 1.12),
            HISTORICAL_CAPS.get(r["position"], int(LEAGUE_BUDGET * 0.5)) + 5
        ), axis=1
    )

    players_df["dollar_premium"] = (
        players_df["foozeball_value"] - players_df["std_value"]
    )

    return players_df


def add_tier_labels(df):
    def tier(row):
        v = row["foozeball_value"]
        pos = row["position"]
        if pos == "QB":
            if v >= 50: return "QB1 Elite"
            if v >= 30: return "QB1 Solid"
            return "QB Streaming"
        if pos == "RB":
            if v >= 55: return "RB Elite"
            if v >= 35: return "RB1"
            if v >= 20: return "RB2"
            if v >= 10: return "RB3/Handcuff"
            return "RB Dart"
        if pos == "WR":
            if v >= 55: return "WR Elite"
            if v >= 35: return "WR1"
            if v >= 20: return "WR2"
            if v >= 10: return "WR3"
            return "WR Dart"
        if pos == "TE":
            if v >= 30: return "TE Elite"
            if v >= 15: return "TE1"
            return "TE Streaming"
        return pos

    df["tier_label"] = df.apply(tier, axis=1)
    return df


def add_position_rank(df):
    df["pos_rank"] = df.groupby("position")["foozeball_value"].rank(
        ascending=False, method="first"
    ).astype(int)
    return df


def build_narrative(df):
    lines = [
        "# Foozeball 2026 — Auction Board Targets",
        "",
        "Foozeball Value = Standard PPR value × your league's historical "
        "inflation multiplier.",
        "Max Bid = the absolute ceiling — stop here even if someone pushes you.",
        "",
    ]

    for pos in ["RB", "WR", "QB", "TE"]:
        pos_df = df[df["position"] == pos].head(12)
        if pos_df.empty:
            continue
        lines.append(f"## {pos}")
        lines.append("")
        lines.append(
            f"| Rank | Player | Std Value | **Foozeball Value** | Max Bid | Tier |"
        )
        lines.append("|---|---|---|---|---|---|")
        for _, r in pos_df.iterrows():
            lines.append(
                f"| {int(r['pos_rank'])} | {r['player']} "
                f"| ${r['std_value']} "
                f"| **${r['foozeball_value']}** "
                f"| ${r['max_bid']} "
                f"| {r['tier_label']} |"
            )
        lines.append("")

    lines += [
        "## Strategy Notes",
        "",
        "- **Elite tier** (RB/WR ≥$55): This league pays +15-20% over "
          "consensus. Budget accordingly or you'll get outbid on every stud.",
        "- **QB market**: Your room historically pays +30-50% over standard. "
          "If you don't need QB early, let Becca/Perry drive it up.",
        "- **TE**: Travis Kelce era may be over but the room still pays elite "
          "TE premiums. Brock Bowers/Sam LaPorta could get pushed to $35-40.",
        "- **$1 darts**: Budget at least $16 for dart picks "
          "(16 roster spots × $1 minimum = $16 reserved). "
          "Your league loves late fliers.",
    ]

    return "\n".join(lines)


def main():
    # Load league inflation multipliers
    try:
        inflation = load_table("inflation_by_position")
    except Exception:
        print("  Warning: inflation_by_position not found in DB. "
              "Run inflation_model.py first. Using 1.0x multipliers.")
        inflation = pd.DataFrame(
            {"position": ["QB", "RB", "WR", "TE", "K", "D/ST"],
             "avg_multiplier": [1.0] * 6}
        )

    players = load_player_pool()
    players = apply_inflation(players, inflation)
    players = add_tier_labels(players)
    players = add_position_rank(players)
    players = players.sort_values(
        ["foozeball_value", "position"], ascending=[False, True]
    )
    players["overall_rank"] = range(1, len(players) + 1)

    save_report(players, "auction_board_2026.csv")

    # JSON for the dashboard
    reports_dir = os.path.join(
        os.path.dirname(__file__), "..", "exports", "reports"
    )
    os.makedirs(reports_dir, exist_ok=True)
    json_path = os.path.join(reports_dir, "auction_board_2026.json")
    players.to_json(json_path, orient="records", indent=2)
    print(f"  -> auction_board_2026.json ({len(players)} players)")

    narrative = build_narrative(players)
    with open(os.path.join(reports_dir, "tier_targets_2026.md"), "w", encoding="utf-8") as f:
        f.write(narrative)
    print(f"  -> tier_targets_2026.md")

    return players


if __name__ == "__main__":
    main()
