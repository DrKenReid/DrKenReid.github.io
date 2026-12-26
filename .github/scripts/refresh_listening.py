#!/usr/bin/env python3
"""Refresh listening.json, in data/: scrobbles per week, since 2011.

The music page draws a listening calendar from it (js/listening.js): one
cell per week, shaded by that week's scrobbles, with the week's most
played artist in the cell's card. The weeks before listenbrainz.HANDOVER
came from Last.fm's weekly charts, whose API closed to free accounts in
December 2026, and are never asked for again: this file is the record of
them. Every week since is counted from my ListenBrainz listens, over the
same Sunday-noon weeks, so the two halves read as one. It runs weekly
from the live-data workflow.

    python .github/scripts/refresh_listening.py                    # the weeks not on file, and the newest two
    python .github/scripts/refresh_listening.py --from 2026-11-29  # every week from that day on, again
    python .github/scripts/refresh_listening.py --dry-run          # fetch and merge, write nothing

--from is for listens that reach ListenBrainz long after they were played,
such as an imported history.

The file (data/schema/listening.schema.json has the full descriptions):

    user        the Last.fm account the first weeks came from
    registered  the day that account opened
    updated     the date of the run that last wrote the file
    weeks       one record per week, oldest first:
        d  the day the week starts (UTC; a week runs from noon on a
           Sunday, as Last.fm's did)
        n  scrobbles that week
        a  the week's most played artist     (left out of a week
        p  that artist's plays                with nothing played)

Incremental. A week on file is kept, so a run counts only the finished
weeks the file does not have and, again, the newest RECENT (2): plays
made offline arrive late. A week still under way is left for the next
run. A normal weekly run is three requests.

The network is in listenbrainz.py; the rules here are pure, so they can
be tested without one: finished_weeks(), week_from(), wanted(), merge(),
lost_history().

What can go wrong, and what happens:

  - There is no ListenBrainz account yet, or it has no listen since
    HANDOVER: a warning, exit status 0, and the file as it was.
  - ListenBrainz does not answer: the file is left as it was and the exit
    status is 1, which the workflow reports. The next run asks for the
    same weeks, since they are still not on file.
  - The weeks before the first listen since HANDOVER get no record. They
    were not silent, they are not known, and the calendar draws the two
    differently.
  - There is no file yet, and the run fetched nothing: it writes one with
    no weeks before it ends, whatever went wrong (main). The page asks
    for the file and the workflow commits it by name, so a run never ends
    without one; from a file with no weeks the page draws nothing.
  - A week comes back with nothing played where the file has plays: the
    file's record is kept (merge). Nothing on file is ever dropped, and
    refresh() checks that with lost_history() before it writes.
  - The file is there but cannot be read: nothing is written, exit 1. A
    person should look before a run starts the history again from empty.
"""
from __future__ import annotations

import json
import os
import sys
import time
from collections import Counter
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import listenbrainz  # noqa: E402
import sitelib  # noqa: E402

ROOT = sitelib.ROOT
LISTENING = ROOT / "data" / "listening.json"

WEEK = 7 * 24 * 3600
RECENT = 2          # the newest finished weeks, counted again on every run


# --- the rules (pure) --------------------------------------------------------

def finished_weeks(first: int, now: int) -> list[int]:
    """When each week starts, oldest first: from the week `first` was
    played in to the last one over by `now`."""
    start = listenbrainz.HANDOVER + (first - listenbrainz.HANDOVER) // WEEK * WEEK
    return list(range(start, now - WEEK + 1, WEEK))


def week_from(plays: list[dict], start: int) -> dict:
    """The record of the week that starts at `start`, from the listens
    `plays` (newest first, any of them outside the week passed over).

    {"d", "n"}, and "a" and "p" when anything was played. When two artists
    tie, the top one is the one played first that week.
    """
    counts = Counter(listenbrainz.artist(x) for x in reversed(plays)
                     if start <= listenbrainz.played(x) < start + WEEK)
    week = {"d": listenbrainz.day(start), "n": sum(counts.values())}
    counts.pop("", None)
    if counts:
        week["a"], week["p"] = counts.most_common(1)[0]
    return week


def wanted(stored: list[dict], weeks: list[int], recent: int = RECENT, again_from: str | None = None) -> list[int]:
    """The weeks to count, oldest first: every one not on file, the
    `recent` newest, and with `again_from` all from that day on."""
    have = {w["d"] for w in stored}
    newest = set(weeks[-recent:]) if recent > 0 else set()
    return [w for w in weeks if listenbrainz.day(w) not in have or w in newest
            or (again_from and listenbrainz.day(w) >= again_from)]


def merge(stored: list[dict], fetched: list[dict]) -> list[dict]:
    """The weeks on file with the fetched ones laid over them, oldest first.

    Pure: no network, no clock, no files. A fetched week replaces the one
    on file for the same day, with one exception: a week that comes back
    with nothing played where the file has plays keeps the file's record.
    An empty answer for a week that had music is a fault upstream far more
    often than a week of scrobbles deleted, and the record cannot be had
    again once ListenBrainz loses it. A week on file is never dropped,
    whether or not this run asked for it.
    """
    weeks = {w["d"]: w for w in stored}
    for w in fetched:
        old = weeks.get(w["d"])
        if old is not None and old.get("n", 0) > 0 and w.get("n", 0) == 0:
            continue
        weeks[w["d"]] = w
    return [weeks[d] for d in sorted(weeks)]


