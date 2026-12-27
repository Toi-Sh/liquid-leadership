import unittest
from flow_market_data import drop_stale_series, last_bar

class FlowMarketDataTests(unittest.TestCase):
 def test_last_bar(self):
  self.assertEqual(last_bar({'history':[{'date':'2026-12-16'}]}),'2026-12-16')
  self.assertEqual(last_bar({}),'')
 def test_stale_theme_etf_does_not_block_current_market(self):
  series={
   'SPY':{'history':[{'date':'2026-12-24'}]},
   'CABZ':{'history':[{'date':'2026-12-15'}]},
   'XLK':{'history':[{'date':'2026-12-24'}]},
  }
  dropped=drop_stale_series(series,'2026-12-24',{'SPY'})
  self.assertEqual(dropped,{'CABZ':'2026-12-15'})
  self.assertEqual(sorted(series),['SPY','XLK'])
 def test_stale_core_market_symbol_is_kept_for_the_retry_check(self):
  series={'SPY':{'history':[{'date':'2026-12-15'}]}}
  self.assertEqual(drop_stale_series(series,'2026-12-24',{'SPY'}),{})
  self.assertIn('SPY',series)

if __name__=='__main__':unittest.main()
