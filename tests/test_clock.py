import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from traffic_clock import clock_rows, render_clock


class ClockTest(unittest.TestCase):
    def test_clock_tracks_one_toronto_day_and_uk_rollover(self):
        countries = json.loads((ROOT / 'web/data/archive/2026-12-25.json').read_text())['network']['countries']
        rows = clock_rows(countries)
        self.assertEqual(len(rows), 24)
        self.assertEqual(rows[5]['at'], '2026-12-24T10:00:00Z')
        self.assertEqual(rows[22]['CA'], dict(clock='22:00 · Dec 24', pct='65.8'))
        self.assertEqual(rows[22]['GB'], dict(clock='03:00 · Dec 25', pct='34.4'))
        gb = next(c for c in countries if c['country'] == 'GB')
        gb['hours'].reverse()
        self.assertEqual(clock_rows(countries), rows)
        next(h for h in gb['hours'] if h['at'] == rows[5]['at'])['traffic'] = None
        self.assertEqual(clock_rows(countries), rows[:5] + rows[6:])
        self.assertIn('78.2%', render_clock(ROOT / 'web'))
