"""The listening files: what ListenBrainz's answers become, and that no
week is ever lost.

listening.json, in data/, holds a record a week since 2011. The weeks
before listenbrainz.HANDOVER are Last.fm's and cannot be had again, so
the file is the record of them; the weeks since are counted from
ListenBrainz's listens. These cases pin what the docstrings of
.github/scripts/listenbrainz.py, refresh_listening.py and refresh_now.py
promise: Last.fm's weeks are never touched, a run that could fetch nothing
writes nothing, an empty answer never replaces a week that had plays, and
the total carries on from Last.fm's without counting a play twice.

No test touches the network or waits. FakeListenBrainz stands in for the
one function that does (listenbrainz.get), answering as the API does: a
page at a time, newest first, `max_ts` and `min_ts` not included.

Run from the repo root:
    python -m unittest tests.test_refresh_listening -v
"""

import contextlib
import io
import json
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / ".github" / "scripts"))
import listenbrainz as lb  # noqa: E402
import refresh_listening as rl  # noqa: E402
import refresh_now as rn  # noqa: E402
import validate_data  # noqa: E402

FIXTURE = ROOT / "tests" / "fixtures" / "listening.json"
DAY = 24 * 3600
WEEK = 7 * DAY
START = lb.HANDOVER                      # the first week that is ListenBrainz's
NOW = START + 3 * WEEK + 2 * DAY         # three finished weeks, and two days of the fourth

LASTFM = [{"d": "2026-11-15", "n": 74, "a": "Edgars", "p": 10}, {"d": "2026-11-22", "n": 4, "a": "K/DA", "p": 1}]


def listen(at, artist="Artist", track="Track", album="", matched=True):
    """A listen as the API gives it. `album` names one with a cover."""
    meta = {"artist_name": artist, "track_name": track, "additional_info": {}}
    if album:
        meta["release_name"] = album
    if matched:
        meta["mbid_mapping"] = {"recording_mbid": "rec-" + track, "artists": [{"artist_credit_name": artist}]}
        if album:
            meta["mbid_mapping"].update(caa_id=7, caa_release_mbid="rel-" + album, release_group_mbid="grp-" + album)
    return {"listened_at": at, "track_metadata": meta}


class FakeListenBrainz:
    """listenbrainz.get with no network: get(path, **params)."""

    def __init__(self, listens=(), fail=None):
        self.listens = sorted(listens, key=lb.played, reverse=True)
        self.fail = fail
        self.calls = []

    def __call__(self, path, **params):
        self.calls.append(params)
        if self.fail:
            raise self.fail
        count = params.get("count", 25)
        if "min_ts" in params:  # the first ones after it, still newest first
            found = [x for x in self.listens if lb.played(x) > params["min_ts"]][-count:]
        else:
            found = [x for x in self.listens if lb.played(x) < params["max_ts"]][:count]
        return {"payload": {"count": len(found), "listens": found, "user_id": "someone"}}


def http_error(status, headers=None):
    return urllib.error.HTTPError("https://example.invalid/", status, "nope", headers or {}, io.BytesIO(b"{}"))


@contextlib.contextmanager
def answering(fake, user="someone"):
    """The account set, `fake` for the network, and no waiting. Yields the
    list of pauses it would have made."""
    pauses = []
    with mock.patch.object(lb, "get", fake), mock.patch.object(lb, "head", lambda url: 200), mock.patch.object(lb, "USER", user), \
            mock.patch.object(lb.time, "sleep", pauses.append):
        yield pauses


