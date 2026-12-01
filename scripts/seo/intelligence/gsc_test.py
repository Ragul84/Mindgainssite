import tempfile
import unittest
from datetime import date
from pathlib import Path

import gsc


class PerformanceTests(unittest.TestCase):
    def snapshot(self, start, end, query="quiz", impressions=100, clicks=1):
        metric = dict(clicks=clicks, impressions=impressions, position=7.4, ctr_pct=100*clicks/impressions)
        return dict(start=date.fromisoformat(start), end=date.fromisoformat(end),
                    filters={"Search type":"Web"}, data={"Queries":{query:metric}, "Pages":{}})

    def test_csv_numbers_and_weighted_ctr(self):
        rows = gsc.table('Page,Clicks,Impressions,Position\na,1,"1,000",8.1\nb,5,10,4.1\n', "Page")
        self.assertEqual(gsc.metric_total(rows.values())["ctr_pct"], 0.594)

    def test_overlapping_windows_exclude_change_and_emergence(self):
        now = self.snapshot("2026-08-25","2026-11-24", "தமிழ்")
        old = self.snapshot("2026-08-18","2026-11-17")
        rows, reason = gsc.analyze(now, old)
        self.assertIn("overlap", reason)
        self.assertIsNone(rows[0]["impression_delta"])
        self.assertIn("tamil_script", rows[0]["flags"])
        self.assertNotIn("newly_visible", rows[0]["flags"])

    def test_loss_and_new_visibility(self):
        now = self.snapshot("2026-10-08","2026-10-14", impressions=75)
        old = self.snapshot("2026-10-01","2026-10-07")
        rows, reason = gsc.analyze(now, old)
        self.assertFalse(reason)
        self.assertEqual(rows[0]["impression_delta"], -25)
        self.assertIn("losing_impressions", rows[0]["flags"])
        now["data"]["Queries"]["other"] = now["data"]["Queries"].pop("quiz")
        self.assertIn("newly_visible_in_export", gsc.analyze(now, old)[0][0]["flags"])

    def test_incompatible_filters_and_durations(self):
        now = self.snapshot("2026-10-08","2026-10-14")
        old = self.snapshot("2026-10-01","2026-10-06")
        self.assertIn("durations", gsc.compatible(now,old))
        old["filters"]["Country"] = "India"
        self.assertIn("filters", gsc.compatible(now,old))

    def test_pairs_and_expected_destination(self):
        with tempfile.TemporaryDirectory() as directory:
            p = Path(directory)/"pairs.csv"
            p.write_text("Query,Page,Impressions\nquiz,https://a,100\nquiz,https://b,20\nother,https://b,50\n", encoding="utf-8")
            rows = gsc.paired_diagnostics(p, {"quiz":"https://a"})
            self.assertEqual(len(rows),2)
            self.assertIn("unexpected_landing_page", rows[1]["flags"])
            self.assertNotIn("unexpected_landing_page", rows[0]["flags"])

    def test_duplicate_keys_rejected(self):
        with self.assertRaisesRegex(ValueError,"duplicate"):
            gsc.table("Page,Clicks,Impressions,Position\nx,1,10,7\nx,2,11,8\n","Page")


if __name__ == "__main__":
    unittest.main()
