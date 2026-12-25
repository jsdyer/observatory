"""Offline checks for the public snapshot boundary and independent source failure."""

import contextlib
import io
import json
import sys
import tempfile
import unittest
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import collect as c

NOW = c.moment("2026-12-27T10:00:00Z")
START = "2026-12-25"
CHECKED = "2026-12-25T08:00:00Z"


class CollectorTests(unittest.TestCase):
    def test_workflow_identifies_watchdog_and_checks_complete_window(self):
        run = dict(
            id=123,
            created_at=CHECKED,
            run_started_at=CHECKED,
            updated_at="2026-12-25T08:03:05Z",
            head_branch="main",
            status="completed",
            conclusion="success",
            event="workflow_dispatch",
            actor={"login": "jsdyer-coolcode-watchdog[bot]"},
            run_attempt=2,
            head_commit="secret",
        )
        options = dict(workflowDays=7, monitorMinute=37)

        def fetch(url):
            self.assertIn("service-monitor.yml/runs?", url)
            return dict(total_count=1, workflow_runs=[run])

        result = c.workflow("monitor", NOW, options, fetch)
        self.assertEqual(result["minute"], 37)
        self.assertEqual(result["runs"][0]["seconds"], 185)
        self.assertEqual(result["runs"][0]["trigger"], "watchdog")
        self.assertNotIn("secret", json.dumps(result))
        run.update(actor={"login": "person"}, status="in_progress", conclusion=None)
        current = c.workflow("monitor", NOW, options, fetch)["runs"][0]
        self.assertEqual(current["trigger"], "manual")
        self.assertIsNone(current["seconds"])
        run["created_at"] = "2026-12-10T00:00:01Z"
        with self.assertRaises(ValueError):
            c.workflow("monitor", NOW, options, fetch)
        with self.assertRaises(ValueError):
            c.workflow("monitor", NOW, options, lambda url: dict(total_count=120, workflow_runs=[run]))

    def test_baseline_and_fingerprints(self):
        probes = [dict(label="Measured", value=CHECKED, count=22), dict(label="Counter", value="new")]
        tool = dict(id="sample", title="Example", data_info={"probes": probes})
        first = c.catalogue_items([tool])
        self.assertEqual(first[0]["date"], START)
        probes.reverse()
        self.assertEqual(first, c.catalogue_items([tool]))
        probes[1]["count"] = 23
        changed = c.catalogue(c.catalogue_items([tool]), first, CHECKED)
        self.assertEqual(changed["changes"][0]["kind"], "metadata")
        probes[1]["value"] = "2026-12-26"
        self.assertEqual(c.catalogue(c.catalogue_items([tool]), first, CHECKED)["changes"][0]["kind"], "date")
        with self.assertRaises(ValueError):
            c.catalogue_items([tool, tool])
        with self.assertRaises(ValueError):
            c.catalogue([], first, CHECKED)

    def test_head_is_bounded_and_never_stores_raw_headers(self):
        calls = []

        def get(url, *, headers_only, etag=None):
            self.assertTrue(headers_only)
            calls.append(url)
            if etag:
                self.assertEqual(etag, "internal")
                return 304, {}
            return 200, {
                "CF-Cache-Status": "HIT",
                "Cache-Control": "public, max-age=600",
                "Age": "21",
                "ETag": "internal",
                "CF-Ray": "private",
            }

        options = {"cachePaths": ["/example/data/current.json"]}
        sample = c.cache(None, options, get)
        self.assertEqual(len(calls), 2)
        row = sample["files"][0]
        self.assertEqual((row["age"], row["ttl"], row["revalidate"]), (21, 600, 304))
        self.assertIsNone(row["etagChanged"])
        self.assertFalse(c.cache(sample, options, get)["files"][0]["etagChanged"])
        self.assertNotIn("internal", json.dumps(row))
        self.assertNotIn("private", json.dumps(row))
        with self.assertRaises(ValueError):
            c.cache(None, {"cachePaths": ["https://other.invalid/path"]}, get)
        with self.assertRaises(ValueError):
            c.read("https://coolcode.ca.example.org/")

    def test_published_groups_only_and_no_small_remainders(self):
        bot = dict(family="CoolCode checks", requests=60, bytes=800, missing=10, large=None)
        unknown = dict(family="secret name", requests=20, missing=None)
        packet = dict(
            day=START,
            partial=False,
            sampled=True,
            bots=[bot, unknown],
            responses=dict(events=20, kinds=[dict(kind="asset", events=20)], sampled=False, partial=True),
            verification=dict(
                categories=[
                    dict(category="AI Assistant", requests=30),
                    dict(category="Unclassified", requests=10),
                ],
                partial=False,
                sampled=True,
            ),
            checks=[dict(job="Delivery checks", requests=60, bytes=800)],
        )
        data = dict(start=START, through=START, days=[packet])
        output = c.robots(data, NOW)["days"][0]
        self.assertEqual((output["ownRequests"], output["requests"]), (60, 80))
        self.assertIsNone(output["missing"])
        self.assertIsNone(output["bytes"])
        self.assertEqual(output["responsesKinds"]["asset"], 20)
        self.assertEqual(output["classified"], 30)
        self.assertEqual(output["jobs"], {"Delivery checks": 60})
        self.assertNotIn("secret", json.dumps(output))
        with self.assertRaises(ValueError):
            c.robots(data, NOW - timedelta(days=1))
        for value in [9, 51, 65, True]:
            bot["missing"] = value
            with self.assertRaises(ValueError):
                c.robots(data, NOW)

    def test_radar_initial_directory_is_a_baseline(self):
        item = dict(first=START, changed=START, patternCount=4, category="AI_ASSISTANT")
        data = dict(asOf=START, total=1, entries=[item], removed=[])
        self.assertEqual(c.radar(data)["added"], 0)
        item["changed"] = data["asOf"] = "2026-12-26"
        self.assertEqual(c.radar(data)["changed"], 1)
        self.assertEqual(c.radar(data)["added"], 0)

    def test_series_align_by_time_keep_nulls_and_distinguish_scales(self):
        def series(norm, ts, **values):
            return dict(country="CA", aggregation="1h", normalization=norm, timestamps=ts, **values)

        data = dict(
            status="ready",
            checked_at=CHECKED,
            traffic=[series("MIN0_MAX", [CHECKED], values=[0.45])],
            ip_versions=[series("PERCENTAGE", ["2026-12-25T09:00:00Z"], ipv6=[34.5])],
        )
        result = c.network(data, dict(networkCountries=["CA"]))
        self.assertIsNone(result["outages"])
        hours = result["countries"][0]["hours"]
        self.assertEqual([(h["traffic"], h["ipv6"]) for h in hours], [(45, None), (None, 34.5)])

    def test_monitor_metadata_separation(self):
        sample = dict(checked_at=CHECKED, read_transfer=dict(body_bytes=12, decoded_bytes=60, files=3))
        report = dict(
            **sample,
            history=[sample],
            integrity=dict(
                expected_checks=2,
                tools=[dict(id="sample", checks=[dict(issues=["private"]), dict(issues=["private"])])],
            ),
            rows=[dict(output=dict(status="recent"))],
            verification=dict(delivery={"sample": dict(state="pass")}),
        )
        result = c.transfer(report)
        self.assertEqual((result["tested"], result["flags"], result["checks"]), (1, 1, 2))
        self.assertNotIn("private", json.dumps(result))
        tests = c.services(
            dict(checked_at=CHECKED, checks=[dict(name="Homepage", ok=True, ms=120, url="private")])
        )
        self.assertEqual(tests["passed"], 1)
        self.assertNotIn("private", json.dumps(tests))

    def test_independent_failure_retains_date_and_total_failure_stops(self):
        def fail():
            raise TimeoutError("private failure")

        old = dict(day=START, services=dict(checked=CHECKED))
        with contextlib.redirect_stdout(io.StringIO()) as log:
            partial = c.capture(NOW, old, dict(services=fail, cache=lambda: dict(files=[]), monitor=fail))
            self.assertTrue(partial["partial"])
            self.assertEqual(partial["sources"]["services"]["status"], "retained")
            self.assertEqual(partial["services"]["checked"], CHECKED)
            self.assertEqual(partial["sources"]["monitor"]["status"], "missing")
            repaired = c.capture(NOW, partial, dict(services=lambda: {}, cache=fail, monitor=lambda: {}))
            self.assertFalse(repaired["partial"])
            with self.assertRaises(RuntimeError):
                c.capture(NOW, old, dict(monitor=fail))
        self.assertNotIn("private failure", log.getvalue())

    def test_days_retained_and_complete_day_is_idempotent(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            seed = json.loads((c.DATA / "latest.json").read_bytes())
            when = c.moment(seed["checked"])
            with patch.object(c, "capture", return_value=seed) as capture:
                c.refresh(output, when)
                c.refresh(output, when)
                capture.assert_called_once()
                first = output / "archive" / (seed["day"] + ".json")
                before = first.read_bytes()
                tomorrow = when + timedelta(days=1)
                capture.return_value = dict(seed, day=tomorrow.date().isoformat(), checked=c.stamp(tomorrow))
                c.refresh(output, tomorrow)
                self.assertEqual(first.read_bytes(), before)
                self.assertEqual(len(json.loads((output / "history.json").read_bytes())["days"]), 2)
                with self.assertRaises(ValueError):
                    c.refresh(output, when)
