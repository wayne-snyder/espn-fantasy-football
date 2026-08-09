import { useState, useEffect, useCallback } from "react";

// ─── League Constants ──────────────────────────────────────────────────────
const BUDGET = 200;
const ROSTER_SIZE = 16;
const STARTERS = 10;

// Real inflation multipliers computed from your 2022-2025 auction data
const INFLATION = { QB: 1.07, RB: 2.04, WR: 2.88, TE: 0.96, K: 1.0, "D/ST": 1.0 };

// Historical manager profiles from real auction data
const MANAGER_HISTORY = [
  { name: "Allen to this!", cv: 1.80, maxBid: 70, rbPct: 12.5, wrPct: 25.0, qbPct: 12.5, elitePicks: 2, dartPicks: 8 },
  { name: "Blunder Bust 2000", cv: 1.23, maxBid: 38, rbPct: 25.0, wrPct: 25.0, qbPct: 6.2, elitePicks: 1, dartPicks: 6 },
  { name: "Cartel Del Taco", cv: 1.25, maxBid: 49, rbPct: 31.2, wrPct: 31.2, qbPct: 12.5, elitePicks: 1, dartPicks: 5 },
  { name: "Flipadelphia Cheesestoinks", cv: 1.30, maxBid: 54, rbPct: 31.2, wrPct: 31.2, qbPct: 12.5, elitePicks: 2, dartPicks: 5 },
  { name: "One-cut Heroes", cv: 1.36, maxBid: 55, rbPct: 23.4, wrPct: 26.6, qbPct: 7.8, elitePicks: 2, dartPicks: 5 },
  { name: "Run CMC", cv: 1.57, maxBid: 64, rbPct: 25.0, wrPct: 25.0, qbPct: 12.5, elitePicks: 3, dartPicks: 7 },
  { name: "Seattle Ricks", cv: 1.53, maxBid: 69, rbPct: 20.3, wrPct: 20.3, qbPct: 10.9, elitePicks: 3, dartPicks: 6 },
  { name: "Shooting Ropes💦", cv: 1.90, maxBid: 67, rbPct: 25.0, wrPct: 12.5, qbPct: 0.0, elitePicks: 3, dartPicks: 8 },
  { name: "Show Me Dem TDs", cv: 1.68, maxBid: 87, rbPct: 18.8, wrPct: 25.0, qbPct: 9.4, elitePicks: 3, dartPicks: 6 },
  { name: "Team Clucker Fuckers", cv: 1.30, maxBid: 54, rbPct: 23.4, wrPct: 26.6, qbPct: 6.2, elitePicks: 2, dartPicks: 6 },
  { name: "Two Gibbs, One Kupp", cv: 1.66, maxBid: 66, rbPct: 18.8, wrPct: 31.2, qbPct: 6.2, elitePicks: 3, dartPicks: 6 },
  { name: "Whos Yurdatty", cv: 1.33, maxBid: 69, rbPct: 18.8, wrPct: 17.2, qbPct: 6.2, elitePicks: 2, dartPicks: 5 },
];

