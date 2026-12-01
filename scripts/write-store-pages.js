var fs = require("fs");
var path = require("path");
var vm = require("vm");

var root = path.join(__dirname, "..");
var SHE_ID = "she-chocolate";

function readWindow(file, seed) {
  var sandbox = { window: seed || {} };
  vm.runInNewContext(fs.readFileSync(file, "utf8"), sandbox, { filename: file });
  return sandbox.window;
}

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
  });
}

function money(amount) {
  return new Intl.NumberFormat("vi-VN").format(amount);
}

function footerHtml(L) {
  var digits = String(L.footerPhone || "").replace(/\D/g, "");
  if (digits.charAt(0) === "0") digits = "84" + digits.slice(1);
  return (
    '<footer class="visit-foot"><strong>' + esc(L.footerCompany) + "</strong>" +
    "<p>" + esc(L.footerLicense) + "</p>" +
    "<p>" + esc(L.footerTax) + "</p>" +
    '<p><a href="tel:+' + esc(digits) + '">' + esc(L.footerPhone) + "</a></p>" +
    "<p>" + esc(L.footerAddress) + "</p>" +
    '<p><a href="mailto:' + esc(L.footerEmail) + '">' + esc(L.footerEmail) + "</a></p></footer>"
  );
}

function labels() {
  return readWindow(path.join(root, "constants", "visit-labels.js")).VISIT_LABELS;
}

function places() {
  return readWindow(path.join(root, "constants", "places.js")).VISIT_PLACES || [];
}

function shePage() {
  return [
    "<!DOCTYPE html>",
    '<html lang="vi">',
    "  <head>",
    '    <meta charset="utf-8" />',
    '    <meta name="viewport" content="width=device-width, initial-scale=1" />',
    '    <meta name="theme-color" content="" />',
    "    <title></title>",
    '    <base href="/" />',
    '    <link rel="preconnect" href="https://fonts.googleapis.com" />',
    '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
    '    <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,600;8..60,700&display=swap" rel="stylesheet" />',
    '    <link rel="stylesheet" href="/constants/tokens.css?v=7" />',
    '    <link rel="stylesheet" href="/css/visit.css?v=18" />',
    '    <link rel="stylesheet" href="/css/store.css?v=17" />',
    "  </head>",
    "  <body>",
    '    <div id="app"></div>',
    '    <script src="/constants/labels.js?v=8"></script>',
    '    <script src="/constants/visit-labels.js?v=15"></script>',
    '    <script src="/constants/places.js"></script>',
    '    <script src="/js/save-link.js?v=1"></script>',
    '    <script src="/js/shop-loader.js?v=16"></script>',
    "  </body>",
    "</html>",
    ""
  ].join("\n");
}

function loadShop(id) {
  var seed = { SHE_LABELS: {} };
  var storeFile = path.join(root, "stores", id, "generated-store.js");
  var catalogFile = path.join(root, "stores", id, "catalog.js");
  if (fs.existsSync(storeFile)) readWindow(storeFile, seed);
  if (fs.existsSync(catalogFile)) readWindow(catalogFile, seed);
  return seed;
}

function goodsHtml(catalog, shopLabels, L) {
  var products = (catalog && catalog.products) || [];
  if (!products.length) return '<p class="intro-empty">' + esc(L.introEmpty) + "</p>";
  var byCat = {};
  products.forEach(function (product) {
    var cat = (product.categories && product.categories[0]) || "";
    if (!byCat[cat]) byCat[cat] = [];
    byCat[cat].push(product);
  });
  var order = (catalog.categories || []).slice();
  Object.keys(byCat).forEach(function (cat) {
    if (order.indexOf(cat) === -1) order.push(cat);
  });
  var several = order.filter(function (cat) { return byCat[cat]; }).length > 1;
  return order.filter(function (cat) { return byCat[cat]; }).map(function (cat) {
    var title = (shopLabels.categories && shopLabels.categories[cat]) || "";
    var cards = byCat[cat].map(function (product) {
      var copy = (shopLabels.products && shopLabels.products[product.id]) || {};
      var name = copy.name || product.id;
      var menu = copy.menu ? '<p>' + esc(copy.menu) + "</p>" : "";
      var image = product.image
        ? '<img src="/' + esc(String(product.image).replace(/^\/+/, "")) + '" alt="' + esc(name) + '">'
        : "";
      var price = typeof product.price === "number" && product.price > 0
        ? '<p class="intro-price">' + esc(money(product.price)) + " " + esc(L.priceSuffix) + "</p>"
        : "";
      return '<article class="intro-good">' + image + "<h3>" + esc(name) + "</h3>" + menu + price + "</article>";
    }).join("");
    var heading = several && title ? "<h2>" + esc(title) + "</h2>" : "";
    return '<section class="intro-group">' + heading + '<div class="intro-grid">' + cards + "</div></section>";
  }).join("");
}

