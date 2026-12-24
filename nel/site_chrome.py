"""A consistent navigation and progressive detail shell, applied by all generators."""
import re

THEME = '<link rel="stylesheet" href="../tokens.css"><link rel="stylesheet" href="../nav.css"><link rel="stylesheet" href="assets/gb-theme.css?v=gb2"><link rel="stylesheet" href="../platform.css"><script src="../platform.js?v=scan4" defer></script>'

def apply_chrome(html, page):
    if 'assets/detail-shell.js' not in html:
        html = re.sub(r'<nav class="site-nav"[^>]*>.*?</nav>', '', html, count=1, flags=re.S)
        html = html.replace('</head>', '<link rel="stylesheet" href="assets/workspace.css?v=3"><link rel="stylesheet" href="assets/detail-shell.css?v=2">'+THEME+'</head>')
        html = html.replace('</body>', '<script src="assets/detail-shell.js?v=3" data-page="'+page+'"></script></body>')
    elif 'assets/gb-theme.css' not in html:
        html = html.replace('</head>', THEME+'</head>')
    return '\n'.join(line.rstrip() for line in html.split('\n'))