class Asking(unittest.TestCase):
    """ask(): the waiting, the second attempts, and what no retry can cure."""

    def run_ask(self, answers):
        answers = list(answers)

        def get(path, **params):
            a = answers.pop(0)
            if isinstance(a, BaseException):
                raise a
            return a
        with answering(get) as pauses:
            try:
                return lb.ask("x"), pauses, answers
            except Exception as e:
                return e, pauses, answers

    def test_every_request_waits_its_second(self):
        self.assertEqual(self.run_ask([{"ok": 1}]), ({"ok": 1}, [lb.DELAY], []))

    def test_a_passing_fault_is_asked_again_after_a_longer_pause(self):
        got, pauses, _ = self.run_ask([urllib.error.URLError("reset"), json.JSONDecodeError("no", "<html>", 0), {"ok": 1}])
        self.assertEqual((got, pauses), ({"ok": 1}, [lb.DELAY, lb.BACKOFF, lb.BACKOFF * 2]))

    def test_told_to_slow_down_it_waits_as_long_as_it_is_told(self):
        for says, waits in (("8", 8.0), ("9999", lb.MAX_WAIT), ("0", lb.DELAY), ("soon", lb.BACKOFF)):
            got, pauses, _ = self.run_ask([http_error(429, {"X-RateLimit-Reset-In": says}), {"ok": 1}])
            self.assertEqual((got, pauses[1]), ({"ok": 1}, waits))

    def test_the_last_error_is_raised_after_every_attempt(self):
        got, _, left = self.run_ask([http_error(503) for _ in range(lb.TRIES)] + [{"ok": 1}])
        self.assertEqual((got.code, len(left)), (503, 1))

    def test_an_unknown_account_is_not_asked_for_twice(self):
        got, _, left = self.run_ask([http_error(404), {"ok": 1}])
        self.assertEqual((got.code, len(left)), (404, 1))


class Paging(unittest.TestCase):
    def test_a_walk_reads_page_after_page_and_stops_at_the_day_asked_for(self):
        fake = FakeListenBrainz([listen(START + i * 60) for i in range(-50, 200)])
        with mock.patch.object(lb, "PAGE", 30), answering(fake):
            got = lb.listens(START, START + 100 * 60)
        self.assertEqual([lb.played(x) for x in got], [START + i * 60 for i in range(99, -1, -1)])
        self.assertEqual(len(fake.calls), 4)

    def test_an_account_younger_than_the_day_asked_for(self):
        with answering(FakeListenBrainz([listen(START + 60)])):
            self.assertEqual(len(lb.listens(START - WEEK, NOW)), 1)
        with answering(FakeListenBrainz()):
            self.assertEqual(lb.listens(START, NOW), [])

    def test_a_walk_too_long_to_be_meant_is_given_up(self):
        fake = FakeListenBrainz([listen(START + i) for i in range(100)])
        with mock.patch.object(lb, "PAGE", 2), answering(fake), self.assertRaises(RuntimeError):
            lb.listens(START, NOW)
        self.assertEqual(len(fake.calls), lb.MAX_PAGES)

    def test_the_first_listen_since_a_moment_includes_the_moment(self):
        with answering(FakeListenBrainz([listen(START - 1), listen(START), listen(START + 9)])):
            self.assertEqual(lb.played(lb.first_listen(START)), START)
            self.assertIsNone(lb.first_listen(START + 10))

    def test_an_answer_with_no_listens_in_it_is_a_failure(self):
        with answering(lambda path, **params: {"error": "?"}), self.assertRaises(ValueError):
            lb.listens(START, NOW)


class OneListen(unittest.TestCase):
    def test_a_matched_play_counts_for_the_first_artist_credited(self):
        x = listen(1, "X feat. Y", "Song")
        x["track_metadata"]["mbid_mapping"]["artists"] = [{"artist_credit_name": "X"}, {"artist_credit_name": "Y"}]
        self.assertEqual(lb.artist(x), "X")
        self.assertEqual(lb.track(x), {"name": "Song", "artist": "X feat. Y",
                                       "url": "https://listenbrainz.org/track/rec-Song/", "nowPlaying": False})

    def test_a_play_with_no_match_keeps_the_names_it_came_with(self):
        for mapping in ({}, None):
            x = listen(1, "Someone", "Song", "Album", matched=False)
            x["track_metadata"]["mbid_mapping"] = mapping
            self.assertEqual((lb.artist(x), lb.track(x)["url"], lb.album(x)), ("Someone", "", None))

    def test_an_album_has_a_page_and_a_cover(self):
        self.assertEqual(lb.album(listen(1, "A", "T", "Al")), {
            "group": "grp-Al", "name": "Al", "artist": "A", "url": "https://listenbrainz.org/album/grp-Al/",
            "img": "https://coverartarchive.org/release/rel-Al/7-250.jpg"})


