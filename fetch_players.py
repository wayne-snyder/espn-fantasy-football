"""
Pulls the live NFL player pool from ESPN for the upcoming auction —
every fantasy-relevant player ESPN tracks (QB/RB/WR/TE/K/D-ST), not
just the marquee names, with their current average auction value,
ownership %, and ADP.

Run before analytics/auction_board_2026.py, which reads the CSV this
writes and falls back to a small embedded list if it's missing.
"""

import pandas as pd

from api.client import ESPNClient
from api.constants import PLAYER_POSITION_MAP, PRO_TEAM_MAP
from config import CURRENT_SEASON, LEAGUE_ID
from storage import write_csv


def fetch_player_pool(season=CURRENT_SEASON, league_id=LEAGUE_ID):

    client = ESPNClient()

    raw_players = client.get_players(season, league_id)

    rows = []

    for entry in raw_players:

        player = entry.get("player", {})

        position = PLAYER_POSITION_MAP.get(player.get("defaultPositionId"))

        if position is None:
            # IDP-only or other position ESPN's standard board doesn't need
            continue

        ownership = player.get("ownership", {}) or {}

        rows.append(
            {
                "player": player.get("fullName"),
                "position": position,
                "nfl_team": PRO_TEAM_MAP.get(player.get("proTeamId"), "FA"),
                "espn_auction_value": ownership.get("auctionValueAverage"),
                "percent_owned": ownership.get("percentOwned"),
                "avg_draft_position": ownership.get("averageDraftPosition"),
                "injury_status": player.get("injuryStatus"),
            }
        )

    return pd.DataFrame(rows)


def main():

    players_df = fetch_player_pool()

    write_csv(players_df, "player_pool_2026.csv")

    print(
        f"Fetched {len(players_df)} players from ESPN for {CURRENT_SEASON}."
    )

    print(players_df["position"].value_counts().to_string())


if __name__ == "__main__":
    main()
