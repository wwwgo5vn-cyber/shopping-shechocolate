(function () {
  var L = window.VISIT_LABELS;
  var app = document.getElementById("app");
  var tag = "all";
  var userPos = null;
  var locating = false;
  var locationNote = "";
  document.title = L.martsTitle + " — " + L.brand;
  var theme = document.querySelector('meta[name="theme-color"]');
  if (theme) theme.content = getComputedStyle(document.documentElement).getPropertyValue("--color-brand").trim();

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function phoneHref(value) {
    var digits = String(value || "").replace(/\D/g, "");
    if (digits.charAt(0) === "0") digits = "84" + digits.slice(1);
    return "tel:+" + digits;
  }

  function visitFooter() {
    return (
      '<footer class="visit-foot"><strong>' + esc(L.footerCompany) + "</strong>" +
      "<p>" + esc(L.footerLicense) + "</p>" +
      "<p>" + esc(L.footerTax) + "</p>" +
      '<p><a href="' + esc(phoneHref(L.footerPhone)) + '">' + esc(L.footerPhone) + "</a></p>" +
      "<p>" + esc(L.footerAddress) + "</p>" +
      '<p><a href="mailto:' + esc(L.footerEmail) + '">' + esc(L.footerEmail) + "</a></p></footer>"
    );
  }

  function distanceMeters(from, to) {
    var earth = 6371000;
    var lat1 = from.lat * Math.PI / 180;
    var lat2 = to.lat * Math.PI / 180;
    var dLat = (to.lat - from.lat) * Math.PI / 180;
    var dLng = (to.lng - from.lng) * Math.PI / 180;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * earth * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function formatDistance(meters) {
    if (meters < 1000) return Math.max(1, Math.round(meters)) + " " + L.meterUnit;
    return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(meters / 1000) + " " + L.kmUnit;
  }

  function places() {
    var list = (window.VISIT_PLACES || []).filter(function (place) {
      return tag === "all" || place.tags.indexOf(tag) !== -1;
    }).map(function (place) {
      var meters = null;
      if (userPos && place.lat != null && place.lng != null) meters = distanceMeters(userPos, place);
      return {
        id: place.id,
        name: place.name,
        area: place.area,
        summary: place.summary,
        tags: place.tags,
        shop: place.shop,
        mapsUrl: place.mapsUrl || "",
        image: place.image || "",
        lat: place.lat,
        lng: place.lng,
        meters: meters
      };
    });
    if (!userPos) return list;
    return list.sort(function (a, b) {
      if (a.meters == null && b.meters == null) return 0;
      if (a.meters == null) return 1;
      if (b.meters == null) return -1;
      return a.meters - b.meters;
    });
  }

  function render() {
    var chips = '<button class="tag' + (tag === "all" ? " is-active" : "") + '" type="button" data-tag="all">' + esc(L.allTags) + "</button>";
    window.VISIT_TAGS.forEach(function (id) {
      chips += '<button class="tag' + (tag === id ? " is-active" : "") + '" type="button" data-tag="' + esc(id) + '">' + esc(L.tags[id]) + "</button>";
    });
    var list = places();
    var rank = 0;
    var cards = list.length
      ? list.map(function (place) {
          var tags = place.tags.map(function (id) {
            return '<span class="place-tag">' + esc(L.tags[id] || id) + "</span>";
          }).join("");
          var shopLabel = place.id === "she-chocolate" ? L.enterShop : L.viewIntro;
          var shop = place.shop
            ? '<a class="action-shop" href="/' + encodeURIComponent(place.id) + '/?from=marts">' + esc(shopLabel) + "</a>"
            : "";
          var badge = "";
          var distance = "";
          if (place.meters != null) {
            rank += 1;
            badge = '<span class="place-rank">' + rank + "</span>";
            distance = '<p class="place-distance">' + esc(L.distancePrefix) + " " + esc(formatDistance(place.meters)) + "</p>";
          }
          var photo = place.image
            ? '<img src="/images/' + esc(place.image) + '" alt="' + esc(place.name) + '">'
            : "";
          var photoClass = "place-photo" + (place.image ? "" : " is-empty");
          var mapAddress = /\d/.test(place.summary || "") ? place.summary : (place.area || place.summary);
          var mapHint = String(L.mapPreviewHint || "").replace("{name}", place.name);
          var mapEmbed = place.lat != null && place.lng != null
            ? "https://maps.google.com/maps?q=" + encodeURIComponent(place.lat + "," + place.lng) + "&z=15&hl=vi&output=embed"
            : "";
          var mapBlock = place.mapsUrl
            ? '<div class="place-map">' +
              '<div class="place-map-frame' + (mapEmbed ? "" : " is-empty") + '">' +
              (mapEmbed
                ? '<iframe src="' + esc(mapEmbed) + '" title="' + esc(mapHint) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" tabindex="-1"></iframe>'
                : '<span class="place-map-fallback" aria-hidden="true"></span>') +
              "</div>" +
              '<div class="place-map-meta" aria-hidden="true">' +
              "<strong>" + esc(L.mapPreviewLabel) + "</strong>" +
              '<span class="place-map-address">' + esc(mapAddress) + "</span>" +
              '<span class="place-map-go">' + esc(L.mapPreviewGo) + "</span>" +
              "</div>" +
              '<a class="place-map-hit" href="' + esc(place.mapsUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(mapHint) + '"></a>' +
              "</div>"
            : "";
          var actions = shop
            ? '<div class="place-actions">' + shop + "</div>"
            : "";
          return (
            '<article class="place' + (mapBlock ? " has-map" : "") + '"><figure class="' + photoClass + '">' + photo + "</figure>" +
            '<div class="place-copy"><h2>' + badge + esc(place.name) + "</h2>" +
            '<p class="place-area">' + esc(place.area) + "</p>" +
            distance +
            '<p class="place-summary">' + esc(place.summary) + "</p>" +
            '<div class="place-tags">' + tags + "</div>" +
            actions +
            "</div>" + mapBlock + "</article>"
          );
        }).join("")
      : '<p class="empty-tag">' + esc(L.emptyTag) + "</p>";
    var missingCoords = userPos && list.some(function (place) { return place.meters == null; }) && list.some(function (place) { return place.meters != null; });
    var notes = locationNote ? '<p class="rank-note">' + esc(locationNote) + "</p>" : "";
    if (userPos && list.some(function (place) { return place.meters != null; })) {
      notes += '<p class="rank-note">' + esc(L.rankedInTag) + "</p>";
    }
    if (missingCoords) notes += '<p class="rank-note">' + esc(L.locationNoCoords) + "</p>";
    app.innerHTML =
      '<div class="visit">' +
      '<header class="visit-bar"><div class="visit-brand-row"><a class="visit-brand" href="index.html"><img class="visit-flag" src="' + esc(L.flagImage) + '" alt="' + esc(L.flag) + '"><span>' + esc(L.brand) + "</span></a>" +
      (window.VISIT_SAVE ? window.VISIT_SAVE.buttonHtml() : "") +
      "</div></header>" +
      '<main class="visit-body"><h1 class="visit-title">' + esc(L.martsTitle) + "</h1>" +
      '<p class="visit-lead">' + esc(L.martsLead) + "</p>" +
      '<div class="tag-row">' + chips + "</div>" +
      '<button class="near-rank" type="button" data-near="1"' + (locating ? " disabled" : "") + ">" + esc(locating ? L.locating : L.nearRank) + "</button>" +
      notes +
      '<div class="place-list">' + cards + "</div></main>" + visitFooter() + "</div>";
  }

  app.addEventListener("click", function (event) {
    var near = event.target.closest("[data-near]");
    if (near) {
      if (locating) return;
      if (!navigator.geolocation) {
        locationNote = L.locationDenied;
        render();
        return;
      }
      locating = true;
      locationNote = "";
      render();
      navigator.geolocation.getCurrentPosition(function (position) {
        locating = false;
        userPos = { lat: position.coords.latitude, lng: position.coords.longitude };
        locationNote = "";
        render();
      }, function () {
        locating = false;
        locationNote = L.locationDenied;
        render();
      }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
      return;
    }
    var button = event.target.closest("[data-tag]");
    if (!button) return;
    tag = button.getAttribute("data-tag");
    render();
  });

  render();
})();