class Covers(unittest.TestCase):
    """The crate holds only covers that answer."""

    ALBUM = dict(lb.album(listen(1, "A", "T", "Al")), plays=3)
    FRONT = "https://coverartarchive.org/release-group/grp-Al/front-250"

    def cover(self, statuses, album=ALBUM):
        def head(url):
            got = statuses[url]
            if isinstance(got, Exception):
                raise got
            return got
        with mock.patch.object(lb, "head", head):
            return lb.cover(album)

    def test_the_matched_picture_then_the_archives_own_choice_then_none(self):
        img = self.ALBUM["img"]
        self.assertEqual(self.cover({img: 200}), img)
        self.assertEqual(self.cover({img: 404, self.FRONT: 200}), self.FRONT)
        self.assertEqual(self.cover({img: 404, self.FRONT: 404}), "")
        self.assertEqual(self.cover({img: 404}, dict(self.ALBUM, group="")), "")

    def test_an_archive_that_is_down_costs_no_sleeve(self):
        img = self.ALBUM["img"]
        self.assertEqual(self.cover({img: 503}), img)
        self.assertEqual(self.cover({img: TimeoutError("slow")}), img)

    def test_the_next_album_takes_a_missing_ones_place(self):
        ranked = [dict(self.ALBUM, name=n, img=n) for n in "abcd"]
        with mock.patch.object(lb, "cover", lambda a: "" if a["name"] == "b" else a["img"]):
            self.assertEqual([a["name"] for a in rn.crate(ranked, 2)], ["a", "c"])


class Weeks(unittest.TestCase):
    def test_the_weeks_carry_on_from_lastfms(self):
        self.assertEqual(lb.day(START), "2026-11-29")
        self.assertEqual([lb.day(w) for w in rl.finished_weeks(START + 5, NOW)],
                         ["2026-11-29", "2026-12-06", "2026-12-13"])

    def test_weeks_before_the_first_listen_and_the_one_under_way_are_left_out(self):
        self.assertEqual([lb.day(w) for w in rl.finished_weeks(START + WEEK + DAY, NOW)], ["2026-12-06", "2026-12-13"])
        self.assertEqual(rl.finished_weeks(NOW, NOW), [])
        self.assertEqual(rl.finished_weeks(START, START + WEEK), [START])  # over to the second

    def test_a_week_runs_from_noon_to_noon(self):
        plays = [listen(START + WEEK), listen(START + WEEK - 1), listen(START), listen(START - 1)]
        self.assertEqual(rl.week_from(plays, START), {"d": "2026-11-29", "n": 2, "a": "Artist", "p": 2})

    def test_a_tie_goes_to_the_artist_played_first(self):
        plays = [listen(START + 4, "B"), listen(START + 3, "A"), listen(START + 2, "A"), listen(START + 1, "B")]
        self.assertEqual(rl.week_from(plays, START), {"d": "2026-11-29", "n": 4, "a": "B", "p": 2})

    def test_a_week_with_nothing_played_has_no_artist(self):
        self.assertEqual(rl.week_from([], START), {"d": "2026-11-29", "n": 0})
        self.assertEqual(rl.week_from([listen(START, "", matched=False)], START), {"d": "2026-11-29", "n": 1})

    def test_what_is_counted_again(self):
        weeks = [START + i * WEEK for i in range(5)]
        stored = [{"d": lb.day(w), "n": 1} for w in weeks]
        self.assertEqual(rl.wanted([], weeks), weeks)
        self.assertEqual(rl.wanted(stored, weeks), weeks[-2:])
        self.assertEqual(rl.wanted(stored[:1] + stored[2:], weeks), [weeks[1]] + weeks[-2:])
        self.assertEqual(rl.wanted(stored, weeks, again_from=lb.day(weeks[1])), weeks[1:])


