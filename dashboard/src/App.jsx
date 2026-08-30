import { useState, useEffect, useCallback } from "react";

// ─── League Constants ──────────────────────────────────────────────────────
const BUDGET = 200;
const ROSTER_SIZE = 16;
const STARTERS = 10;

// Real inflation multipliers computed from your 2022-2025 auction data
const INFLATION = { QB: 1.07, RB: 2.04, WR: 2.88, TE: 0.96, K: 1.0, "D/ST": 1.0 };

// ─── Manager Profiles (from real 2022-2025 auction data) ──────────────────
// archetype, scores, positions, pros/cons, and counter-strategy derived
// from manager_profiles.csv, auction_strategy.csv, manager_features.csv
const MANAGER_PROFILES = [
  {
    name: "Show Me Dem TDs",
    firstName: "Becca",
    archetype: "The Whale",
    archetypeIcon: "🐳",
    seasons: 4,
    avgMaxBid: 71.5,
    favPositions: "WR, RB, QB",
    aggression: 25.0,
    patience: 6.8,
    starsScrubs: 59.2,
    confidence: "High",
    pros: [
      "Aggressively secures elite talent — roster ceiling is always high",
      "Will outspend the room on true WR1s, rarely gets outbid on her targets",
      "4 seasons of consistency: always spends the full $200",
    ],
    cons: [
      "Stars-and-scrubs construction leaves depth vulnerable to injuries",
      "Low patience score (6.8) — commits early, struggles to pivot when plans change",
      "QB premium hunter: historically paid $83 (Lamar), $87 (Hurts), $78 (Mahomes)",
    ],
    watchFor: "QB inflation. Becca reliably sets the QB market higher than anyone. Let her. If she nominates a QB early, stay out — she'll chase it to $80+.",
    counter: "Nominate her favorite WR1s (elite WRs, top RBs) early to drain her $200. Once her budget is below $80 she loses her bite. Target depth in the middle and late rounds while she's locked out.",
    teamHistory: "Show Me Dem TDs",
  },
  {
    name: "Allen to this!",
    firstName: "Perry",
    archetype: "The Whale",
    archetypeIcon: "🐳",
    seasons: 4,
    avgMaxBid: 66.5,
    favPositions: "WR, RB, TE",
    aggression: 21.9,
    patience: 11.5,
    starsScrubs: 58.9,
    confidence: "High",
    pros: [
      "Stars-and-scrubs specialist — his elite picks are genuinely elite",
      "4-season track record: avg max bid $66.50, consistently near $200 spend",
      "WR-heavy focus; when he gets his top WR it tends to be a true WR1",
    ],
    cons: [
      "Stars-and-scrubs leaves bench extremely thin — vulnerable in bye weeks",
      "Predictable: will always chase WR1 + RB1 regardless of price",
      "Can be drained early by nominations he can't resist",
    ],
    watchFor: "Perry at the nominator's chair early. He loves naming his own guy first — Justin Jefferson ($77), Ja'Marr Chase ($69), CeeDee Lamb ($66). Let him spend $65+ on pick 1.",
    counter: "Nominate the top WR in the room in round 1. Perry will fight. If he wins at $65-70, he has limited firepower for the rest of the draft. Then clean up the second tier while he's cash-constrained.",
    teamHistory: "Allen to this!, Cee Dees in the Face, Put it Justin??, Worst Cook",
  },
  {
    name: "Shart City Poo Bums",
    firstName: "David",
    archetype: "The Whale",
    archetypeIcon: "🐳",
    seasons: 3,
    avgMaxBid: 72.0,
    favPositions: "RB, WR, D/ST",
    aggression: 25.0,
    patience: 7.5,
    starsScrubs: 65.8,
    confidence: "Medium",
    pros: [
      "Highest stars-and-scrubs score in the league (65.8) — when his elites hit, he's unbeatable",
      "Biggest avg max bid in the league at $72 — can outspend anyone in a bidding war",
      "RB-first philosophy: Alvin Kamara $72, Jonathan Taylor $75 — gets the best backs",
    ],
    cons: [
      "Extreme concentration risk — if one elite gets injured, season is over",
      "Patience score of 7.5 is second-lowest in the league — impatient buyer",
      "Depth is an afterthought: $1 fill-ins across the bench",
    ],
    watchFor: "David's first two picks. He'll spend $130-150 on picks 1 and 2. After that he's filling at $1-3. Once you know his two stars, ignore him until endgame.",
    counter: "Force him into a three-way bidding war on his top RB target. Even if you lose, you've made him pay $5-10 more. Then outmaneuver him on the second tier of RBs where he can't compete.",
    teamHistory: "Shart City Poo Bums, El Ultimo Hombre",
  },
  {
    name: "Two Gibbs, One Kupp",
    firstName: "Micah",
    archetype: "The Sniper",
    archetypeIcon: "🎯",
    seasons: 4,
    avgMaxBid: 58.5,
    favPositions: "RB, WR, QB",
    aggression: 25.0,
    patience: 18.3,
    starsScrubs: 54.7,
    confidence: "High",
    pros: [
      "High patience score (18.3) — won't panic bid, waits for the right moment",
      "Consistently spends close to $200 ($199.25 avg) with balanced construction",
      "4 seasons of data: disciplined, rarely overpays relative to value",
    ],
    cons: [
      "Sniper style means he targets specific players — predictable once you know his list",
      "Can be slow to react when his targets go over value, misses the pivot window",
      "Patience can become passivity — sometimes waits too long and misses tier windows",
    ],
    watchFor: "Micah watching quietly in the first 10 nominations. He's profiling the room. When he finally bids aggressively it means he's found his value window — compete or get out quickly.",
    counter: "Increase nomination pressure in the middle draft. Nominate players on his probable list at $5-10 above where the room would naturally start. Forces him to either overpay or abandon his plan.",
    teamHistory: "Two Gibbs One Kupp, D. Adams Family, LaPorta Potty, MaChungus",
  },
  {
    name: "Flipadelphia Cheesestoinks",
    firstName: "Kyle",
    archetype: "The Sniper",
    archetypeIcon: "🎯",
    seasons: 4,
    avgMaxBid: 60.25,
    favPositions: "WR, RB, QB",
    aggression: 26.6,
    patience: 19.0,
    starsScrubs: 49.6,
    confidence: "High",
    pros: [
      "Highest patience score among Snipers (19.0) — masters the discount window",
      "Balanced stars-and-scrubs (49.6): gets one or two stars but builds depth too",
      "Doesn't typically overpay — avg spend $184.50, leaves some budget on the table deliberately",
    ],
    cons: [
      "Patience as a weakness: can miss early elite value by waiting",
      "WR-preference Sniper — if WR tier closes fast, struggles to adapt",
      "Under-spends slightly ($184.50 avg vs $200 budget) — leaving value unrealized",
    ],
    watchFor: "Kyle getting quiet late in the draft. He's stockpiling budget for the endgame discount window. If he has $60+ left with 4 roster spots, he's dangerous.",
    counter: "Secure your endgame targets early — don't let the discount window materialize for him. Burn his patience with nominations that force a decision.",
    teamHistory: "Flipadelphia Cheesestoinks, Greendale Human Beings",
  },
  {
    name: "Whos Yurdatty",
    firstName: "Brad",
    archetype: "The Sniper",
    archetypeIcon: "🎯",
    seasons: 4,
    avgMaxBid: 56.75,
    favPositions: "WR, RB, QB",
    aggression: 21.9,
    patience: 23.6,
    starsScrubs: 48.4,
    confidence: "High",
    pros: [
      "Highest patience score in the entire league (23.6) — never panics, never chases",
      "Balanced roster construction — no obvious holes to exploit",
      "Lowest aggression score (21.9) among active managers — immune to nomination pressure",
    ],
    cons: [
      "Ultra-patience can mean missing the elite tier entirely",
      "Lower aggression means he can be outmuscled on players he actually wants",
      "Avg max bid $56.75 — won't win a true bidding war for the top pick",
    ],
    watchFor: "Brad is the hardest manager to read. He'll pass on expensive nominations and wait. By pick 8-10 he has more budget than anyone — that's when he becomes dangerous.",
    counter: "Don't try to drain Brad early. Instead monitor his budget vs. roster spots in the late middle draft. When he finally bids, he's found real value — compete hard or he steals it.",
    teamHistory: "Whos Yurdatty",
  },
  {
    name: "Seattle Ricks",
    firstName: "Eric",
    archetype: "The Sniper",
    archetypeIcon: "🎯",
    seasons: 4,
    avgMaxBid: 59.5,
    favPositions: "RB, WR, QB",
    aggression: 23.4,
    patience: 14.4,
    starsScrubs: 55.1,
    confidence: "High",
    pros: [
      "Sniper with above-average patience — targeted and disciplined",
      "Consistent spend ($187.75 avg) — doesn't waste budget",
      "RB-preference: historically finds the value RB others missed",
    ],
    cons: [
      "Moderate patience (14.4) — can be provoked into bidding wars more than Brad or Kyle",
      "Stars-and-scrubs score of 55.1 means depth can be thin",
      "4 seasons but avg spend below $200 suggests some missed opportunities",
    ],
    watchFor: "Eric bidding on RBs in the 2nd and 3rd tier. That's his value window. If he's targeting a $25-35 RB, he's probably identified real value.",
    counter: "Force decisions on his preferred RB tier early. Nominate RB2s that he's likely watching and push the price up $5-8.",
    teamHistory: "Seattle Ricks",
  },
  {
    name: "One-cut Heroes",
    firstName: "Michael",
    archetype: "The Shark",
    archetypeIcon: "🦈",
    seasons: 4,
    avgMaxBid: 50.5,
    favPositions: "RB, WR, QB",
    aggression: 31.2,
    patience: 15.8,
    starsScrubs: 47.9,
    confidence: "High",
    pros: [
      "Highest aggression score among Sharks (31.2) — willing to make aggressive moves",
      "4 seasons of experience — reads the room well",
      "Balanced position allocation: no single position dominates his spend",
    ],
    cons: [
      "Aggression score makes him exploitable — push him into bidding wars",
      "Lower max bid ($50.50) means he can be outmuscled on true elite players",
      "Stars-and-scrubs score below average — not a dominant roster builder",
    ],
    watchFor: "Michael going aggressive early. High aggression + moderate patience = he'll open the bidding on players he wants and push hard. Know his cap before you counter.",
    counter: "Let Michael set the early price, then outbid him by $1 if the player is worth it to you. His aggression can work against him if you stay calm.",
    teamHistory: "One-cut Heroes",
  },
  {
    name: "Run CMC",
    firstName: "Wayne",
    archetype: "The Shark",
    archetypeIcon: "🦈",
    seasons: 4,
    avgMaxBid: 59.5,
    favPositions: "RB, WR, QB",
    aggression: 25.0,
    patience: 8.3,
    starsScrubs: 55.3,
    confidence: "High",
    pros: [
      "High max bid capacity ($59.50) — can compete for any player in the room",
      "Consistent $200 spend — never leaves budget on the table",
      "Stars-and-scrubs score of 55.3: gets a true elite anchor every year",
    ],
    cons: [
      "Lowest patience score among Sharks (8.3) — second-lowest in the league overall",
      "Predictable cornerstone strategy: Kamara $72, Cook $78, JT $75, Jefferson $77, Bijan $64",
      "Concentration around one $55-75 pick creates vulnerability if that player busts",
    ],
    watchFor: "Wayne's first nomination or first big bid. He'll signal his cornerstone target early. Once you know it, you can decide whether to push the price up or save your budget.",
    counter: "Force Wayne into an auction for his cornerstone player. Even $5-8 extra on his $65 pick matters — it costs him depth. Then steal his second target at a discount.",
    teamHistory: "Run CMC, False Shart, Here's to you",
  },
  {
    name: "Cartel Del Taco",
    firstName: "Jesse",
    archetype: "Balanced",
    archetypeIcon: "⚖️",
    seasons: 3,
    avgMaxBid: 50.0,
    favPositions: "WR, RB, QB",
    aggression: 27.1,
    patience: 15.3,
    starsScrubs: 48.3,
    confidence: "Medium",
    pros: [
      "Balanced construction — no glaring weaknesses in position allocation",
      "Moderate aggression (27.1) without overcommitting",
      "3 seasons of data showing consistent, steady approach",
    ],
    cons: [
      "Under-spends ($181 avg vs $200 budget) — leaves value on the table",
      "Max bid of $50 limits ability to compete for true elite players",
      "Medium confidence in data — still developing a clear identity",
    ],
    watchFor: "Jesse's budget at the midpoint. If he's still holding $100+ by pick 8, he's going to buy something. Watch what he's been eyeing.",
    counter: "Standard approach — no specific exploit. Push him off players you both want by bidding confidently; his budget ceiling is the natural limiter.",
    teamHistory: "Cartel Del Taco, Olivas - Alone",
  },
  {
    name: "Team Clucker Fuckers",
    firstName: "Gavin",
    archetype: "Balanced",
    archetypeIcon: "⚖️",
    seasons: 4,
    avgMaxBid: 49.75,
    favPositions: "RB, WR, TE",
    aggression: 29.7,
    patience: 15.5,
    starsScrubs: 43.3,
    confidence: "High",
    pros: [
      "Most balanced stars-and-scrubs score (43.3) — best depth in the league on average",
      "4 seasons of consistent, low-variance construction",
      "TE-aware: buys TEs at a higher rate than most (rare in this room)",
    ],
    cons: [
      "Low max bid ($49.75) — cannot win a bidding war for a true $60+ player",
      "Aggression of 29.7 without the budget to back it up — can be called on it",
      "Balanced = no dominant strength; wins with consistency not ceiling",
    ],
    watchFor: "Gavin's TE strategy. He's more likely than most to pay for a TE early. If Kelce/LaPorta/Bowers goes up, he might be a hidden bidder.",
    counter: "Nominate expensive players he can't match. His $49.75 max bid means any bid over $50 locks him out of the conversation.",
    teamHistory: "Team Clucker Fuckers",
  },
  {
    name: "Shooting Ropes💦",
    firstName: "Unknown",
    archetype: "Balanced",
    archetypeIcon: "⚖️",
    seasons: 1,
    avgMaxBid: 38.0,
    favPositions: "WR, RB, TE",
    aggression: 37.5,
    patience: 20.5,
    starsScrubs: 37.5,
    confidence: "Low",
    pros: [
      "High patience score for a new manager (20.5) — not a panic buyer",
      "Lowest stars-and-scrubs score (37.5) — likely builds the deepest roster",
      "Only 1 season of data — unpredictable, could surprise the room",
    ],
    cons: [
      "Low confidence (1 season) — profile may not reflect true tendencies",
      "Low max bid history ($38) — may struggle to win premium players",
      "New to the league: unknown reaction under bidding pressure",
    ],
    watchFor: "How they respond to their first contested nomination. New managers often either over-chase or under-bid under pressure. First 3 picks tell you everything.",
    counter: "Test them early with a moderate nomination ($25-35 player). See if they chase or fold. Calibrate the rest of your strategy around their reaction.",
    teamHistory: "Shooting Ropes💦",
  },
  {
    name: "Blunder Bust 2000",
    firstName: "Unknown",
    archetype: "Balanced",
    archetypeIcon: "⚖️",
    seasons: 1,
    avgMaxBid: 67.0,
    favPositions: "RB, WR, D/ST",
    aggression: 18.8,
    patience: 5.5,
    starsScrubs: 62.0,
    confidence: "Low",
    pros: [
      "Higher max bid history ($67) — can compete for elite players",
      "Stars-and-scrubs score of 62 — when they find their guy, they commit",
    ],
    cons: [
      "Lowest patience score in the league (5.5) — extremely impatient buyer",
      "Only 1 season — data unreliable, could be outlier behavior",
      "Low confidence in profile — hard to game plan against",
    ],
    watchFor: "Early aggression. Patience of 5.5 is the lowest in the league — they'll move fast on players they want and may regret it.",
    counter: "Test their patience limit. Nominate a player you think they want and let them set the price. Their impatience may cause them to overpay.",
    teamHistory: "Blunder Bust 2000",
  },
];

