Drop this new foozeball_dashboard.jsx into your Vite project's src/ folder (replacing the old one, renamed to App.jsx) and it'll work as-is — no other changes needed.

Install node.js


Drop those three files into your analytics/ folder, replacing what's there, then re-run. Everything before auction_board_2026 already completed successfully so you don't need to rerun those — but run_all.py will just regenerate them quickly anyway since they're fast.

The root cause: Windows uses cp1252 as its default file encoding, which doesn't support Unicode characters like ≥ (used in the markdown tier labels). Adding encoding="utf-8" to every file write fixes it permanently regardless of which machine you run this on.