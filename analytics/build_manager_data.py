"""
Build manager history dimension.

Creates a persistent manager identity table combining:
  - ESPN team history (from the teams table)
  - Real first names from manager_aliases.py (edit that file to set names)
  - ESPN display names from the managers table (written by export.py)

Input:
    teams, managers (optional)

Output:
    manager_history   - one row per manager with name + career summary
"""

import pandas as pd

from db_utils import load_table, save_table
from manager_aliases import MANAGER_ALIASES


def build_manager_history(teams, espn_names):
    """
    One row per manager_id with:
      - manager_name   : real first name from aliases (falls back to ESPN
                         display name, then latest team name)
      - team_names     : all team names used across seasons
      - seasons        : comma-separated list of active seasons
    """

    teams = teams.copy()
    teams["manager_id"] = teams["owner"]

    history = (
        teams.groupby("manager_id")
        .agg(
            seasons_active=("season", "nunique"),
            first_season=("season", "min"),
            last_season=("season", "max"),
            latest_team=("team_name", "last"),
            team_names=("team_name", lambda x: ", ".join(sorted(set(x)))),
            seasons=("season", lambda x: ", ".join(map(str, sorted(set(x))))),
        )
        .reset_index()
    )

    # Layer 1: ESPN display names from export.py (e.g. "snyder2353240")
    if not espn_names.empty and "manager_name" in espn_names.columns:
        latest_espn = (
            espn_names.sort_values("season")
            .drop_duplicates("manager_id", keep="last")[
                ["manager_id", "manager_name"]
            ]
            .rename(columns={"manager_name": "espn_display_name"})
        )
        history = history.merge(latest_espn, on="manager_id", how="left")
    else:
        history["espn_display_name"] = None

    # Layer 2: Real first names from manager_aliases.py (highest priority)
    history["manager_name"] = history["manager_id"].map(MANAGER_ALIASES)

    # Fallback chain: alias -> ESPN display name -> latest team name
    history["manager_name"] = (
        history["manager_name"]
        .fillna(history["espn_display_name"])
        .fillna(history["latest_team"])
    )

    # Drop the intermediate column
    history = history.drop(columns=["espn_display_name"], errors="ignore")

    return history


def main():

    teams = load_table("teams")

    try:
        espn_names = load_table("managers")
    except Exception:
        espn_names = pd.DataFrame(
            columns=["manager_id", "manager_name", "season"]
        )

    history = build_manager_history(teams, espn_names)

    save_table(history, "manager_history")

    print(f"Created manager_history ({len(history)} rows)")
    print(
        history[["manager_id", "manager_name", "team_names", "seasons"]]
        .to_string(index=False)
    )


if __name__ == "__main__":
    main()