// Historical manager profiles from real auction data (for live draft tracking)
const MANAGER_HISTORY = MANAGER_PROFILES.map((m) => ({
  name: m.name,
  cv: m.starsScrubs / 50,
  maxBid: m.avgMaxBid,
  rbPct: m.favPositions.startsWith("RB") ? 30 : 20,
  wrPct: m.favPositions.startsWith("WR") ? 30 : 20,
  qbPct: m.favPositions.includes("QB") ? 10 : 5,
  elitePicks: m.avgMaxBid > 60 ? 3 : 2,
  dartPicks: m.starsScrubs > 55 ? 7 : 5,
}));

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

// Watch list persists independently of the draft (survives a draft reset)
const WATCHLIST_KEY = "foozeball_watchlist_2026";
const WATCH_LIMIT = 4;

const loadWatchlist = () => {
  try {
    const saved = localStorage.getItem(WATCHLIST_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};

const saveWatchlist = (watchlist) => {
  try {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
  } catch { /* empty */ }
};

const freshManagers = () =>
  MANAGER_HISTORY.map((m) => ({ ...m, budget: BUDGET, players: 0, picks: [] }));

// ─── ScoutingTab ──────────────────────────────────────────────────────────
const ARCHETYPE_COLORS = {
  "The Whale":        { bg: "#1e1a2e", border: "#7c3aed", badge: "#7c3aed", text: "#c4b5fd" },
  "The Sniper":       { bg: "#0f1f2e", border: "#0891b2", badge: "#0891b2", text: "#7dd3fc" },
  "The Shark":        { bg: "#1e1a14", border: "#d97706", badge: "#d97706", text: "#fcd34d" },
  "Balanced":         { bg: "#0f1f18", border: "#059669", badge: "#059669", text: "#6ee7b7" },
  "The Value Hunter": { bg: "#1a1f2e", border: "#4f46e5", badge: "#4f46e5", text: "#a5b4fc" },
};

const STAT_LABELS = [
  { key: "aggression", label: "Aggression", lo: "Low", hi: "High", loColor: "#22c55e", hiColor: "#ef4444" },
  { key: "patience",   label: "Patience",   lo: "Impatient", hi: "Patient", loColor: "#ef4444", hiColor: "#22c55e" },
  { key: "starsScrubs", label: "Stars/Scrubs", lo: "Balanced", hi: "Concentrated", loColor: "#22c55e", hiColor: "#f97316" },
];

function StatBar({ label, value, max = 40, lo, hi, loColor, hiColor }) {
  const pct = Math.min(100, (value / max) * 100);
  const color = pct > 66 ? hiColor : pct > 33 ? "#ca8a04" : loColor;
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
        <span style={{ fontSize: 11, color: "#64748b" }}>{label}</span>
        <span style={{ fontSize: 11, fontWeight: 700, color }}>{value.toFixed(1)}</span>
      </div>
      <div style={{ background: "#0f1117", borderRadius: 3, height: 6, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 3, transition: "width 0.4s" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 2 }}>
        <span style={{ fontSize: 9, color: "#334155" }}>{lo}</span>
        <span style={{ fontSize: 9, color: "#334155" }}>{hi}</span>
      </div>
    </div>
  );
}

function ScoutingTab({ S, managers: liveManagers }) {
  const [selected, setSelected] = useState(MANAGER_PROFILES[0].name);
  const profile = MANAGER_PROFILES.find((m) => m.name === selected) || MANAGER_PROFILES[0];
  const colors = ARCHETYPE_COLORS[profile.archetype] || ARCHETYPE_COLORS["Balanced"];

  // Merge live budget data
  const live = liveManagers.find((m) => m.name === profile.name);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 14, alignItems: "start" }}>

      {/* ── Left: manager list ── */}
      <div style={S.card}>
        <div style={{ fontSize: 10, color: "#64748b", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>
          Managers
        </div>
        {MANAGER_PROFILES.map((m) => {
          const c = ARCHETYPE_COLORS[m.archetype] || ARCHETYPE_COLORS["Balanced"];
          const isSelected = m.name === selected;
          const liveM = liveManagers.find((lm) => lm.name === m.name);
          return (
            <div
              key={m.name}
              onClick={() => setSelected(m.name)}
              style={{
                padding: "8px 10px",
                borderRadius: 6,
                marginBottom: 4,
                cursor: "pointer",
                background: isSelected ? c.bg : "transparent",
                border: `1px solid ${isSelected ? c.border : "transparent"}`,
                transition: "all 0.12s",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, fontWeight: isSelected ? 700 : 400, color: isSelected ? "#e2e8f0" : "#94a3b8" }}>
                  {m.archetypeIcon} {m.firstName !== "Unknown" ? m.firstName : m.name.split(" ")[0]}
                </span>
                {liveM && (
                  <span style={{ fontSize: 10, color: liveM.budget < 50 ? "#ef4444" : "#64748b" }}>
                    ${liveM.budget}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 10, color: c.text, marginTop: 1 }}>{m.archetype}</div>
            </div>
          );
        })}
      </div>

      {/* ── Right: profile detail ── */}
      <div>

        {/* Header card */}
        <div style={{ ...S.card, background: colors.bg, border: `2px solid ${colors.border}`, marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#e2e8f0" }}>
                {profile.archetypeIcon} {profile.firstName !== "Unknown" ? profile.firstName : "Unknown"}
              </div>
              <div style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>{profile.name}</div>
              <div style={{ marginTop: 6 }}>
                <span style={{
                  background: colors.badge, color: "#fff",
                  fontSize: 11, fontWeight: 700, padding: "2px 10px", borderRadius: 99,
                }}>
                  {profile.archetype}
                </span>
                <span style={{ fontSize: 11, color: "#475569", marginLeft: 10 }}>
                  {profile.seasons} season{profile.seasons !== 1 ? "s" : ""} · confidence: {profile.confidence}
                </span>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 11, color: "#64748b", marginBottom: 2 }}>Favourite positions</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: colors.text }}>{profile.favPositions}</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 6, marginBottom: 2 }}>Avg max bid</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#38bdf8" }}>${profile.avgMaxBid}</div>
              {live && (
                <>
                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 6, marginBottom: 2 }}>Budget remaining</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: live.budget < 50 ? "#ef4444" : "#22c55e" }}>
                    ${live.budget}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Stat bars */}
          <div style={{ marginTop: 14, borderTop: "1px solid #1e293b", paddingTop: 14 }}>
            {STAT_LABELS.map((s) => (
              <StatBar key={s.key} label={s.label} value={profile[s.key]} {...s} />
            ))}
          </div>
        </div>

        {/* Pros */}
        <div style={{ ...S.card, marginBottom: 10, borderLeft: "3px solid #22c55e" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#22c55e", marginBottom: 8 }}>✅ Strengths</div>
          {profile.pros.map((p, i) => (
            <div key={i} style={{ fontSize: 12, color: "#94a3b8", marginBottom: 5, paddingLeft: 8 }}>
              · {p}
            </div>
          ))}
        </div>

        {/* Cons */}
        <div style={{ ...S.card, marginBottom: 10, borderLeft: "3px solid #ef4444" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#ef4444", marginBottom: 8 }}>⚠️ Weaknesses / Watch For</div>
          {profile.cons.map((c, i) => (
            <div key={i} style={{ fontSize: 12, color: "#94a3b8", marginBottom: 5, paddingLeft: 8 }}>
              · {c}
            </div>
          ))}
        </div>

        {/* Watch for */}
        <div style={{ ...S.card, marginBottom: 10, borderLeft: "3px solid #f97316" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#f97316", marginBottom: 8 }}>👁 Draft Day Signal</div>
          <div style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.6 }}>{profile.watchFor}</div>
        </div>

        {/* Counter */}
        <div style={{ ...S.card, borderLeft: "3px solid #38bdf8" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#38bdf8", marginBottom: 8 }}>🎯 Your Counter-Strategy</div>
          <div style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.6 }}>{profile.counter}</div>
          <div style={{ marginTop: 10, fontSize: 11, color: "#475569", fontStyle: "italic" }}>
            Historical teams: {profile.teamHistory}
          </div>
        </div>

      </div>
    </div>
  );
}

// ─── WatchlistPanel: track 3-4 players per position to keep an eye on ─────
function WatchlistPanel({ players2026, picks, watchlist, setWatchlist, onSelectPlayer, S }) {
  const [pos, setPos] = useState("RB");
  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const posList = watchlist[pos] || [];
  const atLimit = posList.length >= WATCH_LIMIT;
  const totalWatched = Object.values(watchlist).reduce((sum, list) => sum + (list?.length || 0), 0);

  const suggestions = query.length >= 1
    ? players2026.filter(
        (p) =>
          p.pos === pos &&
          p.player.toLowerCase().includes(query.toLowerCase()) &&
          !posList.includes(p.player)
      ).slice(0, 6)
    : [];

  const addPlayer = (name) => {
    setWatchlist((prev) => {
      const list = prev[pos] || [];
      if (list.includes(name) || list.length >= WATCH_LIMIT) return prev;
      return { ...prev, [pos]: [...list, name] };
    });
    setQuery("");
    setShowSuggestions(false);
  };

  const removePlayer = (removePos, name) => {
    setWatchlist((prev) => ({
      ...prev,
      [removePos]: (prev[removePos] || []).filter((n) => n !== name),
    }));
  };

  return (
    <div style={{ ...S.card, position: "sticky", top: 60 }}>
      <div style={S.h2}>👀 Watch List</div>

      {/* Position tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 10 }}>
        {["QB", "RB", "WR", "TE", "K", "D/ST"].map((p) => {
          const count = (watchlist[p] || []).length;
          const active = pos === p;
          return (
            <div
              key={p}
              onClick={() => setPos(p)}
              style={{
                padding: "4px 9px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
                background: active ? posBg[p] : "#0f1117",
                color: active ? "#fff" : "#64748b",
                border: `1px solid ${active ? posBg[p] : "#1e293b"}`,
              }}
            >
              {p}{count > 0 ? ` ${count}` : ""}
            </div>
          );
        })}
      </div>

      {/* Add player input */}
      <div style={{ position: "relative", marginBottom: 10 }}>
        <input
          style={{ ...S.input, width: "100%" }}
          placeholder={atLimit ? `Max ${WATCH_LIMIT} reached` : `Add ${pos}...`}
          value={query}
          disabled={atLimit}
          autoComplete="off"
          onChange={(e) => { setQuery(e.target.value); setShowSuggestions(true); }}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
        />
        {showSuggestions && suggestions.length > 0 && (
          <div style={{
            position: "absolute", top: "100%", left: 0, right: 0, zIndex: 200,
            background: "#1e293b", border: "1px solid #334155", borderRadius: 6,
            marginTop: 2, overflow: "hidden", boxShadow: "0 8px 24px #00000088",
          }}>
            {suggestions.map((p) => (
              <div
                key={p.player}
                onMouseDown={() => addPlayer(p.player)}
                style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  padding: "7px 10px", cursor: "pointer", borderBottom: "1px solid #1e293b",
                  fontSize: 12,
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = "#0f172a"}
                onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
              >
                <span style={{ color: "#e2e8f0" }}>{p.player}</span>
                <span style={{ color: "#38bdf8", fontWeight: 700 }}>${p.val}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Every watched player, all positions at once */}
      {totalWatched === 0 ? (
        <div style={{ fontSize: 12, color: "#475569", textAlign: "center", padding: "10px 0" }}>
          Nobody on your watch list yet.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {["QB", "RB", "WR", "TE", "K", "D/ST"].map((p) => {
            const list = watchlist[p] || [];
            if (list.length === 0) return null;
            return (
              <div key={p}>
                <div style={{
                  display: "flex", alignItems: "center", gap: 6, marginBottom: 5,
                }}>
                  <span style={{
                    background: posBg[p] || "#334155", color: "#fff",
                    fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 4,
                  }}>{p}</span>
                  <span style={{ fontSize: 10, color: "#64748b" }}>{list.length}/{WATCH_LIMIT}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {list.map((name) => {
                    const info = players2026.find((pl) => pl.player === name);
                    const drafted = picks.find((pk) => pk.player === name);
                    return (
                      <div
                        key={name}
                        onClick={() => { if (!drafted && info) onSelectPlayer(info); }}
                        style={{
                          background: drafted ? "#1c1010" : "#0f1117",
                          border: `1px solid ${drafted ? "#7f1d1d" : "#1e293b"}`,
                          borderRadius: 6,
                          padding: "7px 9px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          cursor: drafted ? "default" : "pointer",
                        }}
                      >
                        <div>
                          <div style={{
                            fontSize: 12, fontWeight: 700,
                            color: drafted ? "#6b2121" : "#cbd5e1",
                            textDecoration: drafted ? "line-through" : "none",
                          }}>
                            {name}
                          </div>
                          <div style={{ fontSize: 10, color: "#64748b" }}>
                            {info?.nfl ?? ""}{drafted ? ` · drafted by ${drafted.team} ($${drafted.price})` : ""}
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          {info && <span style={{ color: "#38bdf8", fontWeight: 700, fontSize: 12 }}>${info.val}</span>}
                          <span
                            onClick={(e) => { e.stopPropagation(); removePlayer(p, name); }}
                            style={{ color: "#64748b", cursor: "pointer", fontSize: 13, padding: "0 2px" }}
                            title="Remove from watch list"
                          >
                            ✕
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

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
          <div style={{ width: 110, flexShrink: 0 }}>
            <label style={S.label}>Final price</label>
            <input
              id="nom-bid-input"
              style={{ ...S.input, minWidth: 0, width: "100%", boxSizing: "border-box" }}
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
  const [playersSource, setPlayersSource] = useState("fallback"); // "live" | "fallback"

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
        if (normalised.length > 0) {
          setPlayers2026(normalised);
          setPlayersSource("live");
        }
        setPlayersReady(true);
      })
      .catch(() => setPlayersReady(true)); // playersSource stays "fallback"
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

  // Watch list — players to keep an eye on, grouped by position
  const [watchlist, setWatchlist] = useState(() => loadWatchlist());
  useEffect(() => {
    saveWatchlist(watchlist);
  }, [watchlist]);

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
      zoom: 1.25,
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
            playersSource === "live" ? (
              <span style={{ fontSize: 11, color: "#22c55e", fontWeight: 600 }}>
                ✓ {players2026.length} players loaded
              </span>
            ) : (
              <span
                style={{ fontSize: 11, color: "#fbbf24", fontWeight: 600 }}
                title="Couldn't reach /reports/auction_board_2026.json — showing a small built-in fallback list instead of the live pipeline output."
              >
                ⚠ {players2026.length} players (fallback data — pipeline board unreachable)
              </span>
            )
          )}
          {saveStatus === "saved" && (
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
        {[["league", "📊 League Status"], ["nom", "🎯 Nomination Weapon"], ["bargain", "💰 Bargain Finder"], ["board", "📋 Player Board"], ["scouting", "🔍 Scouting"], ["log", "📝 Pick Log"]].map(([id, label]) => (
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
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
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
            </div>
            <div style={{ flex: "0 0 260px", minWidth: 220 }}>
              <WatchlistPanel
                players2026={players2026}
                picks={picks}
                watchlist={watchlist}
                setWatchlist={setWatchlist}
                onSelectPlayer={(p) => { setNomPlayer(p.player); setNomPos(p.pos); }}
                S={S}
              />
            </div>
          </div>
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

        {/* ── SCOUTING ── */}
        {tab === "scouting" && <ScoutingTab S={S} managers={managers} />}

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
