(function () {
  var previewBar = document.getElementById("preview-bar");
  var previewDismiss = document.getElementById("preview-dismiss");
  var storageKey = "mk-plumbing-preview-dismissed";

  try {
    if (window.sessionStorage.getItem(storageKey) === "1" && previewBar) {
      previewBar.remove();
    }
  } catch (err) {
    /* Private browsing can block storage; the bar still dismisses for this view. */
  }

  if (previewDismiss && previewBar) {
    previewDismiss.addEventListener("click", function () {
      previewBar.remove();
      try {
        window.sessionStorage.setItem(storageKey, "1");
      } catch (err) {
        /* Ignore storage failures. */
      }
    });
  }

  var navToggle = document.getElementById("nav-toggle");
  var siteNav = document.getElementById("site-nav");

  function closeNav() {
    if (!navToggle || !siteNav) return;
    navToggle.setAttribute("aria-expanded", "false");
    siteNav.classList.remove("is-open");
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener("click", function () {
      var open = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", open ? "false" : "true");
      siteNav.classList.toggle("is-open", !open);
    });

    siteNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });
  }

  var form = document.getElementById("quote-form");
  var confirmation = document.getElementById("quote-confirmation");
  var resetButton = document.getElementById("quote-reset");

  function setError(field, message) {
    var error = document.getElementById(field.id + "-error");
    if (!error) return;
    if (message) {
      field.setAttribute("aria-invalid", "true");
      error.textContent = message;
      error.hidden = false;
    } else {
      field.removeAttribute("aria-invalid");
      error.textContent = "";
      error.hidden = true;
    }
  }

  function isUkPhone(value) {
    var compact = value.replace(/[\s()-]/g, "");
    return /^(?:0\d{9,10}|\+44\d{9,10}|0044\d{9,10})$/.test(compact);
  }

  function isUkPostcode(value) {
    return /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(value.trim());
  }

  function isName(value) {
    return value.length >= 2 && value.length <= 60 && /[A-Za-z\u00C0-\u024F]/.test(value) && !/\d/.test(value);
  }

  if (form && confirmation) {
    form.querySelectorAll("input, select, textarea").forEach(function (field) {
      var clear = function () {
        if (field.getAttribute("aria-invalid") === "true") setError(field, "");
      };
      field.addEventListener("input", clear);
      field.addEventListener("change", clear);
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var name = document.getElementById("quote-name");
      var phone = document.getElementById("quote-phone");
      var postcode = document.getElementById("quote-postcode");
      var service = document.getElementById("quote-service");
      var message = document.getElementById("quote-message");
      var firstInvalid = null;

      function check(field, valid, msg) {
        setError(field, valid ? "" : msg);
        if (!valid && !firstInvalid) firstInvalid = field;
      }

      check(name, isName(name.value.trim()), "Please enter your name.");
      check(phone, isUkPhone(phone.value), "Please enter a valid UK phone number.");
      check(postcode, isUkPostcode(postcode.value), "Please enter a valid UK postcode, such as LE11 5UF.");
      check(service, service.value !== "", "Please choose a service.");
      check(message, message.value.trim().length >= 10, "Please add a brief message about the work.");

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      form.hidden = true;
      confirmation.hidden = false;
      confirmation.focus();
    });
  }

  if (resetButton && form && confirmation) {
    resetButton.addEventListener("click", function () {
      form.reset();
      form.querySelectorAll("[aria-invalid]").forEach(function (field) {
        field.removeAttribute("aria-invalid");
      });
      form.querySelectorAll(".field-error").forEach(function (error) {
        error.textContent = "";
        error.hidden = true;
      });
      confirmation.hidden = true;
      form.hidden = false;
      var name = document.getElementById("quote-name");
      if (name) name.focus();
    });
  }
})();
