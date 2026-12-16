# Sports schedule data (in-house API)

The Sports pages read match data from our own API. They do not link to, or load from, the PSL website.
Every competition (MTN 8, Betway Premiership, Carling Knockout, Nedbank Cup) uses the same format.

## Endpoint

One JSON file per competition and season, for example:

    data/sports/betway-premiership-2026-27/schedule.json

## Format

```json
{
  "competition": "Betway Premiership",
  "short": "Betway Prem",
  "season": "2026/27",
  "updated": "2026-12-16T21:30:00+02:00",
  "matches": [
    {
      "id": "bp-2026-12-19-sun-orl",
      "date": "2026-12-19",
      "ko": "15:30",
      "label": "Matchweek 16",
      "home": "SUN",
      "away": "ORL",
      "hpos": 1,
      "apos": 2,
      "status": "scheduled",
      "hs": null,
      "as": null,
      "result": null,
      "venue": "Loftus Versfeld",
      "goals": null,
      "report": null
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `date` | Match day, `YYYY-MM-DD`, South African time. One schedule tab per date. |
| `ko` | Kick-off, `HH:MM` SAST. Shown before the match starts. |
| `label` | Shown above the match: `Matchweek 16`, `Quarter-final`, `Semi-final, leg 2`. |
| `home`, `away` | Club codes used across the site (`SUN`, `ORL`, `KAI`, …). |
| `hpos`, `apos` | Log positions before the match, shown as "1st in Betway Prem" until it is played. Leave out for cups. |
| `status` | `scheduled`, `live` or `ft`. |
| `hs`, `as` | Goals. `null` until the match starts. |
| `result` | `FT`, `AET` or `Pens` once finished. |
| `goals` | Scorers with minutes, e.g. `Mokoena 11’, Rayners 90+4’ pen`. |
| `report` | Link to the match report we cite. PSL links are shown as text only, never linked. |

## How the page uses it

* The Schedule opens on **today's matches** (South African time). If there are none today it opens on the
  next match day, and once the season is over on the last one.
* Before kick-off a match shows the clubs' log positions and the kick-off time; during the match "Live" and
  the score; afterwards the score, `FT`/`AET`/`Pens`, the scorers and the report.
* Nothing is shown that the API does not supply: no invented times, positions or scores.

## League table (log)

For a league, a second file per competition and season:

    data/sports/betway-premiership-2026-27/table.json

```json
{
  "competition": "Betway Premiership",
  "updated": "2026-12-16T21:30:00+02:00",
  "rows": [
    { "pos": 1, "club": "SUN", "gp": 12, "w": 10, "d": 2, "l": 0, "gf": 35, "ga": 10, "pts": 32, "form": ["W", "W", "D", "W", "W"], "zone": "caf-cl" }
  ]
}
```

| Field | Meaning |
|---|---|
| `pos` | Log position. Also used for "5th in Betway Prem" on the Schedule. |
| `gp`, `w`, `d`, `l`, `gf`, `ga`, `pts` | Games, wins, draws, losses, goals for and against, points. |
| `form` | Last five results, oldest first. |
| `zone` | Optional colour band on the left of the row (e.g. `caf-cl`, `caf-cc`, `relegation`). |

Each club's Table tab shows the whole log with that club's row highlighted. A cup (MTN 8) has no log, so the page
orders clubs by how far they got, then goal difference.
