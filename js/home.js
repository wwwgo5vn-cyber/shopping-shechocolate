(function () {
  var L = window.VISIT_LABELS;
  var homeImage = "images/chao-mung.jpg?v=1";
  var app = document.getElementById("app");
  var chocolate = (window.VISIT_PLACES || []).filter(function (place) {
    return place.id === "she-chocolate";
  })[0];
  var shopHref = chocolate ? "/" + chocolate.id + "/?from=home" : "/marts.html";
  document.title = L.metaTitle;
  var theme = document.querySelector('meta[name="theme-color"]');
  if (theme) theme.content = getComputedStyle(document.documentElement).getPropertyValue("--color-brand").trim();

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  app.innerHTML =
    '<div class="visit home">' +
    '<header class="visit-bar"><strong class="visit-brand"><img class="visit-flag" src="' + esc(L.flagImage) + '" alt="' + esc(L.flag) + '"><span>' + esc(L.brand) + "</span></strong></header>" +
    '<main class="visit-body">' +
    '<figure class="home-photo"><img src="' + esc(homeImage) + '" alt="' + esc(L.homeImageAlt) + '"></figure>' +
    '<p class="visit-kicker">' + esc(L.kicker) + "</p>" +
    '<h1 class="visit-title home-title">' + esc(L.homeTitle) + "</h1>" +
    '<p class="home-text">' + esc(L.homeLead) + "</p>" +
    '<p class="home-text">' + esc(L.homeBody) + "</p>" +
    '<p class="home-text">' + esc(L.homeShop) + "</p>" +
    '<p class="home-close">' + esc(L.homeClose) + "</p>" +
    '<div class="choice-list">' +
    '<a class="choice choice-shop" href="' + shopHref + '"><strong>' + esc(L.chocolateTitle) + "</strong><span>" + esc(L.chocolateBody) + "</span></a>" +
    '<a class="choice" href="marts.html"><strong>' + esc(L.giftsTitle) + "</strong><span>" + esc(L.giftsBody) + "</span></a>" +
    "</div></main></div>";

  var photo = app.querySelector(".home-photo img");
  if (photo) {
    photo.addEventListener("error", function () {
      photo.parentNode.classList.add("is-empty");
      photo.remove();
    });
  }
})();
