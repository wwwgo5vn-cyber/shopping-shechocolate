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

  function choiceArrow() {
    return '<span class="choice-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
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

  app.innerHTML =
    '<div class="visit home">' +
    '<header class="visit-bar"><div class="visit-brand-row"><strong class="visit-brand"><img class="visit-flag" src="' + esc(L.flagImage) + '" alt="' + esc(L.flag) + '"><span>' + esc(L.brand) + "</span></strong>" +
    (window.VISIT_SAVE ? window.VISIT_SAVE.buttonHtml() : "") +
    "</div></header>" +
    '<main class="visit-body">' +
    '<figure class="home-photo"><img src="' + esc(homeImage) + '" alt="' + esc(L.homeImageAlt) + '"></figure>' +
    '<p class="visit-kicker">' + esc(L.kicker) + "</p>" +
    '<h1 class="visit-title home-title">' + esc(L.homeTitle) + "</h1>" +
    '<p class="home-text">' + esc(L.homeLead) + "</p>" +
    '<p class="home-text">' + esc(L.homeBody) + "</p>" +
    '<p class="home-text">' + esc(L.homeShop) + "</p>" +
    '<p class="home-close">' + esc(L.homeClose) + "</p>" +
    '<div class="choice-list">' +
    '<a class="choice choice-shop" href="' + shopHref + '"><span class="choice-copy"><strong>' + esc(L.chocolateTitle) + "</strong><span>" + esc(L.chocolateBody) + "</span></span>" + choiceArrow() + "</a>" +
    '<a class="choice" href="marts.html"><span class="choice-copy"><strong>' + esc(L.giftsTitle) + "</strong><span>" + esc(L.giftsBody) + "</span></span>" + choiceArrow() + "</a>" +
    "</div></main>" + visitFooter() + "</div>";

  var photo = app.querySelector(".home-photo img");
  if (photo) {
    photo.addEventListener("error", function () {
      photo.parentNode.classList.add("is-empty");
      photo.remove();
    });
  }
})();
