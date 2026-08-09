"""
Manager name aliases — edit this file to set the real first name for
each manager. GUIDs are matched from your ESPN league data.

Run `py analytics/run_all.py` after editing to rebuild all reports
with the updated names.

To identify a GUID you don't recognise, look at the team_names column
— those are the fantasy team names that owner has used across seasons.
"""

# GUID -> real first name (edit the right-hand side values)
MANAGER_ALIASES = {
    # Run CMC / False Shart / Here's to you
    "{19D1DD9C-0399-480D-BF89-665D6B1E3BC4}": "Wayne",

    # Two Gibbs One Kupp / D. Adams Family / LaPorta Potty / MaChungus
    "{4931351F-1C68-451E-937C-87B0C6CCCF5E}": "Micah",

    # One-cut Heroes
    "{4D0EB596-A4FF-4A67-9781-E287C6AEBEB9}": "Michael",

    # Allen to this! / Worst Cook / Cee Dees in the Face / Put it Justin??
    "{337F82E7-47FE-4690-BF82-E747FE569002}": "Perry",

    # Show Me Dem TDs
    "{74BB4243-DBAE-4F53-B44E-4BD091059259}": "Becca",

    # Whos Yurdatty
    "{E7A504AE-3B49-4CF1-B4F7-AA7EEBF5E474}": "Brad",

    # Flipadelphia Cheesestoinks / Greendale Human Beings
    "{0606EA12-F1DD-46DC-AD64-5BBB77C7FBA0}": "Kyle",

    # Seattle Ricks
    "{D1BB66CC-C624-4EFB-A903-610BBD8BC6FB}": "Eric",

    # Team Clucker Fuckers
    "{0EACE3A7-D466-49E3-8215-27D02C303DD5}": "Gavin",

    # Cartel Del Taco / Olivas - Alone
    "{50BD0E27-9A94-4299-A430-801818AE7FD3}": "Jesse",

    # El Ultimo Hombre / Shart City Poo Bums
    "{747BE81C-57BC-46C7-9F3A-530CB8AB1A90}": "David",

    # Kareemin' My Jeans
    "{EF9098F5-9F59-4CD9-9DAF-DD0BB49AAE98}": "Unknown",

    # Slim Pickins (2022 only — may have left the league)
    "{0CAA3095-F39E-419B-AA30-95F39EF19BFD}": "Unknown",

    # Shooting Ropes (2025 only — new manager)
    "{B61A326A-20D9-4ECC-AD14-FD043471A8F4}": "Unknown",

    # Blunder Bust 2000 (2025 only — new manager)
    "{EB4B0726-9D8A-4827-8AD7-BDB440E89192}": "Unknown",
}
