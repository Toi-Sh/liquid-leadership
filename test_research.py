import unittest

import pandas as pd

import pandas as pd

from research import buy_point, distribution_days, industry_ranks, posture_line, stop_from_low, streak


class ResearchTests(unittest.TestCase):
    def test_buy_zone_is_the_pivot_through_five_percent(self):
        highs = pd.Series([10.0] * 20)
        under = buy_point(highs, 9.5)
        inside = buy_point(highs, 10.4)
        past = buy_point(highs, 10.6)
        self.assertEqual(under["zone"], "under")
        self.assertEqual(inside["zone"], "in")
        self.assertEqual(past["zone"], "past")
        self.assertAlmostEqual(inside["distance"], 4.0)

    def test_stop_is_the_distance_down_to_the_low(self):
        stop = stop_from_low(100.0, 97.0)
        self.assertEqual(stop["stop"], 97.0)
        self.assertAlmostEqual(stop["risk"], 3.0)

    def test_streak_counts_back_from_the_latest_snapshot(self):
        history = [("2026-12-01", {"AAA"}), ("2026-12-02", {"AAA", "BBB"}), ("2026-12-03", {"AAA"})]
        self.assertEqual(streak("AAA", history), {"days": 3, "since": "2026-12-01"})
        self.assertEqual(streak("BBB", history), {"days": 0, "since": ""})

    def test_distribution_day_needs_a_down_close_and_higher_volume(self):
        close = pd.Series([100.0, 99.7, 99.8, 99.5])
        volume = pd.Series([10.0, 12.0, 11.0, 15.0])
        self.assertEqual(distribution_days(close, volume, window=25), 2)

    def test_industry_rank_ignores_a_one_name_group(self):
        universe = pd.DataFrame({
            "industry": ["Solo", "Group", "Group", "Group"],
            "Perf.1M": [80.0, 10.0, 12.0, 14.0],
            "Perf.3M": [1.0, 1.0, 1.0, 1.0],
            "Perf.6M": [1.0, 1.0, 1.0, 1.0],
        })
        ranks = industry_ranks(universe)
        self.assertNotIn("rank", ranks["Solo"])
        self.assertEqual(ranks["Group"]["rank"], 1)

    def test_recovery_allows_new_buys(self):
        self.assertIn("New buys", posture_line("Recovery"))
        self.assertIn("No new longs", posture_line("Weak"))


if __name__ == "__main__":
    unittest.main()