// 2026 auction board with Foozeball-adjusted values
const PLAYERS_2026_FALLBACK = [
  // QB
  { player: "Josh Allen", pos: "QB", nfl: "BUF", std: 38, val: 41 },
  { player: "Lamar Jackson", pos: "QB", nfl: "BAL", std: 35, val: 37 },
  { player: "Jalen Hurts", pos: "QB", nfl: "PHI", std: 30, val: 32 },
  { player: "Patrick Mahomes", pos: "QB", nfl: "KC", std: 28, val: 30 },
  { player: "Joe Burrow", pos: "QB", nfl: "CIN", std: 22, val: 24 },
  { player: "Jayden Daniels", pos: "QB", nfl: "WAS", std: 20, val: 21 },
  { player: "Caleb Williams", pos: "QB", nfl: "CHI", std: 16, val: 17 },
  { player: "Drake Maye", pos: "QB", nfl: "NE", std: 14, val: 15 },
  // RB
  { player: "Bijan Robinson", pos: "RB", nfl: "ATL", std: 58, val: 68 },
  { player: "Jahmyr Gibbs", pos: "RB", nfl: "DET", std: 54, val: 63 },
  { player: "Christian McCaffrey", pos: "RB", nfl: "SF", std: 50, val: 58 },
  { player: "Breece Hall", pos: "RB", nfl: "NYJ", std: 42, val: 49 },
  { player: "De'Von Achane", pos: "RB", nfl: "MIA", std: 40, val: 47 },
  { player: "Saquon Barkley", pos: "RB", nfl: "PHI", std: 38, val: 45 },
  { player: "Josh Jacobs", pos: "RB", nfl: "GB", std: 30, val: 35 },
  { player: "Jonathan Taylor", pos: "RB", nfl: "IND", std: 28, val: 33 },
  { player: "Kyren Williams", pos: "RB", nfl: "LAR", std: 22, val: 26 },
  { player: "Rachaad White", pos: "RB", nfl: "TB", std: 22, val: 26 },
  { player: "Tony Pollard", pos: "RB", nfl: "TEN", std: 18, val: 21 },
  { player: "Derrick Henry", pos: "RB", nfl: "BAL", std: 14, val: 17 },
  { player: "Isiah Pacheco", pos: "RB", nfl: "KC", std: 14, val: 17 },
  { player: "Joe Mixon", pos: "RB", nfl: "HOU", std: 16, val: 19 },
  { player: "James Conner", pos: "RB", nfl: "ARI", std: 14, val: 17 },
  { player: "Najee Harris", pos: "RB", nfl: "PIT", std: 8, val: 10 },
  { player: "Tyjae Spears", pos: "RB", nfl: "TEN", std: 6, val: 7 },
  { player: "Zach Charbonnet", pos: "RB", nfl: "SEA", std: 5, val: 6 },
  // WR
  { player: "Ja'Marr Chase", pos: "WR", nfl: "CIN", std: 60, val: 72 },
  { player: "CeeDee Lamb", pos: "WR", nfl: "DAL", std: 56, val: 67 },
  { player: "Justin Jefferson", pos: "WR", nfl: "MIN", std: 54, val: 65 },
  { player: "Puka Nacua", pos: "WR", nfl: "LAR", std: 42, val: 50 },
  { player: "A.J. Brown", pos: "WR", nfl: "PHI", std: 40, val: 48 },
  { player: "Amon-Ra St. Brown", pos: "WR", nfl: "DET", std: 38, val: 46 },
  { player: "Tyreek Hill", pos: "WR", nfl: "MIA", std: 36, val: 43 },
  { player: "Stefon Diggs", pos: "WR", nfl: "HOU", std: 30, val: 36 },
  { player: "Davante Adams", pos: "WR", nfl: "NYJ", std: 28, val: 34 },
  { player: "DeVonta Smith", pos: "WR", nfl: "PHI", std: 24, val: 29 },
  { player: "Nico Collins", pos: "WR", nfl: "HOU", std: 24, val: 29 },
  { player: "Rashee Rice", pos: "WR", nfl: "KC", std: 22, val: 26 },
  { player: "Drake London", pos: "WR", nfl: "ATL", std: 18, val: 22 },
  { player: "Michael Pittman Jr.", pos: "WR", nfl: "IND", std: 18, val: 22 },
  { player: "Chris Olave", pos: "WR", nfl: "NO", std: 16, val: 19 },
  { player: "Keenan Allen", pos: "WR", nfl: "CHI", std: 16, val: 19 },
  { player: "Jaylen Waddle", pos: "WR", nfl: "MIA", std: 16, val: 19 },
  { player: "Zay Flowers", pos: "WR", nfl: "BAL", std: 14, val: 17 },
  { player: "Tee Higgins", pos: "WR", nfl: "CIN", std: 12, val: 14 },
  { player: "Terry McLaurin", pos: "WR", nfl: "WAS", std: 12, val: 14 },
  { player: "Tank Dell", pos: "WR", nfl: "HOU", std: 10, val: 12 },
  { player: "Courtland Sutton", pos: "WR", nfl: "DEN", std: 12, val: 14 },
  // TE
  { player: "Sam LaPorta", pos: "TE", nfl: "DET", std: 28, val: 27 },
  { player: "Trey McBride", pos: "TE", nfl: "ARI", std: 26, val: 25 },
  { player: "Brock Bowers", pos: "TE", nfl: "LV", std: 24, val: 23 },
  { player: "Mark Andrews", pos: "TE", nfl: "BAL", std: 22, val: 21 },
  { player: "George Kittle", pos: "TE", nfl: "SF", std: 20, val: 19 },
  { player: "Travis Kelce", pos: "TE", nfl: "KC", std: 18, val: 17 },
  { player: "T.J. Hockenson", pos: "TE", nfl: "MIN", std: 12, val: 12 },
  { player: "David Njoku", pos: "TE", nfl: "CLE", std: 10, val: 10 },
  { player: "Dalton Kincaid", pos: "TE", nfl: "BUF", std: 8, val: 8 },
  // K / DST
  { player: "Justin Tucker", pos: "K", nfl: "BAL", std: 2, val: 2 },
  { player: "Harrison Butker", pos: "K", nfl: "KC", std: 2, val: 2 },
  { player: "Chiefs D/ST", pos: "D/ST", nfl: "KC", std: 4, val: 4 },
  { player: "49ers D/ST", pos: "D/ST", nfl: "SF", std: 4, val: 4 },
  { player: "Ravens D/ST", pos: "D/ST", nfl: "BAL", std: 3, val: 3 },
];

// ─── Helpers ───────────────────────────────────────────────────────────────
const archetype = (m) => {
  if (m.cv > 1.6) return "🐳 Whale";
  if (m.qbPct > 15) return "🎯 QB Chaser";
  if (m.rbPct > 35) return "🏃 RB Heavy";
  if (m.wrPct > 35) return "📡 WR Heavy";
  if (m.cv < 0.8) return "⚖️ Balanced";
  return "🦊 Opportunist";
};