function introPage(place) {
  var L = labels();
  var shop = loadShop(place.id);
  var shopLabels = shop.SHE_LABELS || {};
  var store = shopLabels.store || {};
  var spot = shop.SHE_PLACE || {};
  var name = store.name || spot.name || place.name;
  var area = store.area || spot.area || place.area || "";
  var kind = store.kind || "";
  var kicker = [kind, area].filter(Boolean).join(" · ");
  var address = spot.address || shopLabels.pickupBody || "";
  var mapsUrl = spot.mapsUrl || place.mapsUrl || "";
  var lead = place.summary || "";
  var about = String(store.about || "").split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
  var aboutBlock = about.length
    ? '<section class="intro-about"><h2>' + esc(L.introAbout) + "</h2>" + about.map(function (line) {
      return "<p>" + esc(line) + "</p>";
    }).join("") + "</section>"
    : "";
  var photo = store.image
    ? '<img src="/images/' + esc(store.image) + '" alt="' + esc(name) + '">'
    : "";
  var photoClass = "intro-photo" + (store.image ? "" : " is-empty");
  var map = mapsUrl
    ? '<a class="intro-map" href="' + esc(mapsUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(L.directions) + "</a>"
    : "";
  var addressBlock = address
    ? '<p class="intro-address"><strong>' + esc(L.introAddress) + "</strong><br>" + esc(address) + "</p>"
    : "";
  return [
    "<!DOCTYPE html>",
    '<html lang="vi">',
    "  <head>",
    '    <meta charset="utf-8" />',
    '    <meta name="viewport" content="width=device-width, initial-scale=1" />',
    '    <meta name="theme-color" content="" />',
    "    <title>" + esc(name) + "</title>",
    '    <link rel="preconnect" href="https://fonts.googleapis.com" />',
    '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
    '    <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,600;8..60,700&display=swap" rel="stylesheet" />',
    '    <link rel="stylesheet" href="/constants/tokens.css?v=7" />',
    '    <link rel="stylesheet" href="/css/visit.css?v=18" />',
    '    <link rel="stylesheet" href="/css/intro.css?v=10" />',
    "  </head>",
    "  <body>",
    '    <article class="intro">',
    '      <header class="intro-bar">',
    '        <div class="visit-brand-row">',
    '          <a class="visit-brand" href="/"><img class="visit-flag" src="' + esc(L.flagImage) + '" alt="' + esc(L.flag) + '"><span>' + esc(L.brand) + "</span></a>",
    '          <button class="save-link" type="button" data-action="save-link" aria-label="' + esc(L.saveLinkHint) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.4L6 20V5.5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg><span>' + esc(L.saveLink) + "</span></button>",
    "        </div>",
    '        <a href="/marts.html">' + esc(L.introBack) + "</a>",
    "      </header>",
    '      <main class="intro-body">',
    '        <figure class="' + photoClass + '">' + photo + "</figure>",
    '        <p class="intro-kicker">' + esc(kicker) + "</p>",
    "        <h1>" + esc(name) + "</h1>",
    '        <p class="intro-lead">' + esc(lead) + "</p>",
    "        " + aboutBlock,
    '        <p class="intro-note">' + esc(L.introNote) + "</p>",
    "        " + addressBlock,
    "        " + map,
    '        <h2 class="intro-goods">' + esc(L.introGoods) + "</h2>",
    "        " + goodsHtml(shop.SHE_CATALOG, shopLabels, L),
    "      </main>",
    "      " + footerHtml(L),
    "    </article>",
    '    <script src="/constants/visit-labels.js?v=15"></script>',
    '    <script src="/js/save-link.js?v=1"></script>',
    "  </body>",
    "</html>",
    ""
  ].join("\n");
}

function writePage(place) {
  var dir = path.join(root, place.id);
  fs.mkdirSync(dir, { recursive: true });
  var html = place.id === SHE_ID ? shePage() : introPage(place);
  fs.writeFileSync(path.join(dir, "index.html"), html);
  console.log("/" + place.id + "/");
}

function writeIntro(id) {
  var place = places().filter(function (item) { return item.id === id; })[0];
  if (!place) {
    console.error("Không thấy " + id + " trong danh sách cửa hàng.");
    return;
  }
  writePage(place);
}

function writeAll() {
  places().forEach(writePage);
}

if (require.main === module) writeAll();

module.exports = { writeAll: writeAll, writeIntro: writeIntro };
