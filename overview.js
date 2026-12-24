(function () {
  var root = document.getElementById('overview-brief');
  if (!root) return;

  function pct(n) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    var v = Number(n);
    return (v > 0 ? '+' : '') + v.toFixed(1) + '%';
  }
  function num(n, d) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return Number(n).toLocaleString(undefined, { maximumFractionDigits: d == null ? 0 : d });
  }
  function tone(n) {
    if (!isFinite(n) || Number(n) === 0) return '';
    return Number(n) > 0 ? 'overview-up' : 'overview-down';
  }
  function last(rows) {
    return rows && rows.length ? rows[rows.length - 1] : null;
  }
  function change(history) {
    if (!history || history.length < 2) return null;
    var a = history[history.length - 1].close, b = history[history.length - 2].close;
    return b ? 100 * (a / b - 1) : null;
  }

  fetch('nel/outputs/debrief_data.json', { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }).then(function (data) {
    var breadth = last(data.breadth) || {};
    var prior = data.breadth && data.breadth.length > 1 ? data.breadth[data.breadth.length - 2] : {};
    var net = isFinite(breadth.up4) && isFinite(breadth.down4) ? breadth.up4 - breadth.down4 : null;
    var dayRead = net === null ? 'Breadth unavailable' : net > 0 ? 'More names up 4%' : net < 0 ? 'More names down 4%' : 'Even up and down';
    var ratios = isFinite(breadth.ratio5) && isFinite(breadth.ratio10)
      ? '5-day ' + Number(breadth.ratio5).toFixed(2) + ' · 10-day ' + Number(breadth.ratio10).toFixed(2)
      : 'Rolling ratios unavailable';
    var spy = data.market && data.market.series && data.market.series.SPY;
    var qqq = data.market && data.market.series && data.market.series.QQQ;
    var industries = ((data.market && data.market.groups && data.market.groups.industries) || []).map(function (entry) {
      var series = data.market.series[entry.symbol];
      var hist = series && series.history;
      var lastBar = last(hist);
      var rsp = data.market.series.RSP && data.market.series.RSP.history;
      var rel = null;
      if (hist && hist.length > 21 && rsp && rsp.length > 21) {
        var i = hist.length - 1, j = rsp.length - 1;
        rel = 100 * ((hist[i].close / hist[i - 21].close) / (rsp[j].close / rsp[j - 21].close) - 1);
      }
      return { symbol: entry.symbol, name: entry.name, rel: rel, day: change(hist), close: lastBar && lastBar.close };
    }).filter(function (row) { return isFinite(row.rel); }).sort(function (a, b) { return b.rel - a.rel; });
    var leader = industries[0];
    var crowded = ((data.cot && data.cot.markets) || []).map(function (m) {
      var h = m.history || [];
      var row = last(h);
      var large = row && row.participants && row.participants.large && row.participants.large.indices && row.participants.large.indices['5y'];
      var comm = row && row.participants && row.participants.commercials && row.participants.commercials.indices && row.participants.commercials.indices['5y'];
      var status = isFinite(large) && isFinite(comm)
        ? (large > 90 && comm < 5 ? 'Crowded long' : large < 10 && comm > 95 ? 'Crowded short' : '')
        : '';
      return { name: m.name, status: status };
    }).filter(function (row) { return row.status; });

    root.innerHTML =
      '<p class="desk-note">Close ' + (breadth.date || 'unavailable') + '. Start with the market, then leadership, then names.</p>' +
      '<div class="overview-grid">' +
        '<a class="overview-card" href="regime.html"><span>Regime</span><b>Open the cycle read</b><small>T2108, breadth, and the index tape</small></a>' +
        '<a class="overview-card" href="breadth.html"><span>Participation</span><b class="' + tone(net) + '">' + dayRead + '</b><small>' + num(breadth.up4) + ' up / ' + num(breadth.down4) + ' down · ' + ratios + '</small></a>' +
        '<a class="overview-card" href="tape.html"><span>Tape</span><b>SPY <i class="' + tone(change(spy && spy.history)) + '">' + pct(change(spy && spy.history)) + '</i> · QQQ <i class="' + tone(change(qqq && qqq.history)) + '">' + pct(change(qqq && qqq.history)) + '</i></b><small>Session change versus the prior close</small></a>' +
        '<a class="overview-card" href="themes.html"><span>Leadership</span><b>' + (leader ? leader.symbol + ' · ' + leader.name.replace(/ · .*$/, '') : '—') + '</b><small>' + (leader ? pct(leader.rel) + ' vs RSP over 1 month' : 'No industry leader') + '</small></a>' +
        '<a class="overview-card" href="crowding.html"><span>Crowding</span><b>' + (crowded[0] ? crowded[0].name + ' · ' + crowded[0].status : 'No confirmed crowding') + '</b><small>' + crowded.length + ' market' + (crowded.length === 1 ? '' : 's') + ' at a 5-year extreme</small></a>' +
        '<a class="overview-card" href="liquid.html"><span>Leaders</span><b>Open the lists</b><small>Liquid, focus, swing, and position</small></a>' +
      '</div>' +
      '<p class="overview-links"><a href="briefing.html">Full briefing</a> · <a href="history.html">Breadth history</a> · <a href="rs.html">Setups</a> · <a href="monitor.html">Monitor</a></p>';
  }).catch(function () {
    root.innerHTML = '<p class="desk-note">The close brief could not be loaded. Use Regime, Themes, and Leaders from the bar.</p>';
  });
})();