const aggression = (state) => {
  const spent = BUDGET - state.budget;
  const pctSpent = spent / BUDGET;
  const pctRoster = state.players / ROSTER_SIZE;
  if (pctSpent > 0.7 && pctRoster < 0.5) return { label: "WHALE MODE", color: "#ef4444" };
  if (pctSpent > 0.5) return { label: "HIGH", color: "#f97316" };
  if (pctSpent < 0.2 && pctRoster < 0.3) return { label: "LURKING", color: "#a78bfa" };
  return { label: "NORMAL", color: "#22c55e" };
};

const maxBid = (state) => {
  const spots = ROSTER_SIZE - state.players;
  if (spots <= 0) return 0;
  return Math.max(1, state.budget - (spots - 1));
};

const posBg = { QB: "#4f46e5", RB: "#059669", WR: "#d97706", TE: "#7c3aed", K: "#64748b", "D/ST": "#0891b2" };
const posLight = { QB: "#e0e7ff", RB: "#d1fae5", WR: "#fef3c7", TE: "#ede9fe", K: "#f1f5f9", "D/ST": "#e0f2fe" };

// ─── localStorage helpers ──────────────────────────────────────────────────
const STORAGE_KEY = "foozeball_draft_2026";

const loadDraftState = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    return JSON.parse(saved);
  } catch {
    return null;
  }
};

const saveDraftState = (managers, picks) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ managers, picks }));
  } catch {
    // storage full or unavailable — fail silently
  }
};

const clearDraftState = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch { /* empty */ }
};

const freshManagers = () =>
  MANAGER_HISTORY.map((m) => ({ ...m, budget: BUDGET, players: 0, picks: [] }));

