(function () {
  var L = window.VISIT_LABELS || {};

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function homeUrl() {
    return window.location.origin + "/";
  }

  function icon() {
    return (
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.4L6 20V5.5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>' +
      "</svg>"
    );
  }

  function buttonHtml() {
    if (!L.saveLink) return "";
    return (
      '<button class="save-link" type="button" data-action="save-link" aria-label="' +
      esc(L.saveLinkHint || L.saveLink) +
      '">' +
      icon() +
      "<span>" +
      esc(L.saveLink) +
      "</span></button>"
    );
  }

  function showToast(message) {
    if (!message) return;
    var old = document.querySelector(".visit-toast");
    if (old) old.remove();
    var toast = document.createElement("div");
    toast.className = "visit-toast";
    toast.setAttribute("role", "status");
    toast.textContent = message;
    document.body.appendChild(toast);
    window.setTimeout(function () {
      toast.classList.add("is-out");
      window.setTimeout(function () {
        toast.remove();
      }, 220);
    }, 1800);
  }

  function copyLegacy(url) {
    return new Promise(function (resolve, reject) {
      var input = document.createElement("input");
      input.value = url;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.left = "0";
      input.style.top = "0";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.focus();
      input.select();
      input.setSelectionRange(0, input.value.length);
      try {
        if (!document.execCommand("copy")) throw new Error("copy");
        resolve();
      } catch (error) {
        reject(error);
      } finally {
        input.remove();
      }
    });
  }

  function copyLink(url) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(url).catch(function () {
        return copyLegacy(url);
      });
    }
    return copyLegacy(url);
  }

  function saveLink() {
    var url = homeUrl();
    var title = L.brand || "Visit Da Nang";
    var text = L.saveLinkShareText || title;
    if (navigator.share) {
      navigator
        .share({ title: title, text: text, url: url })
        .then(function () {
          showToast(L.saveLinkShared || L.saveLinkDone);
        })
        .catch(function (error) {
          if (error && error.name === "AbortError") return;
          copyLink(url)
            .then(function () {
              showToast(L.saveLinkDone);
            })
            .catch(function () {
              showToast(L.saveLinkFail);
            });
        });
      return;
    }
    copyLink(url)
      .then(function () {
        showToast(L.saveLinkDone);
      })
      .catch(function () {
        showToast(L.saveLinkFail);
      });
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-action='save-link']");
    if (!button) return;
    event.preventDefault();
    saveLink();
  });

  window.VISIT_SAVE = {
    buttonHtml: buttonHtml,
    homeUrl: homeUrl
  };
})();
