(function () {
  var script = document.currentScript;
  var src = script && script.getAttribute("data-src");
  if (!src) return;
  var dir = src.indexOf("/") === -1 ? "" : src.slice(0, src.lastIndexOf("/") + 1);
  var want = script.getAttribute("data-hash");
  if (want && !location.hash) history.replaceState(null, "", location.pathname + location.search + "#" + want);
  fetch(src).then(function (response) {
    if (!response.ok) throw new Error(String(response.status));
    return response.text();
  }).then(function (html) {
    if (dir) {
      html = html.replace(/\b(href|src)=(["'])(?!\.\.\/|[a-zA-Z][a-zA-Z0-9+.-]*:|\/|#|data:)/g, "$1=$2" + dir);
      html = html.replace(/\b(href|src)=(["'])\.\.\//g, "$1=$2");
      html = html.replace(/nel\/index\.html/g, "briefing.html")
        .replace(/nel\/workspace\.html/g, "briefing.html")
        .replace(/nel\/breadth\.html/g, "history.html")
        .replace(/nel\/themes\.html/g, "theme-etfs.html")
        .replace(/nel\/sectors\.html/g, "sectors.html")
        .replace(/nel\/super-liquid\.html/g, "super-liquid.html")
        .replace(/nel\/industry_flow_dashboard\.html/g, "archive.html");
      html = html.replace(/<head([^>]*)>/i, "<head$1><script>window.GB_DATA_BASE=" + JSON.stringify(dir) + ";</script>");
    }
    document.open();
    document.write(html);
    document.close();
  }).catch(function () {
    document.body.textContent = "This page could not be loaded.";
  });
})();
