#!/usr/bin/env python3
"""ListenBrainz: the one place the site's scripts ask for my plays.

refresh_listening.py (the weekly history) and refresh_now.py (the total,
the latest track, the top albums) both read from here. It takes over from
Last.fm, whose API gives this data to paying accounts only since December
2026; the figures up to HANDOVER are Last.fm's and are never asked for
again.

    python .github/scripts/listenbrainz.py            # what the account holds, read only
    python .github/scripts/listenbrainz.py --user X   # the same for any public account

ListenBrainz answers without a key or a login, since every listen is
public, and asks for no more than a request a second (DELAY). It gives a
page of PAGE listens, newest first, so a weekly run is two or three
requests. The User-Agent says only what kind of client is asking.

Everything is worked out from the listens themselves. ListenBrainz has
ready-made statistics too, but they are recalculated on its own schedule
and go missing when that falls behind.

The network is get(), and head() for a cover; ask() adds the waiting and
the second attempts, listens() and first_listen() the paging. The
functions below them are pure and take one listen as the API gives it.
"""
from __future__ import annotations

import http.client
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sitelib  # noqa: E402

# The ListenBrainz account the site reads. Empty means there is none yet:
# the weekly scripts then warn and leave every file as it is.
USER = "Drkenreid"

API = "https://api.listenbrainz.org/1/"
SITE = "https://listenbrainz.org/"
COVERS = "https://coverartarchive.org/"
UA = "site-data-refresh/1.0"

# Last.fm's last complete chart week ended here: noon UTC on a Sunday, as
# all its weeks do. Plays before it are Last.fm's record, plays from it on
# are ListenBrainz's.
HANDOVER = int(datetime(2026, 11, 29, 12, tzinfo=timezone.utc).timestamp())

PAGE = 1000       # listens in one answer, the most the API gives
MAX_PAGES = 10    # pages one walk may read, so a wrong date cannot walk a whole history
DELAY = 1.0       # seconds before every request
TRIES = 3         # attempts at one request
BACKOFF = 5.0     # seconds before the second attempt, twice that before the third
MAX_WAIT = 60.0   # the longest it waits when told to slow down


# --- the network -----------------------------------------------------------

def get(path: str, **params) -> dict:
    """One API call, as parsed JSON."""
    url = API + path + ("?" + urllib.parse.urlencode(params) if params else "")
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read())


def head(url: str) -> int:
    """The status `url` answers with, redirects followed."""
    req = urllib.request.Request(url, headers={"User-Agent": UA}, method="HEAD")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code


def cover(album: dict) -> str:
    """The address of an album's cover that is there today, or "".

    ListenBrainz remembers the picture it matched, and the archive drops
    pictures: three of the first 24 addresses tried were a 404. The archive's
    own choice for the album is asked for then. A cover it could not say
    anything about (a timeout, a 503) is taken to be there.
    """
    choices = [album["img"]]
    if album.get("group"):
        choices.append("%srelease-group/%s/front-250" % (COVERS, album["group"]))
    for url in choices:
        try:
            if head(url) not in (400, 404, 410):
                return url
        except (OSError, http.client.HTTPException):
            return url
    return ""


def _wait_for(err: Exception, attempt: int) -> float:
    """Seconds before asking again: what a 429 says, else BACKOFF."""
    if isinstance(err, urllib.error.HTTPError) and err.code == 429:
        try:
            return min(MAX_WAIT, max(DELAY, float(err.headers.get("X-RateLimit-Reset-In"))))
        except (AttributeError, TypeError, ValueError):
            pass
    return BACKOFF * (attempt + 1)


def ask(path: str, **params) -> dict:
    """get(), a second after whatever came before it, tried TRIES times.

    A status that asking again cannot change (400, 404: a name or a time
    ListenBrainz does not know) is raised at once.
    """
    err: Exception = RuntimeError("not asked")
    for attempt in range(TRIES):
        time.sleep(DELAY if attempt == 0 else _wait_for(err, attempt - 1))
        try:
            return get(path, **params)
        except urllib.error.HTTPError as e:
            err = e
            if 400 <= e.code < 500 and e.code != 429:
                raise
        except (OSError, ValueError, http.client.HTTPException) as e:
            err = e  # URLError and timeouts are OSErrors; a page that is not JSON is a ValueError
    raise err


