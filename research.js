(function () {
  const data = typeof RESEARCH === 'object' && RESEARCH ? RESEARCH : null;
  if (!data || !data.stocks) return;

  const stocks = data.stocks;
  const industries = data.industries || {};

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function pct(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return '—';
    const sign = number > 0 ? '+' : '';
    return sign + number.toFixed(1) + '%';
  }
  function num(value, digits) {
    const number = Number(value);
    return Number.isFinite(number) ? number.toFixed(digits) : '—';
  }
  function dayWord(count) {
    const n = Number(count) || 0;
    if (!n) return '—';
    return n === 1 ? '1 session' : n + ' sessions';
  }
  function zoneText(row) {
    if (!row || row.distance == null) return '—';
    const distance = Number(row.distance);
    if (row.zone === 'in') return 'In the buy zone, ' + pct(distance) + ' from the pivot';
    if (row.zone === 'past') return pct(distance) + ' past the pivot';
    return Math.abs(distance).toFixed(1) + '% under the pivot';
  }
  function listName(key) {
    return ({liquid: 'Liquid Leaders', nel: 'Non-extended', focus: 'Focus', rs: 'Relative strength', ema8: '8-week', flags: 'Flags'})[key] || key;
  }

  function addColumn(table, heading, cellFor) {
    if (!table || (table.dataset.research || '').split('|').includes(heading)) return;
    const head = table.closest('table')?.querySelector('thead tr');
    if (!head) return;
    const th = document.createElement('th');
    th.textContent = heading;
    const notes = head.lastElementChild;
    head.insertBefore(th, notes);
    table.querySelectorAll('tr').forEach(tr => {
      const symbol = tr.querySelector('.ticker-link, a')?.textContent?.trim();
      const td = document.createElement('td');
      td.textContent = symbol ? cellFor(symbol) : '';
      tr.insertBefore(td, tr.lastElementChild);
    });
    table.dataset.research = [table.dataset.research, heading].filter(Boolean).join('|');
  }

  function annotateTables() {
    document.querySelectorAll('#liquid-sections tbody, #nel-sections tbody, #focus-sections tbody').forEach(table => {
      addColumn(table, 'Days', symbol => {
        const row = stocks[symbol];
        if (!row) return '—';
        const host = table.id.startsWith('focus') ? row.focus_days : table.id.startsWith('nel') ? row.nel_days : row.liquid_days;
        return dayWord(host && host.days);
      });
      addColumn(table, 'Buy point', symbol => zoneText(stocks[symbol]));
    });
    document.querySelectorAll('#rs-sections tbody, #ema8-sections tbody, #ma-stack-sections tbody, #aplus-sections tbody').forEach(table => {
      addColumn(table, 'Buy point', symbol => zoneText(stocks[symbol]));
      addColumn(table, 'Stop', symbol => {
        const row = stocks[symbol];
        return row && row.risk != null ? num(row.risk, 1) + '% to the day’s low' : '—';
      });
    });
  }

  function annotateIndustries() {
    document.querySelectorAll('.bar-row .industry').forEach(node => {
      const name = node.textContent.trim();
      const rank = industries[name];
      if (!rank || rank.m1 == null || node.dataset.ranked) return;
      node.dataset.ranked = '1';
      const bit = document.createElement('span');
      bit.className = 'industry-rank';
      bit.textContent = ' · rank ' + rank.rank + ', ' + pct(rank.m1) + ' median';
      node.appendChild(bit);
    });
  }

  function reviewRows(symbols) {
    if (!symbols.length) return '<tr><td colspan="6" class="empty">No names match this review.</td></tr>';
    return symbols.map(symbol => {
      const row = stocks[symbol] || {};
      const chart = 'https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(symbol) + '&interval=D';
      return '<tr><td class="col-ticker"><a class="ticker-link" href="' + chart + '" target="_blank" rel="noopener noreferrer">' + esc(symbol) + '</a></td>'
        + '<td class="col-industry">' + esc(row.industry || '—') + '</td>'
        + '<td>' + pct(row.m1) + '</td>'
        + '<td>' + esc(zoneText(row)) + '</td>'
        + '<td>' + (row.risk == null ? '—' : num(row.risk, 1) + '%') + '</td>'
        + '<td>' + esc(dayWord((row.nel_days || row.focus_days || {}).days)) + '</td></tr>';
    }).join('');
  }

  function fillReviews() {
    const swing = document.getElementById('swing-table');
    const position = document.getElementById('position-table');
    if (swing) swing.innerHTML = reviewRows(data.swing || []);
    if (position) position.innerHTML = reviewRows(data.position || []);
    const swingTitle = document.getElementById('swing-title');
    const positionTitle = document.getElementById('position-title');
    if (swingTitle) swingTitle.textContent = 'Swing — ' + ((data.swing || []).length === 1 ? '1 stock' : (data.swing || []).length + ' stocks');
    if (positionTitle) positionTitle.textContent = 'Position — ' + ((data.position || []).length === 1 ? '1 stock' : (data.position || []).length + ' stocks');
  }

  function sheet(symbol) {
    const row = stocks[symbol];
    const host = document.getElementById('lookup-sheet');
    if (!host) return;
    if (!row) {
      host.hidden = false;
      host.innerHTML = '<p>' + esc(symbol) + ' is not in today’s liquid universe.</p>';
      return;
    }
    const rank = industries[row.industry] || {};
    const lists = (row.lists || []).map(listName).join(', ') || 'Not on a leader list';
    const daily = 'https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(symbol) + '&interval=D';
    const weekly = 'https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(symbol) + '&interval=W';
    host.hidden = false;
    host.innerHTML = '<h2>' + esc(symbol) + '</h2>'
      + '<p>' + esc(row.industry || 'Unclassified') + (rank.rank ? '. Industry rank ' + rank.rank + ' by median 1-month return, ' + pct(rank.m1) + '.' : '.') + '</p>'
      + '<p>1 month ' + pct(row.m1) + '. 3 months ' + pct(row.m3) + '. 6 months ' + pct(row.m6) + '. Stretch ' + num(row.stretch, 1) + '× from the 50-day.</p>'
      + '<p>' + esc(zoneText(row)) + (row.pivot != null ? '. Pivot ' + num(row.pivot, 2) : '') + (row.risk != null ? '. The day’s low is ' + num(row.risk, 1) + '% under the close, at ' + num(row.stop, 2) : '') + '.</p>'
      + '<p>Earnings ' + esc(row.earnings || 'date not listed') + '. On the liquid list for ' + esc(dayWord(row.liquid_days && row.liquid_days.days)) + '. ' + esc(lists) + '.</p>'
      + '<p><a href="' + daily + '" target="_blank" rel="noopener noreferrer">Daily chart</a> · <a href="' + weekly + '" target="_blank" rel="noopener noreferrer">Weekly chart</a></p>';
  }

  const form = document.getElementById('lookup-form');
  if (form) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const symbol = String(document.getElementById('lookup-symbol').value || '').trim().toUpperCase();
      if (symbol) sheet(symbol);
    });
  }

  annotateTables();
  annotateIndustries();
  fillReviews();
})();