class Merge(unittest.TestCase):
    def test_fetched_weeks_are_laid_over_the_file_oldest_first(self):
        old = [{"d": "2020-01-05", "n": 10, "a": "A", "p": 4}, {"d": "2020-01-19", "n": 3, "a": "B", "p": 3}]
        new = [{"d": "2020-01-19", "n": 8, "a": "C", "p": 5}, {"d": "2020-01-12", "n": 0}]
        self.assertEqual(rl.merge(old, new), [
            {"d": "2020-01-05", "n": 10, "a": "A", "p": 4},
            {"d": "2020-01-12", "n": 0},
            {"d": "2020-01-19", "n": 8, "a": "C", "p": 5}])
        self.assertEqual(rl.lost_history(old, rl.merge(old, new)), [])

    def test_an_empty_answer_never_replaces_a_week_that_had_plays(self):
        old = [{"d": "2020-01-05", "n": 10, "a": "A", "p": 4}]
        self.assertEqual(rl.merge(old, [{"d": "2020-01-05", "n": 0}]), old)
        # A lower count is a correction (a duplicate removed) and is taken.
        self.assertEqual(rl.merge(old, [{"d": "2020-01-05", "n": 9, "a": "A", "p": 4}])[0]["n"], 9)

    def test_a_week_not_asked_for_stays(self):
        old = [{"d": "2019-12-29", "n": 2, "a": "A", "p": 2}]
        self.assertEqual(rl.merge(old, [{"d": "2020-01-05", "n": 1, "a": "B", "p": 1}])[0], old[0])

    def test_the_guard_names_a_dropped_week_and_an_emptied_one(self):
        old = [{"d": "2020-01-05", "n": 10, "a": "A", "p": 4}, {"d": "2020-01-12", "n": 6, "a": "A", "p": 2},
               {"d": "2020-01-19", "n": 0}]
        lost = rl.lost_history(old, [{"d": "2020-01-12", "n": 0}, {"d": "2020-01-19", "n": 0}])
        self.assertEqual(len(lost), 2)
        self.assertIn("2020-01-05", lost[0])
        self.assertIn("2020-01-12", lost[1])