// ─── NomTab: fast pick entry with autocomplete + team click ───────────────
function NomTab({ managers, picks, players2026, nomPlayer, setNomPlayer, nomPos, setNomPos,
                  nomBid, setNomBid, nomWinner, setNomWinner, recordPick,
                  nomAnalysis, maxBid, S }) {

  const [showSuggestions, setShowSuggestions] = useState(false);
  const bidRef = useState(null);

  // Filter undrafted players matching the typed text
  const suggestions = nomPlayer.length >= 1
    ? players2026.filter(
        (p) =>
          p.player.toLowerCase().includes(nomPlayer.toLowerCase()) &&
          !picks.find((pk) => pk.player === p.player)
      ).slice(0, 8)
    : [];

  const selectPlayer = (p) => {
    setNomPlayer(p.player);
    setNomPos(p.pos);
    setShowSuggestions(false);
    // Focus the price field immediately after selecting a player
    setTimeout(() => document.getElementById("nom-bid-input")?.focus(), 50);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && suggestions.length === 1) {
      selectPlayer(suggestions[0]);
    }
  };

  const handleBidKeyDown = (e) => {
    if (e.key === "Enter" && nomWinner) recordPick();
  };

  const a = nomAnalysis();
  const canRecord = nomPlayer && nomWinner && nomBid && parseInt(nomBid) > 0;

  return (
    <>
      {/* ── Fast entry row ── */}
      <div style={S.card}>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>

          {/* Player autocomplete */}
          <div style={{ flex: 2, minWidth: 200, position: "relative" }}>
            <label style={S.label}>Player <span style={{ color: "#475569", fontWeight: 400 }}>(type to search)</span></label>
            <input
              style={{
                ...S.input,
                borderColor: nomPlayer && suggestions.length === 0 && showSuggestions ? "#f97316" : "#334155",
              }}
              placeholder="e.g. Bijan, Chase, Allen..."
              value={nomPlayer}
              autoFocus
              autoComplete="off"
              onChange={(e) => { setNomPlayer(e.target.value); setShowSuggestions(true); }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              onKeyDown={handleKeyDown}
            />
            {/* Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div style={{
                position: "absolute", top: "100%", left: 0, right: 0, zIndex: 200,
                background: "#1e293b", border: "1px solid #334155", borderRadius: 6,
                marginTop: 2, overflow: "hidden", boxShadow: "0 8px 24px #00000088",
              }}>
                {suggestions.map((p) => (
                  <div
                    key={p.player}
                    onMouseDown={() => selectPlayer(p)}
                    style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      padding: "8px 12px", cursor: "pointer", borderBottom: "1px solid #1e293b",
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "#0f172a"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                  >
                    <span>
                      <span style={{
                        background: posBg[p.pos] || "#334155", color: "#fff",
                        fontSize: 10, fontWeight: 700, padding: "1px 6px",
                        borderRadius: 4, marginRight: 8,
                      }}>{p.pos}</span>
                      <span style={{ fontSize: 13, color: "#e2e8f0" }}>{p.player}</span>
                      <span style={{ fontSize: 11, color: "#64748b", marginLeft: 6 }}>{p.nfl}</span>
                    </span>
                    <span style={{ color: "#38bdf8", fontWeight: 700, fontSize: 13 }}>${p.val}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Price */}
          <div style={{ width: 90 }}>
            <label style={S.label}>Final price</label>
            <input
              id="nom-bid-input"
              style={{ ...S.input, minWidth: 0 }}
              type="number"
              placeholder="$"
              value={nomBid}
              onChange={(e) => setNomBid(e.target.value)}
              onKeyDown={handleBidKeyDown}
            />
          </div>

          {/* Record button */}
          <button
            style={{
              ...S.btn(canRecord ? "#16a34a" : "#1e293b"),
              opacity: canRecord ? 1 : 0.5,
              cursor: canRecord ? "pointer" : "default",
              whiteSpace: "nowrap",
              alignSelf: "flex-end",
            }}
            onClick={recordPick}
            disabled={!canRecord}
          >
            ✓ Record Pick
          </button>
        </div>
      </div>

      {/* ── Team click-to-select ── */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 10, color: "#64748b", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>
          Won by — click to select
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 6 }}>
          {managers.map((m) => {
            const selected = nomWinner === m.name;
            const mb = maxBid(m);
            const tooExpensive = nomBid && parseInt(nomBid) > mb;
            return (
              <div
                key={m.name}
                onClick={() => setNomWinner(selected ? "" : m.name)}
                style={{
                  background: selected ? "#1e3a5f" : tooExpensive ? "#1c1010" : "#1a1f2e",
                  border: `2px solid ${selected ? "#38bdf8" : tooExpensive ? "#7f1d1d" : "#1e293b"}`,
                  borderRadius: 8,
                  padding: "8px 12px",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  transition: "all 0.1s",
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: selected ? "#38bdf8" : tooExpensive ? "#6b2121" : "#cbd5e1" }}>
                    {m.name}
                  </div>
                  <div style={{ fontSize: 10, color: "#64748b", marginTop: 1 }}>
                    {m.players}/{ROSTER_SIZE} players
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: m.budget < 30 ? "#ef4444" : selected ? "#38bdf8" : "#94a3b8" }}>
                    ${m.budget}
                  </div>
                  <div style={{ fontSize: 10, color: tooExpensive ? "#ef4444" : "#475569" }}>
                    max ${mb}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Analysis panel (only shows once player is selected) ── */}
      {nomPlayer && a && (
        <div style={{ ...S.card, borderColor: "#1e3a5f" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, color: "#e2e8f0" }}>{nomPlayer}</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>{nomPos}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#38bdf8" }}>${a.val}</div>
              <div style={{ fontSize: 10, color: "#64748b" }}>FOOZEBALL VALUE</div>
            </div>
          </div>

          <div style={{ marginBottom: 10 }}>
            <div style={S.label}>🔥 Danger bidders ({a.danger.length})</div>
            {a.danger.length === 0 ? (
              <div style={{ color: "#22c55e", fontWeight: 600, fontSize: 12 }}>✅ Safe — few teams can threaten at this price</div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {a.danger.map((m) => (
                  <div key={m.name} style={{ background: "#7f1d1d22", border: "1px solid #ef4444", borderRadius: 6, padding: "3px 9px", fontSize: 11 }}>
                    <span style={{ fontWeight: 700, color: "#fca5a5" }}>{m.name}</span>
                    <span style={{ color: "#64748b", marginLeft: 5 }}>${m.budget} · max ${maxBid(managers.find((x) => x.name === m.name) || m)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ background: "#0f1117", borderRadius: 6, padding: 10, fontSize: 12, color: "#94a3b8" }}>
            {a.danger.length >= 3
              ? `⚠️ ${a.danger.length} teams will fight here. Expect $${Math.round(a.val * 1.05)}–$${Math.round(a.val * 1.15)}.`
              : a.danger.length >= 1
              ? `💡 Light competition. Could go for $${Math.round(a.val * 0.9)}–$${a.val} — watch ${a.danger[0]?.name}.`
              : `🟢 Nominate freely. Most teams are price-constrained on this player.`}
          </div>
        </div>
      )}

      {/* ── Quick player tiles for this position ── */}
      {nomPos && (
        <div style={S.card}>
          <div style={S.label}>Available {nomPos}s — click to load</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))", gap: 6 }}>
            {players2026
              .filter((p) => p.pos === nomPos && !picks.find((pk) => pk.player === p.player))
              .slice(0, 12)
              .map((p) => (
                <div
                  key={p.player}
                  onClick={() => selectPlayer(p)}
                  style={{
                    background: nomPlayer === p.player ? "#1e3a5f" : "#0f1117",
                    border: `1px solid ${nomPlayer === p.player ? "#38bdf8" : "#1e293b"}`,
                    borderRadius: 6, padding: "7px 10px", cursor: "pointer",
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                  }}
                >
                  <span style={{ fontSize: 12, color: "#cbd5e1" }}>{p.player}</span>
                  <span style={{ color: "#38bdf8", fontWeight: 700, fontSize: 12 }}>${p.val}</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </>
  );
}

// ─── Main dashboard component ───────────────────────────────────────────────
export default function FoozeballDashboard() {
  const [tab, setTab] = useState("league");
  const [saveStatus, setSaveStatus] = useState(null); // "saved" | "cleared" | null

  // Player board loaded at runtime from the pipeline's JSON output.
  // Re-running the pipeline updates values without a dashboard rebuild.
  const [players2026, setPlayers2026] = useState(PLAYERS_2026_FALLBACK);
  const [playersReady, setPlayersReady] = useState(false);

  useEffect(() => {
    fetch("/reports/auction_board_2026.json")
      .then((r) => r.ok ? r.json() : Promise.reject(r.status))
      .then((data) => {
        const normalised = data.map((p) => ({
          player: p.player,
          pos: p.position ?? p.pos,
          nfl: p.nfl_team ?? p.nfl,
          std: p.std_value ?? p.std ?? 1,
          val: p.foozeball_value ?? p.val ?? 1,
        })).filter(p => p.player && p.pos);
        if (normalised.length > 0) setPlayers2026(normalised);
        setPlayersReady(true);
      })
      .catch(() => setPlayersReady(true)); // use fallback silently
  }, []);

  // Initialise from localStorage if a saved draft exists
  const saved = loadDraftState();
  const [managers, setManagers] = useState(saved?.managers ?? freshManagers());
  const [picks, setPicks] = useState(saved?.picks ?? []);

  const [playerFilter, setPlayerFilter] = useState("");
  const [posFilter, setPosFilter] = useState("ALL");

  // Live nomination tracker
  const [nomPlayer, setNomPlayer] = useState("");
  const [nomPos, setNomPos] = useState("RB");
  const [nomBid, setNomBid] = useState("");
  const [nomWinner, setNomWinner] = useState("");

  // Persist to localStorage whenever managers or picks change
  useEffect(() => {
    saveDraftState(managers, picks);
  }, [managers, picks]);

  // Flash "saved" indicator briefly after each change
  useEffect(() => {
    if (picks.length === 0) return;
    setSaveStatus("saved");
    const t = setTimeout(() => setSaveStatus(null), 1800);
    return () => clearTimeout(t);
  }, [picks.length, managers]);

  // Bargain finder
  const [bargainPlayer, setBargainPlayer] = useState("");
  const [bargainPos, setBargainPos] = useState("RB");
  const [bargainBid, setBargainBid] = useState("");

  const recordPick = useCallback(() => {
    if (!nomPlayer || !nomWinner || !nomBid) return;
    const price = parseInt(nomBid);
    if (isNaN(price) || price < 1) return;

    setManagers((prev) =>
      prev.map((m) =>
        m.name === nomWinner
          ? {
              ...m,
              budget: m.budget - price,
              players: m.players + 1,
              picks: [...m.picks, { player: nomPlayer, pos: nomPos, price }],
            }
          : m
      )
    );
    setPicks((prev) => [
      { player: nomPlayer, pos: nomPos, team: nomWinner, price },
      ...prev,
    ]);
    setNomPlayer("");
    setNomBid("");
    setNomWinner("");
  }, [nomPlayer, nomPos, nomBid, nomWinner]);

  const undoLast = () => {
    if (picks.length === 0) return;
    const last = picks[0];
    const newPicks = picks.slice(1);
    const newManagers = managers.map((m) =>
      m.name === last.team
        ? {
            ...m,
            budget: m.budget + last.price,
            players: m.players - 1,
            picks: m.picks.slice(0, -1),
          }
        : m
    );
    setPicks(newPicks);
    setManagers(newManagers);
  };

  const resetDraft = () => {
    if (!window.confirm("Reset the entire draft? This cannot be undone.")) return;
    const fresh = freshManagers();
    setManagers(fresh);
    setPicks([]);
    clearDraftState();
    setSaveStatus("cleared");
    setTimeout(() => setSaveStatus(null), 2000);
  };

  // Bargain analysis
  const bargainAnalysis = useCallback(() => {
    if (!bargainPlayer || !bargainBid) return null;
    const bid = parseInt(bargainBid);
    if (isNaN(bid)) return null;

    const match = players2026.find(
      (p) =>
        p.player.toLowerCase().includes(bargainPlayer.toLowerCase()) &&
        (bargainPos === "ALL" || p.pos === bargainPos)
    );
    const val = match ? match.val : Math.round(bid * INFLATION[bargainPos]);
    const diff = val - bid;
    const pctBelow = ((diff / val) * 100).toFixed(0);

    const canAfford = managers.filter((m) => m.budget >= bid + 1 && m.players < ROSTER_SIZE - 1);
    const cannotAfford = managers.filter((m) => m.budget < bid + 1 || m.players >= ROSTER_SIZE - 1);

    if (diff >= 8)
      return { signal: "BUY", color: "#16a34a", icon: "🟢", diff, pctBelow, val, canAfford, cannotAfford };
    if (diff >= 3)
      return { signal: "LEAN BUY", color: "#65a30d", icon: "🟡", diff, pctBelow, val, canAfford, cannotAfford };
    if (diff >= -3)
      return { signal: "FAIR", color: "#ca8a04", icon: "⚪", diff, pctBelow, val, canAfford, cannotAfford };
    return { signal: "OVERPAY", color: "#dc2626", icon: "🔴", diff, pctBelow, val, canAfford, cannotAfford };
  }, [bargainPlayer, bargainBid, bargainPos, managers]);

  // Nomination danger analysis
  const nomAnalysis = useCallback(() => {
    if (!nomPlayer) return null;
    const match = players2026.find((p) =>
      p.player.toLowerCase().includes(nomPlayer.toLowerCase())
    );
    const val = match ? match.val : 30;

    const danger = managers
      .filter((m) => {
        const canBid = m.budget >= val * 0.8 && m.players < ROSTER_SIZE - 1;
        const posMatch =
          nomPos === "RB" ? m.rbPct > 20 :
          nomPos === "WR" ? m.wrPct > 20 :
          nomPos === "QB" ? m.qbPct > 8 : true;
        return canBid && posMatch;
      })
      .sort((a, b) => b.cv - a.cv);

    return { val, danger, match };
  }, [nomPlayer, nomPos, managers]);

  // Endgame mode: < $50 remaining
  const endgame = managers.filter((m) => m.budget < 50 && m.players < ROSTER_SIZE);
  const isEndgame = endgame.length >= 6;

  const filteredPlayers = players2026.filter((p) => {
    const matchPos = posFilter === "ALL" || p.pos === posFilter;
    const matchName = !playerFilter || p.player.toLowerCase().includes(playerFilter.toLowerCase());
    const notDrafted = !picks.find((pk) => pk.player === p.player);
    return matchPos && matchName && notDrafted;
  });

  const totalSpent = picks.reduce((s, p) => s + p.price, 0);
  const totalPool = BUDGET * managers.length;

  // ─── Styles ────────────────────────────────────────────────────────────
  const S = {
    app: {
      fontFamily: "'Inter', 'Segoe UI', sans-serif",
      background: "#0f1117",
      minHeight: "100vh",
      color: "#e2e8f0",
      fontSize: 13,
    },
    header: {
      background: "linear-gradient(135deg, #1a1f2e 0%, #0f1117 100%)",
      borderBottom: "1px solid #1e3a5f",
      padding: "12px 20px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      position: "sticky",
      top: 0,
      zIndex: 100,
    },
    logo: { fontSize: 18, fontWeight: 800, color: "#38bdf8", letterSpacing: "-0.5px" },
    badge: {
      background: isEndgame ? "#7f1d1d" : "#1e3a5f",
      color: isEndgame ? "#fca5a5" : "#93c5fd",
      padding: "3px 10px",
      borderRadius: 99,
      fontSize: 11,
      fontWeight: 600,
    },
    tabs: {
      display: "flex",
      borderBottom: "1px solid #1e293b",
      padding: "0 20px",
      background: "#0f1117",
    },
    tab: (active) => ({
      padding: "10px 18px",
      cursor: "pointer",
      fontSize: 12,
      fontWeight: 600,
      color: active ? "#38bdf8" : "#64748b",
      borderBottom: active ? "2px solid #38bdf8" : "2px solid transparent",
      transition: "all 0.15s",
      userSelect: "none",
    }),
    body: { padding: "16px 20px", maxWidth: 1200, margin: "0 auto" },
    card: {
      background: "#1a1f2e",
      border: "1px solid #1e293b",
      borderRadius: 10,
      padding: 14,
      marginBottom: 12,
    },
    row: { display: "flex", gap: 12, flexWrap: "wrap" },
    input: {
      background: "#0f1117",
      border: "1px solid #334155",
      borderRadius: 6,
      color: "#e2e8f0",
      padding: "7px 10px",
      fontSize: 13,
      outline: "none",
      flex: 1,
      minWidth: 140,
    },
    select: {
      background: "#0f1117",
      border: "1px solid #334155",
      borderRadius: 6,
      color: "#e2e8f0",
      padding: "7px 10px",
      fontSize: 13,
      outline: "none",
    },
    btn: (color = "#2563eb") => ({
      background: color,
      color: "#fff",
      border: "none",
      borderRadius: 6,
      padding: "7px 16px",
      fontSize: 13,
      fontWeight: 600,
      cursor: "pointer",
    }),
    label: { fontSize: 10, color: "#64748b", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 4, display: "block" },
    h2: { fontSize: 14, fontWeight: 700, color: "#cbd5e1", marginBottom: 12, marginTop: 0 },
    posBadge: (pos) => ({
      display: "inline-block",
      background: posBg[pos] || "#334155",
      color: "#fff",
      fontSize: 10,
      fontWeight: 700,
      padding: "1px 6px",
      borderRadius: 4,
      marginRight: 6,
    }),
    budgetBar: (pct) => ({
      height: 4,
      borderRadius: 2,
      background: pct > 70 ? "#ef4444" : pct > 40 ? "#f97316" : "#22c55e",
      width: `${Math.max(2, 100 - pct)}%`,
      transition: "width 0.3s",
    }),
  };

  return (
    <div style={S.app}>
      {/* Header */}
      <div style={S.header}>
        <div style={S.logo}>⚡ FOOZEBALL LIVE</div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {!playersReady && (
            <span style={{ fontSize: 11, color: "#f97316", fontWeight: 600 }}>
              ⏳ Loading board...
            </span>
          )}
          {playersReady && players2026.length > 0 && (
            <span style={{ fontSize: 11, color: "#22c55e", fontWeight: 600 }}>
              ✓ {players2026.length} players loaded
            </span>
          )}
            <span style={{ fontSize: 11, color: "#22c55e", fontWeight: 600 }}>
              ✓ Saved
            </span>
          )}
          {saveStatus === "cleared" && (
            <span style={{ fontSize: 11, color: "#f97316", fontWeight: 600 }}>
              Draft reset
            </span>
          )}
          <span style={S.badge}>{isEndgame ? "🚨 ENDGAME MODE" : `$${totalSpent} spent`}</span>
          <span style={{ ...S.badge, background: "#0f2d1a", color: "#86efac" }}>
            {picks.length} picks
          </span>
          <button onClick={undoLast} style={{ ...S.btn("#334155"), fontSize: 11 }}>↩ Undo</button>
          <button onClick={resetDraft} style={{ ...S.btn("#7f1d1d"), fontSize: 11 }}>🗑 Reset Draft</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={S.tabs}>
        {[["league", "📊 League Status"], ["nom", "🎯 Nomination Weapon"], ["bargain", "💰 Bargain Finder"], ["board", "📋 Player Board"], ["log", "📝 Pick Log"]].map(([id, label]) => (
          <div key={id} style={S.tab(tab === id)} onClick={() => setTab(id)}>{label}</div>
        ))}
      </div>

      <div style={S.body}>

        {/* ── LEAGUE STATUS ── */}
        {tab === "league" && (
          <>
            {isEndgame && (
              <div style={{ background: "#7f1d1d", border: "1px solid #991b1b", borderRadius: 8, padding: "10px 14px", marginBottom: 14, color: "#fca5a5", fontWeight: 600, fontSize: 13 }}>
                🚨 ENDGAME — {endgame.length} teams under $50. Target expensive nominations to drain big stacks.
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 10 }}>
              {managers.sort((a, b) => b.budget - a.budget).map((m) => {
                const agg = aggression(m);
                const mb = maxBid(m);
                const spent = BUDGET - m.budget;
                const spentPct = (spent / BUDGET * 100).toFixed(0);
                const spotsLeft = ROSTER_SIZE - m.players;
                return (
                  <div key={m.name} style={S.card}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: "#e2e8f0" }}>{m.name}</div>
                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{archetype(m)}</div>
                      </div>
                      <span style={{ background: agg.color + "22", color: agg.color, fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 99 }}>
                        {agg.label}
                      </span>
                    </div>

                    {/* Budget bar */}
                    <div style={{ background: "#0f1117", borderRadius: 2, height: 4, marginBottom: 8, overflow: "hidden" }}>
                      <div style={S.budgetBar(spentPct)} />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, textAlign: "center" }}>
                      <div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: m.budget < 30 ? "#ef4444" : "#38bdf8" }}>${m.budget}</div>
                        <div style={{ fontSize: 10, color: "#64748b" }}>REMAINING</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: "#a78bfa" }}>{m.players}/{ROSTER_SIZE}</div>
                        <div style={{ fontSize: 10, color: "#64748b" }}>PLAYERS</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: mb > 40 ? "#f97316" : "#64748b" }}>${mb}</div>
                        <div style={{ fontSize: 10, color: "#64748b" }}>MAX BID</div>
                      </div>
                    </div>

                    {m.picks.length > 0 && (
                      <div style={{ marginTop: 8, borderTop: "1px solid #1e293b", paddingTop: 8 }}>
                        {m.picks.slice(-3).reverse().map((pk, i) => (
                          <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#94a3b8", marginBottom: 2 }}>
                            <span><span style={S.posBadge(pk.pos)}>{pk.pos}</span>{pk.player}</span>
                            <span style={{ color: "#38bdf8", fontWeight: 700 }}>${pk.price}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ── NOMINATION WEAPON ── */}
        {tab === "nom" && (
          <NomTab
            managers={managers}
            picks={picks}
            players2026={players2026}
            nomPlayer={nomPlayer}
            setNomPlayer={setNomPlayer}
            nomPos={nomPos}
            setNomPos={setNomPos}
            nomBid={nomBid}
            setNomBid={setNomBid}
            nomWinner={nomWinner}
            setNomWinner={setNomWinner}
            recordPick={recordPick}
            nomAnalysis={nomAnalysis}
            maxBid={maxBid}
            S={S}
          />
        )}

        {/* ── BARGAIN FINDER ── */}
        {tab === "bargain" && (
          <>
            <div style={S.card}>
              <div style={S.h2}>Is the current bid a bargain?</div>
              <div style={S.row}>
                <div style={{ flex: 2, minWidth: 160 }}>
                  <label style={S.label}>Player on the block</label>
                  <input style={S.input} placeholder="Player name" value={bargainPlayer} onChange={e => setBargainPlayer(e.target.value)} />
                </div>
                <div>
                  <label style={S.label}>Position</label>
                  <select style={S.select} value={bargainPos} onChange={e => setBargainPos(e.target.value)}>
                    {["QB","RB","WR","TE","K","D/ST"].map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1, minWidth: 100 }}>
                  <label style={S.label}>Current bid</label>
                  <input style={S.input} type="number" placeholder="$" value={bargainBid} onChange={e => setBargainBid(e.target.value)} />
                </div>
              </div>
            </div>

            {bargainBid && (() => {
              const a = bargainAnalysis();
              if (!a) return null;
              return (
                <div style={{ ...S.card, border: `2px solid ${a.color}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <div>
                      <div style={{ fontSize: 28, lineHeight: 1 }}>{a.icon}</div>
                      <div style={{ fontSize: 22, fontWeight: 900, color: a.color, marginTop: 4 }}>{a.signal}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 13, color: "#64748b" }}>Foozeball value</div>
                      <div style={{ fontSize: 28, fontWeight: 800, color: "#e2e8f0" }}>${a.val}</div>
                      <div style={{ fontSize: 13, color: a.diff >= 0 ? "#22c55e" : "#ef4444", fontWeight: 700 }}>
                        {a.diff >= 0 ? `$${a.diff} below value (${a.pctBelow}% off)` : `$${Math.abs(a.diff)} above value`}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                    <div style={{ background: "#0f1117", borderRadius: 6, padding: 10 }}>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>✅ CAN BID ({a.canAfford.length} teams)</div>
                      {a.canAfford.map(m => (
                        <div key={m.name} style={{ fontSize: 11, color: "#94a3b8", marginBottom: 2 }}>
                          {m.name} <span style={{ color: "#38bdf8" }}>${m.budget}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ background: "#0f1117", borderRadius: 6, padding: 10 }}>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>🚫 LOCKED OUT ({a.cannotAfford.length} teams)</div>
                      {a.cannotAfford.map(m => (
                        <div key={m.name} style={{ fontSize: 11, color: "#475569", marginBottom: 2 }}>{m.name}</div>
                      ))}
                    </div>
                  </div>

                  <div style={{ background: "#0f1117", borderRadius: 6, padding: 10, fontSize: 12, color: "#94a3b8" }}>
                    {a.signal === "BUY"
                      ? `🟢 Strong buy. Only ${a.canAfford.length} teams can even match this price. Historical ${bargainPos} inflation in your league is ${((INFLATION[bargainPos] - 1) * 100).toFixed(0)}% above standard.`
                      : a.signal === "LEAN BUY"
                      ? `🟡 Slight value. Worth one more bid unless you're tight on cash.`
                      : a.signal === "FAIR"
                      ? `⚪ Market price. Don't push it higher — you're paying what it's worth.`
                      : `🔴 Overpay. Let someone else take this one. ${a.canAfford.length} other teams can match, which will push it higher.`
                    }
                  </div>
                </div>
              );
            })()}
          </>
        )}

        {/* ── PLAYER BOARD ── */}
        {tab === "board" && (
          <>
            <div style={{ ...S.row, marginBottom: 12 }}>
              <input style={{ ...S.input, maxWidth: 220 }} placeholder="Search player..." value={playerFilter} onChange={e => setPlayerFilter(e.target.value)} />
              <select style={S.select} value={posFilter} onChange={e => setPosFilter(e.target.value)}>
                <option value="ALL">All Positions</option>
                {["QB","RB","WR","TE","K","D/ST"].map(p => <option key={p}>{p}</option>)}
              </select>
              <span style={{ alignSelf: "center", fontSize: 12, color: "#64748b" }}>
                {filteredPlayers.length} available · {picks.length} drafted
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8 }}>
              {filteredPlayers.map((p) => (
                <div key={p.player}
                  onClick={() => { setNomPlayer(p.player); setNomPos(p.pos); setTab("nom"); }}
                  style={{ background: "#1a1f2e", border: "1px solid #1e293b", borderRadius: 8, padding: "10px 12px", cursor: "pointer", transition: "border-color 0.15s" }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "#334155"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = "#1e293b"}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <span style={S.posBadge(p.pos)}>{p.pos}</span>
                      <div style={{ fontWeight: 700, fontSize: 12, color: "#e2e8f0", marginTop: 4 }}>{p.player}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{p.nfl}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color: "#38bdf8" }}>${p.val}</div>
                      <div style={{ fontSize: 10, color: "#475569" }}>std ${p.std}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── PICK LOG ── */}
        {tab === "log" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={S.h2}>All picks this draft</div>
              <span style={{ fontSize: 12, color: "#64748b" }}>${totalSpent} / ${totalPool} spent ({((totalSpent / totalPool) * 100).toFixed(0)}%)</span>
            </div>

            {picks.length === 0 ? (
              <div style={{ color: "#475569", textAlign: "center", padding: 40 }}>No picks recorded yet. Use the Nomination Weapon tab to record picks.</div>
            ) : (
              <div style={{ display: "grid", gap: 6 }}>
                {picks.map((pk, i) => {
                  const listed = players2026.find(p => p.player.toLowerCase().includes(pk.player.toLowerCase()));
                  const val = listed ? listed.val : Math.round(pk.price * INFLATION[pk.pos]);
                  const diff = val - pk.price;
                  return (
                    <div key={i} style={{ ...S.card, marginBottom: 0, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={S.posBadge(pk.pos)}>{pk.pos}</span>
                        <span style={{ fontWeight: 600, fontSize: 12 }}>{pk.player}</span>
                        <span style={{ fontSize: 11, color: "#64748b" }}>→ {pk.team}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <span style={{ color: diff > 5 ? "#22c55e" : diff < -5 ? "#ef4444" : "#64748b", fontSize: 11, fontWeight: 600 }}>
                          {diff > 5 ? `✓ $${diff} value` : diff < -5 ? `↑ $${Math.abs(diff)} over` : "≈ fair"}
                        </span>
                        <span style={{ fontSize: 16, fontWeight: 800, color: "#38bdf8" }}>${pk.price}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
