(function () {
  var nel = location.pathname.indexOf('/nel/') !== -1;
  var root = nel ? '../' : '';

  var tabs = [
    ['regime.html', 'Regime', 'regime'],
    ['monitor.html', 'Monitor', 'monitor'],
    ['themes.html', 'Themes', 'themes'],
    ['liquid.html', 'Leaders', 'leaders'],
    ['rs.html', 'Setups', 'setups'],
    ['tape.html', 'Tape', 'tape'],
    ['crowding.html', 'Crowding', 'crowding'],
    ['terminal.html', 'Terminal', 'terminal']
  ];

  var subnavs = {
    regime: [
      ['regime.html', 'Regime'],
      ['briefing.html', 'Briefing'],
      ['breadth.html', 'Breadth'],
      ['history.html', 'History'],
      ['definitions.html', 'Definitions']
    ],
    themes: [
      ['themes.html', 'Industries'],
      ['scanner.html', 'Scanner'],
      ['theme-etfs.html', 'Theme ETFs'],
      ['sectors.html', 'Sectors'],
      ['market-strength.html', 'Market strength'],
      ['industry-groups.html', 'Industry groups']
    ],
    leaders: [
      ['liquid.html', 'Liquid'],
      ['focus.html', 'Focus'],
      ['nel.html', 'Non-extended'],
      ['index.html#swing-title', 'Swing'],
      ['index.html#position-title', 'Position'],
      ['super-liquid.html', 'Super liquid'],
      ['tight.html', 'Tight'],
      ['liquid-strength.html', 'Liquid strength'],
      ['screener.html', 'Screener'],
      ['watchlist.html', 'Watchlist'],
      ['archive.html', 'Archive']
    ],
    setups: [
      ['rs.html', 'Relative strength'],
      ['ema8.html', '8-week'],
      ['ma.html', 'Moving averages'],
      ['aplus.html', 'Flag breakouts']
    ],
    crowding: [
      ['crowding.html', 'Index futures'],
      ['positioning.html', 'Broader markets'],
      ['etf-positioning.html', '2x ETFs']
    ]
  };

  var titles = {
    debrief: 'Briefing',
    environment: 'Breadth',
    leadership: 'Market strength',
    industries: 'Industry groups',
    positioning: 'Broader markets',
    etfpositioning: '2x ETFs',
    screener: 'Screener',
    scans: 'Watchlist',
    strength: 'Liquid strength',
    method: 'Definitions'
  };

  var workspaceHost = {
    'briefing.html': 'debrief',
    'breadth.html': 'environment',
    'market-strength.html': 'leadership',
    'industry-groups.html': 'industries',
    'screener.html': 'screener',
    'watchlist.html': 'scans',
    'liquid-strength.html': 'strength',
    'positioning.html': 'positioning',
    'etf-positioning.html': 'etfpositioning',
    'definitions.html': 'method'
  };

  var featureSection = {
    'history.html': 'regime',
    'theme-etfs.html': 'themes',
    'sectors.html': 'themes',
    'super-liquid.html': 'leaders',
    'tight.html': 'leaders',
    'archive.html': 'leaders'
  };

  function fileName() {
    return location.pathname.split('/').pop() || 'index.html';
  }
  function hashName() {
    return (location.hash || '').replace(/^#/, '');
  }
  function workspacePage() {
    var file = fileName();
    return nel ? (file === 'index.html' || file === 'workspace.html') : !!workspaceHost[file];
  }
  function workspaceHash() {
    var file = fileName();
    return hashName() || workspaceHost[file] || 'debrief';
  }

  function section() {
    var file = fileName();
    var hash = hashName();
    if (nel) {
      if (file === 'breadth.html') return 'regime';
      if (file === 'themes.html' || file === 'sectors.html') return 'themes';
      if (file === 'industry_flow_dashboard.html' || file === 'super-liquid.html') return 'leaders';
      if (file === 'index.html' || file === 'workspace.html') {
        if (hash === 'leadership' || hash === 'industries') return 'themes';
        if (hash === 'screener' || hash === 'scans' || hash === 'liquid' || hash === 'strength') return 'leaders';
        if (hash === 'positioning' || hash === 'etfpositioning') return 'crowding';
        return 'regime';
      }
      return 'regime';
    }
    if (workspaceHost[file]) {
      hash = workspaceHash();
      if (hash === 'leadership' || hash === 'industries') return 'themes';
      if (hash === 'screener' || hash === 'scans' || hash === 'liquid' || hash === 'strength') return 'leaders';
      if (hash === 'positioning' || hash === 'etfpositioning') return 'crowding';
      return 'regime';
    }
    if (featureSection[file]) return featureSection[file];
    if (file === 'regime.html') return 'regime';
    if (file === 'monitor.html') return 'monitor';
    if (file === 'themes.html' || file === 'scanner.html') return 'themes';
    if (file === 'tape.html' || file === 'theme_tracker.html') return 'tape';
    if (['liquid.html', 'focus.html', 'nel.html'].indexOf(file) !== -1) return 'leaders';
    if (['rs.html', 'ema8.html', 'ma.html', 'aplus.html'].indexOf(file) !== -1) return 'setups';
    if (file === 'crowding.html') return 'crowding';
    if (file === 'terminal.html') return 'terminal';
    if (file === 'index.html' || file === 'industry_flow_dashboard.html') {
      if (hash === 'thematic-title' || hash === 'theme-scan') return 'themes';
      if (['liquid-title', 'focus-title', 'nel-title', 'swing-title', 'position-title'].indexOf(hash) !== -1) return 'leaders';
      if (['rs-title', 'ema8-title', 'ma-stack-title', 'aplus-title'].indexOf(hash) !== -1) return 'setups';
      return '';
    }
    return '';
  }

  function currentHref() {
    var file = fileName();
    var hash = hashName();
    if (nel) {
      if (file === 'index.html' || file === 'workspace.html') return 'nel/index.html#' + (hash || 'debrief');
      return 'nel/' + file;
    }
    if (workspaceHost[file]) return file;
    if (file === 'index.html' || file === 'industry_flow_dashboard.html') return hash ? 'index.html#' + hash : 'index.html';
    return file;
  }

  function isCurrent(itemHref, here) {
    if (itemHref === here) return true;
    if (workspaceHost[itemHref]) return workspacePage() && workspaceHash() === workspaceHost[itemHref];
    if (!nel && itemHref === fileName()) return true;
    if (nel && itemHref === 'nel/' + fileName()) return true;
    if (nel && itemHref === 'history.html' && fileName() === 'breadth.html') return true;
    if (nel && itemHref === 'theme-etfs.html' && fileName() === 'themes.html') return true;
    if (nel && itemHref === 'archive.html' && fileName() === 'industry_flow_dashboard.html') return true;
    return false;
  }

  function buildNav(current) {
    var header = document.createElement('header');
    header.className = 'nav-edge';
    var brand = document.createElement('a');
    brand.className = 'brand';
    brand.href = root + 'index.html';
    brand.textContent = 'GB Market Terminal';
    var nav = document.createElement('nav');
    nav.className = 'bbg-keys';
    nav.setAttribute('aria-label', 'Terminal panels');
    tabs.forEach(function (item) {
      var a = document.createElement('a');
      a.className = 'desk-tab';
      a.href = root + item[0];
      a.textContent = item[1];
      if (item[2] === current) a.setAttribute('aria-current', 'page');
      nav.appendChild(a);
    });
    header.appendChild(brand);
    header.appendChild(nav);
    return header;
  }

  function buildSubnav(current) {
    var items = subnavs[current];
    if (!items) return null;
    var here = currentHref();
    var nav = document.createElement('nav');
    nav.className = 'section-nav';
    nav.setAttribute('aria-label', current + ' pages');
    items.forEach(function (item) {
      var a = document.createElement('a');
      a.href = root + item[0];
      a.textContent = item[1];
      if (isCurrent(item[0], here)) a.setAttribute('aria-current', 'page');
      nav.appendChild(a);
    });
    return nav;
  }

  function dropConsole() {
    document.querySelectorAll('a.desk-tab').forEach(function (tab) {
      if (tab.textContent.trim() === 'Console') tab.remove();
    });
  }

  function markTabs(current) {
    var map = { Regime: 'regime', Monitor: 'monitor', Themes: 'themes', Leaders: 'leaders', Setups: 'setups', Tape: 'tape', Crowding: 'crowding', Terminal: 'terminal' };
    document.querySelectorAll('header.nav-edge .desk-tab').forEach(function (tab) {
      var key = map[tab.textContent.trim()];
      if (key && key === current) tab.setAttribute('aria-current', 'page');
      else if (current) tab.removeAttribute('aria-current');
    });
  }

  function placeSubnav(current) {
    var existing = document.querySelector('.section-nav');
    var deskSub = document.querySelector('.desk-view:not([hidden]) .subnav');
    if (deskSub && (current === 'leaders' || current === 'setups')) {
      if (existing) existing.remove();
      return;
    }
    var header = document.querySelector('header.nav-edge');
    if (!header) return;
    var next = buildSubnav(current);
    if (existing) existing.remove();
    if (next) header.after(next);
  }

  function sync() {
    var current = section();
    dropConsole();
    var header = document.querySelector('header.nav-edge');
    if (!header) {
      header = buildNav(current);
      var bar = document.querySelector('.platform-bar');
      if (bar) bar.replaceWith(header);
      else document.body.insertBefore(header, document.body.firstChild);
    } else {
      markTabs(current);
      var brand = header.querySelector('.bbg-brand, a.brand');
      if (brand) brand.setAttribute('href', root + 'index.html');
    }
    placeSubnav(current);
    if (workspacePage()) {
      var label = titles[workspaceHash()];
      if (label) document.title = label + ' | GB Market Terminal';
      var eyebrow = document.querySelector('.workspace-top .eyebrow');
      if (eyebrow) eyebrow.textContent = current ? current.charAt(0).toUpperCase() + current.slice(1) : 'GB Market Terminal';
    } else if (!nel) {
      var deskTitles = {
        'index.html': 'State of the Markets',
        'industry_flow_dashboard.html': 'State of the Markets',
        'themes.html': 'Themes',
        'scanner.html': 'Scanner',
        'liquid.html': 'Leaders',
        'focus.html': 'Leaders',
        'nel.html': 'Leaders',
        'rs.html': 'Setups',
        'ema8.html': 'Setups',
        'ma.html': 'Setups',
        'aplus.html': 'Setups',
        'history.html': 'Breadth history',
        'theme-etfs.html': 'Theme ETFs',
        'sectors.html': 'Sectors',
        'super-liquid.html': 'Super liquid',
        'tight.html': 'Tight',
        'archive.html': 'Leader archive'
      };
      if (deskTitles[fileName()]) document.title = deskTitles[fileName()] + ' | GB Market Terminal';
    }
  }

  sync();
  window.addEventListener('hashchange', sync);
  window.addEventListener('popstate', sync);
  setTimeout(sync, 0);
})();
