#!/usr/bin/env python3
"""Refresh the listening figures (runs weekly in CI), and write the books
in progress for refresh_books.py.

Writes:
  data/lastfm.json          all-time scrobble count (the homepage figure);
                            named for where the count began
  data/now.json             most recent track (the Now strip); its books
                            in progress (literature.html's Reading Now)
                            come from my Goodreads export, written by
                            refresh_books.py --export through
                            write_reading(), and a weekly run keeps them
  data/lastfm-history.json  the scrobble count at each refresh, one row
                            per date, the latest 90 rows kept; no page
                            reads it yet, it is the record of how the
                            count has moved
  data/topalbums.json       most played albums over three months (the
                            record crate on music.html)

data/schema/ describes every field, and the workflow validates all four
files before it commits.

All of it is worked out from my ListenBrainz listens of the last three
months (listenbrainz.py), two requests or so and no key. Last.fm answered
these questions until December 2026, when it closed them to free
accounts.

The count carries on from Last.fm's (total_from): the weekly record in
listening.json holds every week since 2011, so the total is that record
added up, the plays since its last week, and UNCHARTED. So it runs after
refresh_listening.py, and counts nothing twice when a history is imported
into ListenBrainz.

What can go wrong, and what happens: with no ListenBrainz account set, or
no listen in three months, a warning and exit status 0; when ListenBrainz
does not answer, exit status 1. Either way every file stays as it was, its
date included, and the pages show how old their figures are. Until there
are MIN_ALBUMS albums with a cover the crate keeps the ones it has.

    python .github/scripts/refresh_now.py

The Bluesky item in the Now strip is fetched in the browser, so it is not
baked here. Goodreads is asked nothing: it retired its RSS feeds in
October 2026.
"""
from __future__ import annotations

import json
import sys
import time
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import listenbrainz  # noqa: E402
import sitelib  # noqa: E402

ROOT = sitelib.ROOT
DATA = ROOT / "data"

DAY = 24 * 3600
HISTORY_ROWS = 90
READING_LIMIT = 3
ALBUM_LIMIT = 24
ALBUM_PERIOD = "3month"
ALBUM_DAYS = 91
MIN_ALBUMS = 12     # fewer sleeves than this do not make a crate

# On 2026-11-30, the last day it answered, Last.fm gave the total as
# 50,305; its weekly charts add up to 50,245. These are the plays the
# charts left out.
UNCHARTED = 60


# --- listens to file shapes (pure, but for crate) -------------------------------------------

def total_from(weeks: list[dict], plays: list[dict]) -> int:
    """Every scrobble since 2011: listening.json's weeks, the plays in
    `plays` made after the last of them ended, and UNCHARTED. ValueError
    without a record to add to, since the plays alone would be a total of
    a few hundred."""
    if not weeks:
        raise ValueError("listening.json has no weeks to add up")
    end = recorded_until(weeks)
    return UNCHARTED + sum(w["n"] for w in weeks) + sum(1 for x in plays if listenbrainz.played(x) >= end)


def recorded_until(weeks: list[dict]) -> int:
    """The unix time the last week on file ended: weeks run from noon UTC
    on the day they are filed under."""
    last = date.fromisoformat(max(w["d"] for w in weeks))
    handover = date.fromisoformat(listenbrainz.day(listenbrainz.HANDOVER))
    return listenbrainz.HANDOVER + ((last - handover).days + 7) * DAY


def albums_from(plays: list[dict]) -> list[dict]:
    """Every album in `plays`, most played first; of two that tie, the
    one played most recently (`plays` is newest first)."""
    albums: dict[str, dict] = {}
    for x in plays:
        found = listenbrainz.album(x)
        if found is not None:
            albums.setdefault(found["url"], dict(found, plays=0))["plays"] += 1
    return sorted(albums.values(), key=lambda a: -a["plays"])


def crate(ranked: list[dict], limit: int = ALBUM_LIMIT) -> list[dict]:
    """topalbums.json's albums: the first `limit` of `ranked` whose cover
    is there today (listenbrainz.cover asks). One without is left out: the
    crate is made of sleeves."""
    out: list[dict] = []
    for a in ranked:
        img = listenbrainz.cover(a)
        if img:
            out.append({"name": a["name"], "artist": a["artist"], "url": a["url"], "img": img, "plays": a["plays"]})
        if len(out) == limit:
            break
    return out


