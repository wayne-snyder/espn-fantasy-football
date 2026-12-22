# ESPN Fantasy Football Analytics

Pulls several seasons of data for an ESPN Fantasy Football league from ESPN's
unofficial API, then stores it as raw JSON, CSV/Excel exports and a SQLite
database. A set of analytics scripts reads that database and produces
historical reports: draft bargains, lineup mistakes, luck, power rankings and
manager auction tendencies.

It's built for auction leagues, and is especially useful for preparing for
next year's auction.

## How it works

```
export.py  ──►  ESPN API  ──►  output/    raw JSON per season / week
                               exports/   CSV files + espn_fantasy_export.xlsx
                               database/  espn_league.db (SQLite)
                                    │
analytics/*.py  ◄───────────────────┘
        └──►  exports/reports/*.csv
```

### 1. Export (`export.py`)

For each season from `START_YEAR` to `END_YEAR`, `export.py`:

1. Fetches league teams, rosters and settings (`mTeam`, `mRoster`, `mSettings`)
2. Fetches the auction draft (`mDraftDetail`)
3. Fetches the box score for every week through the season's final scoring
   period

It saves every raw response to `output/` and builds these tables:

| Table / CSV               | One row per                     | Contents                                         |
|---------------------------|---------------------------------|--------------------------------------------------|
| `auction_picks` / `auction_history.csv` | draft pick      | player, position, NFL team, fantasy team, bid, keeper |
| `league_settings` / `league_settings.csv` | season         | league settings                                  |
| `weekly_lineups` / `weekly_lineups.csv` | player per team per week | lineup slot, starter or bench, points scored |
| `weekly_matchups` / `weekly_matchups.csv` | team per week   | points for, points against, opponent, W/L/T     |
| `teams` / `teams.csv`     | team per season                 | team name, abbreviation, owner                   |

The CSVs go to `exports/`, all tables also go into one Excel workbook
(`exports/espn_fantasy_export.xlsx`), and they're written to
`database/espn_league.db`. Each run replaces the tables from scratch.

### 2. Analytics (`analytics/`)

Each script reads the SQLite database and writes a CSV to `exports/reports/`:

| Script                     | Question it answers                                                        | Output |
|----------------------------|----------------------------------------------------------------------------|--------|
| `draft_value.py`           | Who were the best bargains and biggest busts, in points per dollar?        | `draft_value.csv` |
| `lineup_efficiency.py`     | What share of each roster's possible points did the manager actually start? | `lineup_efficiency_season.csv`, `lineup_efficiency_weekly.csv` |
| `optimal_lineup.py`        | Which bench players outscored a starter at an eligible slot?               | `optimal_lineup_misses.csv` |
| `luck_index.py`            | Whose record is better or worse than their scoring deserved (all-play method)? | `luck_index.csv` |
| `power_rankings.py`        | Weekly composite of record (40%), scoring average (30%) and last-3-week form (30%) | `power_rankings.csv`, `power_rankings_latest.csv` |
| `position_spending.py`     | How does the league split its auction budget across positions?             | `position_spending_by_season.csv`, `position_spending_overall.csv` |
| `position_personality.py`  | Which managers overspend on RB, chase TE or ignore QB?                      | `position_personality.csv` |
| `auction_personality.py`   | Each manager's career auction style: aggression, patience, stars-and-scrubs, archetype | `manager_personality_career.csv` |
| `manager_profiles.py`      | Readable scouting profiles for each manager                                 | `manager_profiles.csv` |

Shared helpers:
- `db_utils.py` loads tables and saves reports.
- `lineup_utils.py` computes the best lineup a team could have started. It fills
  fixed-position slots first, then FLEX, so it approximates the optimum rather
  than guaranteeing it.

### Project layout

```
config.py          League ID, season range, ESPN cookies, paths
export.py          Main export pipeline
storage.py         Writes JSON, CSV, Excel and SQLite output
api/
  client.py        ESPNClient: authenticated requests to ESPN's API
  draft.py         Fetches and extracts draft data
  matchups.py      Fetches weekly box scores and extracts lineups and matchup results
  transform.py     Builds player and team lookups; flattens drafts and settings
  constants.py     ESPN position and lineup-slot ID mappings
analytics/         Report scripts (see above)
exports/           Generated CSV, Excel and report files
database/          Generated SQLite database
ROADMAP.md         Project phases and current status
```

## Setup

Requires Python 3.9 or later.

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS/Linux
pip install -r requirements.txt
```

### Configure

Edit `config.py`:

| Setting            | Description                                              |
|--------------------|----------------------------------------------------------|
| `LEAGUE_ID`        | Your ESPN league ID (from the league URL: `leagueId=...`) |
| `START_YEAR`       | First season to export                                   |
| `END_YEAR`         | Last season to export                                    |
| `SWID`             | ESPN `SWID` cookie (including the curly braces)          |
| `ESPN_S2`          | ESPN `espn_s2` cookie                                    |
| `OUTPUT_DIRECTORY` | Folder for raw JSON dumps (default `output`)             |
| `DATABASE_NAME`    | SQLite file name (default `espn_league.db`)              |
| `REQUEST_TIMEOUT`  | HTTP timeout in seconds                                  |

You need the cookies to read a private league. To find them, log in at
fantasy.espn.com, open your browser's developer tools, go to Application
(Chrome) or Storage (Firefox), then Cookies, then `https://fantasy.espn.com`.

> ⚠️ **Never commit real cookie values.** They give access to your ESPN
> account. Keep them in an untracked `.env` file (already in `.gitignore`) or
> in environment variables, not in `config.py`.

## Usage

```bash
# 1. Pull data from ESPN (makes one request per season, plus one per week)
python export.py

# 2. Run a single report
cd analytics
python draft_value.py

# ...or run the report suite
python run_all.py
```

## Known issues

- `analytics/run_all.py` imports `manager_spending`, which doesn't exist on
  this branch, so it fails until that import is fixed or removed. You can
  still run each report on its own.
- The files in `analytics/core/` are empty placeholders for the refactor in
  progress (see `ROADMAP.md`).
- ESPN's position and lineup-slot IDs in `api/constants.py` come from
  community reverse-engineering. If a report shows numbers where labels
  should be, check those IDs against the raw JSON in `output/`.

## Roadmap

See [ROADMAP.md](ROADMAP.md). Export, database, feature engineering and
historical reports are done. A refactor is in progress, and manager and
auction intelligence, machine learning and a live draft assistant are planned.

## Disclaimer

This project uses ESPN's unofficial, undocumented API, which can change at
any time. It is not affiliated with or endorsed by ESPN.
