# Foozeball Fantasy Football

ESPN fantasy football analytics pipeline + live auction draft dashboard.

## Quick start

### 1. Add your ESPN credentials

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Then edit `.env`:
```
SWID={your-swid-here}
ESPN_S2=your-espn-s2-here
```

**How to find these:** Log into fantasy.espn.com in Chrome, open DevTools
(F12) → Application → Cookies → `fantasy.espn.com`. Copy the values for
`SWID` and `espn_s2`.

**Rotate after every use** — these are session credentials. Add `.env` to
`.gitignore` and never commit it.

### 2. Start everything

```bash
docker compose up -d --build
```

This will:
1. Build the Python pipeline container and the React dashboard container
2. Run `export.py` to pull your ESPN league data (takes ~2-5 min)
3. Run `analytics/run_all.py` to generate all reports and the player board
4. Start the dashboard at **http://localhost:3000**

### 3. Open the dashboard

Go to **http://localhost:3000** in your browser.

The player board loads automatically from the pipeline's output. If you
see "Loading board..." it means the pipeline is still running — wait a
minute and refresh.

---

## Updating data

To refresh ESPN data and regenerate all reports (e.g. before draft day):

```bash
docker compose up --build
```

Or to re-run just the analytics without re-fetching ESPN data:

```bash
docker compose run --rm pipeline sh -c "cd analytics && python run_all.py"
```

---

## Editing manager names

Open `analytics/manager_aliases.py` and fill in the real first names for
any `"Unknown"` entries. Then rebuild:

```bash
docker compose up --build
```

---

## Project structure

```
├── docker-compose.yml
├── .env                    # your ESPN credentials (never commit)
├── .env.example            # template
├── export.py               # pulls data from ESPN API
├── storage.py              # writes DB + CSV/Excel files
├── config.py               # league settings, reads from .env
├── api/                    # ESPN API client + data transforms
├── analytics/              # all report scripts
│   ├── run_all.py          # runs every report in order
│   ├── manager_aliases.py  # edit this to set manager names
│   ├── inflation_model.py  # league price multipliers
│   ├── auction_board_2026.py  # 2026 draft values
│   └── ...
├── pipeline/
│   └── Dockerfile
└── dashboard/
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        └── App.jsx         # live auction dashboard
```

---

## Dashboard tabs

| Tab | Use during draft |
|---|---|
| 📊 League Status | Monitor everyone's remaining budget + max bid |
| 🎯 Nomination Weapon | Look up a player before nominating — see danger bidders |
| 💰 Bargain Finder | Enter current bid to get BUY / FAIR / OVERPAY signal |
| 📋 Player Board | Browse remaining available players |
| 📝 Pick Log | Full record of every pick this draft |

Draft state auto-saves to browser localStorage — safe to refresh mid-draft.
Use the **Undo** button if you mis-enter a pick. **Reset Draft** wipes
everything and starts fresh.