def _page(user: str, **params) -> list[dict]:
    body = ask("user/%s/listens" % urllib.parse.quote(user, safe=""), **params).get("payload")
    if not isinstance(body, dict) or not isinstance(body.get("listens"), list):
        raise ValueError("no listens in the answer")
    return body["listens"]


def listens(since: int, until: int | None = None, user: str | None = None) -> list[dict]:
    """Every listen from `since` up to, not including, `until` (now, when
    left out), newest first."""
    out: list[dict] = []
    top = until or int(time.time()) + 60
    for _ in range(MAX_PAGES):
        page = _page(user or USER, max_ts=top, count=PAGE)
        out += [x for x in page if since <= played(x) < top]
        if not page or played(page[-1]) < since:
            return out
        top = played(page[-1])
    raise RuntimeError("more than %d listens since %s; not walking further"
                       % (PAGE * MAX_PAGES, day(since)))


def first_listen(since: int, user: str | None = None) -> dict | None:
    """The earliest listen at or after `since`, or None."""
    page = _page(user or USER, min_ts=since - 1, count=1)
    return page[-1] if page else None


# --- one listen (pure) -------------------------------------------------------

def day(ts: int) -> str:
    """A unix time as its UTC date, 'YYYY-MM-DD'."""
    return datetime.fromtimestamp(int(ts), timezone.utc).date().isoformat()


def played(listen: dict) -> int:
    """When it was played, a unix time."""
    return int(listen["listened_at"])


def _meta(listen: dict) -> dict:
    return listen.get("track_metadata") or {}


def _match(listen: dict) -> dict:
    """What ListenBrainz matched the listen to in MusicBrainz; {} for none."""
    return _meta(listen).get("mbid_mapping") or {}


def artist(listen: dict) -> str:
    """The artist a play counts towards: the first one credited when the
    listen is matched, so "X feat. Y" is a play of X, as on Last.fm."""
    credited = _match(listen).get("artists") or []
    if credited and credited[0].get("artist_credit_name"):
        return credited[0]["artist_credit_name"]
    return _meta(listen).get("artist_name") or ""


def track(listen: dict) -> dict:
    """The listen as now.json holds a track. A track ListenBrainz could
    not match has no page of its own, and an empty url."""
    recording = _match(listen).get("recording_mbid")
    return {
        "name": _meta(listen).get("track_name") or "",
        "artist": _meta(listen).get("artist_name") or "",
        "url": SITE + "track/%s/" % recording if recording else "",
        "nowPlaying": False,
    }


def album(listen: dict) -> dict | None:
    """The album a play counts towards, as {"group", "name", "artist",
    "url", "img"}, or None for one with no album or no cover. Editions of
    an album share a release group, so they count as the one album; one
    with no group ("") goes by its url."""
    match, name = _match(listen), _meta(listen).get("release_name") or ""
    release, picture = match.get("caa_release_mbid"), match.get("caa_id")
    if not (name and release and picture):
        return None
    group = match.get("release_group_mbid") or ""
    return {
        "group": group,
        "name": name,
        "artist": artist(listen),
        "url": SITE + ("album/%s/" % group if group else "release/%s/" % release),
        "img": "%srelease/%s/%s-250.jpg" % (COVERS, release, picture),
    }


def main(argv=None) -> int:
    ap = sitelib.arg_parser(__doc__)
    ap.add_argument("--user", default=USER, help="the account to look at (default: the site's)")
    args = ap.parse_args(argv)
    if not args.user:
        print("No account set (USER) and none given with --user.")
        return 1
    try:
        total = int(ask("user/%s/listen-count" % urllib.parse.quote(args.user, safe=""))["payload"]["count"])
        latest = _page(args.user, count=1)
        first = first_listen(HANDOVER, args.user)
    except Exception as e:
        print("ListenBrainz did not answer for %s (%s)" % (args.user, e))
        return 1
    print("%s: %s listens" % (args.user, format(total, ",")))
    if latest:
        t = track(latest[0])
        print("latest: %s by %s, %s" % (t["name"], t["artist"], day(played(latest[0]))))
    print("first since Last.fm's last week (%s): %s"
          % (day(HANDOVER), day(played(first)) if first else "none yet"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