def lost_history(old: list[dict], new: list[dict]) -> list[str]:
    """The weeks on file that the new list drops, or empties of plays.
    merge() is built never to produce one; this is the guard that proves
    it before anything is written."""
    after = {w["d"]: w for w in new}
    out = []
    for w in old:
        now = after.get(w["d"])
        if now is None:
            out.append("%s: gone" % w["d"])
        elif w.get("n", 0) > 0 and now.get("n", 0) == 0:
            out.append("%s: %d scrobbles on file, none now" % (w["d"], w["n"]))
    return out


# --- the file ----------------------------------------------------------------

class Unreadable(RuntimeError):
    """The file is there, but is not the one this script writes."""


def load(path: Path) -> dict:
    """The file as {"user", "weeks", ...}; a file with no weeks when there
    is none yet. Unreadable when it exists and cannot be used: starting
    again from empty would write over whatever history it held."""
    if not path.exists():
        return {"user": listenbrainz.USER, "weeks": []}
    try:
        doc = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        raise Unreadable("%s cannot be read (%s)" % (path.name, e)) from None
    weeks = doc.get("weeks") if isinstance(doc, dict) else None
    if not isinstance(weeks, list) or not all(
            isinstance(w, dict) and isinstance(w.get("d"), str) for w in weeks):
        raise Unreadable("%s is not a listening history: no list of weeks" % path.name)
    return doc


def dumps(doc: dict) -> str:
    """The file's text: the head on the first line, then a week a line,
    so a weekly refresh is a diff of two or three lines."""
    head = {k: doc[k] for k in ("user", "registered", "updated") if doc.get(k)}
    compact = {"ensure_ascii": False, "separators": (",", ":")}
    weeks = ",\n".join(json.dumps(w, **compact) for w in doc["weeks"])
    return json.dumps(head, **compact)[:-1] + ',"weeks":[\n' + weeks + "\n]}\n"


def write(path: Path, doc: dict) -> None:
    """Whole or not at all: the text goes to a file beside it, which then
    takes its place, so a run stopped mid-write leaves the old file."""
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(dumps(doc), encoding="utf-8", newline="\n")
    os.replace(tmp, path)


def main(argv=None, **stand_ins) -> int:
    ap = sitelib.arg_parser(__doc__)
    ap.add_argument("--from", dest="again_from", metavar="YYYY-MM-DD", type=_a_day,
                    help="count every week from this day on again, not only the newest two")
    ap.add_argument("--dry-run", action="store_true", help="fetch and merge, write nothing")
    args = ap.parse_args(argv)
    code = refresh(args, **stand_ins)
    # A run never ends without a file (see "What can go wrong").
    if not args.dry_run and not LISTENING.exists():
        write(LISTENING, {"user": listenbrainz.USER, "weeks": []})
        print("listening: no file yet and nothing fetched; wrote one with no weeks.")
    return code


def _a_day(text: str) -> str:
    return date.fromisoformat(text).isoformat()


def refresh(args, *, now=None) -> int:
    """The run itself: the exit status. `now` (a unix time) stands in for
    the clock in a test."""
    try:
        doc = load(LISTENING)
    except Unreadable as e:
        print("::error::%s; leaving it alone." % e)
        return 1
    if not listenbrainz.USER:
        print("::warning::no ListenBrainz account is set; leaving listening.json as it was.")
        return 0
    now = now or int(time.time())
    on_file = list(doc["weeks"])
    try:
        first = listenbrainz.first_listen(listenbrainz.HANDOVER)
        if first is None:
            print("::warning::ListenBrainz has no listen since %s; leaving listening.json as it was."
                  % listenbrainz.day(listenbrainz.HANDOVER))
            return 0
        todo = wanted(on_file, finished_weeks(listenbrainz.played(first), now), again_from=args.again_from)
        if not todo:
            print("listening: the first week on ListenBrainz is still under way; nothing to add yet.")
            return 0
        plays = listenbrainz.listens(todo[0], todo[-1] + WEEK)
    except Exception as e:  # whatever it was, the file is still good
        print("::error::ListenBrainz did not answer (%s); leaving listening.json alone." % e)
        return 1

    weeks = merge(on_file, [week_from(plays, start) for start in todo])
    lost = lost_history(on_file, weeks)
    if lost:
        print("::error::refusing to write: the merge would lose %d week(s) on file: %s"
              % (len(lost), "; ".join(lost[:5])))
        return 1
    # With nothing new, the file and its date stay as they are.
    if weeks != on_file and not args.dry_run:
        write(LISTENING, {"user": doc.get("user") or listenbrainz.USER, "registered": doc.get("registered"),
                          "updated": listenbrainz.day(now), "weeks": weeks})
    print("listening: %d weeks on file, %s scrobbles (%d counted this run)%s"
          % (len(weeks), format(sum(w["n"] for w in weeks), ","), len(todo),
             " [dry run: nothing written]" if args.dry_run else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