def reading_entry(title, author, link, img=""):
    """One book in progress as now.json holds it. `img` is the site's
    small copy of its cover (a path refresh_books.reading_cover gives),
    left out when there is none, so Reading Now asks no other site for a
    picture."""
    book = {"title": title, "author": author, "link": link}
    if img:
        book["img"] = img
    return book


def now_with(now, track=None, reading=None, as_of=None, today=None):
    """now.json with a new track (a weekly run, `today` its date) or a new
    reading list (an export, `as_of` the day it was downloaded); the rest
    as it was. readingUpdated dates the list, updated the file."""
    now = dict(now or {})
    out = {
        "track": track if today else now.get("track"),
        "reading": reading if reading is not None else (now.get("reading") or []),
        "updated": today or now.get("updated") or as_of,
    }
    reading_as_of = as_of if reading is not None else now.get("readingUpdated")
    if reading_as_of:
        out["readingUpdated"] = reading_as_of
    return out


def history_with(history, playcount, today, keep=HISTORY_ROWS):
    """History rows with today's count in place of any earlier row for
    today, sorted by date, the latest `keep` kept."""
    rows = [h for h in history if h.get("d") != today]
    rows.append({"d": today, "n": playcount})
    return sorted(rows, key=lambda h: h["d"])[-keep:]


# --- files -------------------------------------------------------------------

def load_json(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def write_json(path, value, **dump):
    path.write_text(json.dumps(value, **dump) + "\n", encoding="utf-8", newline="\n")


def write_reading(reading, as_of):
    """now.json's books in progress, from refresh_books.py --export:
    `reading` is a list of reading_entry() dicts, `as_of` the export's
    date. The track and the file's date stay as the weekly run left
    them."""
    path = DATA / "now.json"
    now = now_with(load_json(path, {}), reading=list(reading)[:READING_LIMIT], as_of=as_of)
    write_json(path, now, indent=2, ensure_ascii=False)
    print(f"reading (as of {as_of}): {[b['title'][:40] for b in now['reading']]}")


def main(argv=None, *, now=None):
    # --help (or a stray flag) must not set off a live fetch and a write.
    sitelib.arg_parser(__doc__).parse_args(argv)
    if not listenbrainz.USER:
        print("::warning::no ListenBrainz account is set; every file stays as it was.")
        return 0

    now = now or int(time.time())
    today = listenbrainz.day(now)
    lately = now - ALBUM_DAYS * DAY
    weeks = load_json(DATA / "listening.json", {}).get("weeks") or []
    try:
        plays = listenbrainz.listens(min([lately] + ([recorded_until(weeks)] if weeks else [])))
        if not plays:
            print("::warning::ListenBrainz has no recent listen; every file stays as it was.")
            return 0
        playcount = total_from(weeks, plays)
    except Exception as e:  # whatever it was, the files are still good
        print(f"::error::the listening figures could not be refreshed ({e}); leaving all files untouched.")
        return 1

    # Only what is new gets today's date: these dates are how a page says
    # how old its figures are.
    track = listenbrainz.track(plays[0])
    write_json(DATA / "lastfm.json",
               {"scrobbles": playcount, "user": listenbrainz.USER, "updated": today}, indent=2)
    write_json(DATA / "now.json", now_with(load_json(DATA / "now.json", {}), track=track, today=today),
               indent=2, ensure_ascii=False)
    history = history_with(load_json(DATA / "lastfm-history.json", []), playcount, today)
    write_json(DATA / "lastfm-history.json", history, separators=(",", ":"))
    print(f"scrobbles: {playcount:,} (history: {len(history)} rows)")
    print(f"recent track: {track}")

    albums = crate(albums_from([x for x in plays if listenbrainz.played(x) >= lately]))
    if len(albums) >= MIN_ALBUMS:
        write_json(DATA / "topalbums.json",
                   {"albums": albums, "period": ALBUM_PERIOD, "updated": today},
                   indent=2, ensure_ascii=False)
        print(f"top albums: {len(albums)}")
    else:
        print(f"top albums: {len(albums)} with a cover so far, under {MIN_ALBUMS}; kept the previous crate")
    return 0


if __name__ == "__main__":
    sys.exit(main())