class History(unittest.TestCase):
    """refresh_listening.main(), with the file in a temporary folder."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "listening.json"
        self.path.write_text(rl.dumps({"user": "last", "registered": "2011-03-10", "updated": "2026-11-30",
                                       "weeks": LASTFM}), encoding="utf-8")
        self.before = self.path.read_bytes()
        self.plays = [listen(START + DAY, "A"), listen(START + DAY + 1, "A"), listen(START + 2 * WEEK, "B"),
                      listen(NOW - 5, "C")]

    def run_main(self, *args, fake=None, user="someone", now=NOW):
        self.fake = fake or FakeListenBrainz(self.plays)
        out = io.StringIO()
        with mock.patch.object(rl, "LISTENING", self.path), answering(self.fake, user), contextlib.redirect_stdout(out):
            code = rl.main(list(args), now=now)
        return code, out.getvalue()

    def weeks(self):
        return json.loads(self.path.read_text(encoding="utf-8"))["weeks"]

    def test_the_new_weeks_join_the_old(self):
        code, out = self.run_main()
        self.assertEqual(code, 0, out)
        self.assertEqual(self.weeks(), LASTFM + [
            {"d": "2026-11-29", "n": 2, "a": "A", "p": 2}, {"d": "2026-12-06", "n": 0},
            {"d": "2026-12-13", "n": 1, "a": "B", "p": 1}])
        doc = json.loads(self.path.read_text(encoding="utf-8"))
        self.assertEqual((doc["user"], doc["registered"], doc["updated"]), ("last", "2011-03-10", lb.day(NOW)))
        self.assertEqual(validate_data.validate_file(self.path), [])
        self.assertNotIn(b"\r", self.path.read_bytes())

    def test_lastfms_weeks_are_never_counted_again(self):
        # An imported history can hold those weeks too, with other counts.
        old = [listen(START - DAY - i, "Other") for i in range(50)]
        self.run_main("--from", "2011-01-01", fake=FakeListenBrainz(old + self.plays))
        self.assertEqual(self.weeks()[:2], LASTFM)

    def test_weeks_before_the_first_listen_are_unknown_not_silent(self):
        self.run_main(fake=FakeListenBrainz([listen(START + 2 * WEEK + 5)]))
        self.assertEqual([w["d"] for w in self.weeks()], ["2026-11-15", "2026-11-22", "2026-12-13"])

    def test_a_late_import_fills_them_and_a_week_it_completes(self):
        self.run_main(fake=FakeListenBrainz([listen(START + 2 * WEEK + 5)]))
        later = NOW + 5 * WEEK
        everything = [listen(START + i * 3600) for i in range(24 * 7 * 8)]
        self.run_main(fake=FakeListenBrainz(everything), now=later)
        self.assertEqual({w["d"]: w["n"] for w in self.weeks()}["2026-12-13"], 1)  # on file, so kept
        self.run_main("--from", "2026-11-29", fake=FakeListenBrainz(everything), now=later)
        self.assertEqual([w["n"] for w in self.weeks()[2:]], [168] * 8)

    def test_a_run_that_changes_nothing_leaves_the_file_and_its_date(self):
        self.run_main()
        after = self.path.read_bytes()
        code, _ = self.run_main(now=NOW + DAY)
        self.assertEqual((code, self.path.read_bytes()), (0, after))
        self.assertEqual(len(self.fake.calls), 2)

    def test_the_file_is_left_as_it_was(self):
        for case, kwargs, code, says in (
                ("no account", {"user": ""}, 0, "::warning::no ListenBrainz account"),
                ("no listen yet", {"fake": FakeListenBrainz()}, 0, "::warning::ListenBrainz has no listen"),
                ("only older listens", {"fake": FakeListenBrainz([listen(START - 1)])}, 0, "::warning::"),
                ("the first week under way", {"fake": FakeListenBrainz([listen(NOW - 5)])}, 0, "still under way"),
                ("no answer", {"fake": FakeListenBrainz(fail=urllib.error.URLError("timed out"))}, 1, "::error::"),
                ("no such account", {"fake": FakeListenBrainz(fail=http_error(404))}, 1, "::error::"),
                ("a dry run", {}, 0, "nothing written")):
            with self.subTest(case):
                got, out = self.run_main(*(["--dry-run"] if case == "a dry run" else []), **kwargs)
                self.assertEqual(got, code)
                self.assertIn(says, out)
                self.assertEqual(self.path.read_bytes(), self.before)

    def test_a_recent_week_that_comes_back_empty_keeps_its_plays(self):
        self.run_main()
        self.run_main(fake=FakeListenBrainz([listen(START + DAY, "A"), listen(NOW - 5)]))
        self.assertEqual(self.weeks()[-1], {"d": "2026-12-13", "n": 1, "a": "B", "p": 1})

    def test_with_no_file_a_run_leaves_one_with_no_weeks(self):
        self.path.unlink()
        code, out = self.run_main(fake=FakeListenBrainz(fail=urllib.error.URLError("down")))
        self.assertEqual((code, self.weeks()), (1, []))
        self.assertIn("wrote one with no weeks", out)
        self.assertEqual(validate_data.validate_file(self.path), [])

    def test_a_file_that_cannot_be_read_is_left_alone(self):
        for text in ("{not json", '{"weeks": "none"}', "[]"):
            self.path.write_text(text, encoding="utf-8")
            code, out = self.run_main()
            self.assertEqual((code, self.fake.calls), (1, []))
            self.assertIn("leaving it alone", out)
            self.assertEqual(self.path.read_text(encoding="utf-8"), text)


class TheWeeklyFigures(unittest.TestCase):
    """refresh_now.main(): the scrobble count, the last track, the albums."""

    FILES = {"lastfm.json": {"scrobbles": 138, "user": "last", "updated": "2026-11-30"},
             "now.json": {"track": {"name": "Old", "artist": "A", "url": "", "nowPlaying": False},
                          "reading": [], "updated": "2026-11-30"},
             "topalbums.json": {"albums": [], "period": "3month", "updated": "2026-11-30"},
             "lastfm-history.json": [{"d": "2026-11-30", "n": 138}],
             "listening.json": {"user": "last", "weeks": LASTFM}}

    def run_now(self, fake, user="someone", **changed):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        data = Path(tmp.name)
        for name, value in dict(self.FILES, **{k + ".json": v for k, v in changed.items()}).items():
            (data / name).write_text(json.dumps(value), encoding="utf-8")
        out = io.StringIO()
        with mock.patch.object(rn, "DATA", data), answering(fake, user), contextlib.redirect_stdout(out):
            code = rn.main([], now=NOW)
        files = {n: json.loads((data / n).read_text(encoding="utf-8")) for n in self.FILES}
        for name in files:
            self.assertEqual(validate_data.validate_file(data / name), [])
        return code, out.getvalue(), files

    def test_the_count_carries_on_from_lastfms(self):
        code, out, files = self.run_now(FakeListenBrainz([listen(START + i) for i in range(5)]))
        self.assertEqual(code, 0, out)
        self.assertEqual(files["lastfm.json"], {"scrobbles": 74 + 4 + rn.UNCHARTED + 5, "user": "someone",
                                                "updated": lb.day(NOW)})
        self.assertEqual(files["lastfm-history.json"][-1], {"d": lb.day(NOW), "n": 143})

    def test_no_play_is_counted_twice(self):
        # Three before the handover (an import), two in a week on file, one since.
        plays = [listen(START - i) for i in (1, 2, 3)] + [listen(START + 1), listen(START + 2), listen(START + WEEK)]
        weeks = LASTFM + [{"d": "2026-11-29", "n": 2, "a": "Artist", "p": 2}]
        _, _, files = self.run_now(FakeListenBrainz(plays), listening={"user": "last", "weeks": weeks})
        self.assertEqual(files["lastfm.json"]["scrobbles"], 74 + 4 + rn.UNCHARTED + 2 + 1)

    def test_the_count_on_the_day_lastfm_closed(self):
        # The real file: its Last.fm weeks and UNCHARTED are the total Last.fm gave.
        weeks = [w for w in json.loads((ROOT / "data" / "listening.json").read_text(encoding="utf-8"))["weeks"]
                 if w["d"] < lb.day(START)]
        self.assertEqual(rn.total_from(weeks, []), 50305)

    def test_the_latest_track_is_the_newest_play(self):
        _, _, files = self.run_now(FakeListenBrainz([listen(START, "A", "Old"), listen(NOW - 5, "B", "New")]))
        self.assertEqual((files["now.json"]["track"]["name"], files["now.json"]["updated"]), ("New", lb.day(NOW)))

    def test_albums_are_ranked_by_plays_over_three_months(self):
        plays = [listen(NOW - 10 * i - j, "A", "T", "Album %02d" % i) for i in range(1, 15) for j in range(i % 5 + 1)]
        plays += [listen(NOW - rn.ALBUM_DAYS * DAY - 5 - j, "A", "T", "Long ago") for j in range(40)]
        plays += [listen(NOW - 5 - j, "A", "No cover", "") for j in range(9)]
        _, _, files = self.run_now(FakeListenBrainz(plays))
        got = files["topalbums.json"]
        self.assertEqual([(a["name"], a["plays"]) for a in got["albums"][:3]],
                         [("Album 04", 5), ("Album 09", 5), ("Album 14", 5)])
        self.assertEqual((len(got["albums"]), got["updated"]), (14, lb.day(NOW)))

    def test_too_few_albums_keep_the_old_crate_and_its_date(self):
        plays = [listen(NOW - i, "A", "T", "Album %d" % i) for i in range(1, rn.MIN_ALBUMS)]
        code, out, files = self.run_now(FakeListenBrainz(plays))
        self.assertEqual((code, files["topalbums.json"]), (0, self.FILES["topalbums.json"]))
        self.assertIn("kept the previous crate", out)

    def test_every_file_and_its_date_stay_as_they_were(self):
        for case, fake, user, code in (
                ("no account", FakeListenBrainz([listen(START)]), "", 0),
                ("nothing played", FakeListenBrainz(), "someone", 0),
                ("no answer", FakeListenBrainz(fail=urllib.error.URLError("timed out")), "someone", 1)):
            with self.subTest(case):
                got, out, files = self.run_now(fake, user)
                self.assertEqual((got, files), (code, self.FILES))
                self.assertIn("::error::" if code else "::warning::", out)

    def test_without_the_weekly_record_there_is_no_total_to_give(self):
        code, _, files = self.run_now(FakeListenBrainz([listen(START)]), listening={"user": "", "weeks": []})
        self.assertEqual((code, files["lastfm.json"]), (1, self.FILES["lastfm.json"]))


class Fixture(unittest.TestCase):
    """tests/fixtures/listening.json, the made-up history the page's own
    tests draw (tests/js/listening.test.js), and the file itself."""

    def test_the_fixture_matches_the_schema(self):
        self.assertEqual(validate_data.validate_file(FIXTURE), [])

    def test_the_file_on_disk_matches_the_schema(self):
        if rl.LISTENING.exists():
            self.assertEqual(validate_data.validate_file(rl.LISTENING), [])

    def test_the_validator_passes_over_the_file_until_it_is_written(self):
        # Its first run writes it, so a checkout may not have one; any
        # other missing file is still the fault it always was.
        with tempfile.TemporaryDirectory() as tmp:
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                code = validate_data.main([str(Path(tmp) / "listening.json")])
            self.assertEqual(code, 0)
            self.assertIn("not written yet", out.getvalue())
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(validate_data.main([str(Path(tmp) / "lastfm.json")]), 2)
            # There and wrong, it fails like any other.
            (Path(tmp) / "listening.json").write_text('{"weeks": [{"d": "soon"}]}', encoding="utf-8")
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(validate_data.main([str(Path(tmp) / "listening.json")]), 1)


if __name__ == "__main__":
    unittest.main()
