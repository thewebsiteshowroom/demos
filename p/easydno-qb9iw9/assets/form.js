/* DNO application form.
   PREVIEW_MODE = true: the form never posts anywhere. It validates, shows a summary and lets the
   visitor download the submission as JSON (for testing the draft-preparation script).
   Set PREVIEW_MODE = false when api/submit.php is installed on the host, so the form posts normally. */
(function () {
  "use strict";
  var PREVIEW_MODE = true;
  var form = document.getElementById("dno-form");
  if (!form) return;
  var errorsBox = document.getElementById("form-errors");
  var result = document.getElementById("result");
  var resultText = document.getElementById("result-text");
  var lastSubmission = null;

  var LABELS = [
    ["application_type", "Application type"], ["work_description", "Description of work"],
    ["full_name", "Full name"], ["company", "Company"], ["email", "Email"], ["phone", "Phone"],
    ["contact_address", "Postal address"], ["applicant_role", "Role"], ["preferred_contact", "Preferred contact"],
    ["site_address", "Site address"], ["site_postcode", "Site postcode"], ["site_nation", "Nation"],
    ["property_type", "Property type"], ["property_registered", "Registered with Land Registry"], ["title_number", "Title number"],
    ["dno_known", "DNO (if known)"],
    ["existing_supply", "Existing supply"], ["mpan", "MPAN"], ["supply_phase", "Supply type"], ["phase_change", "Supply type change"],
    ["existing_capacity", "Existing supply size"], ["requested_capacity", "Supply size / load needed"], ["num_connections", "Number of supplies / meters"],
    ["existing_meter_location", "Existing meter location"],
    ["equipment_type", "Equipment"], ["equipment_make_model", "Make and model"], ["equipment_rating", "Size / rating"],
    ["equipment_quantity", "Number of units"], ["install_status", "Installation status"], ["installer", "Installer"], ["equipment_location", "Equipment location"],
    ["lr_permission", "Permission to obtain Land Registry title plan"], ["meter_position", "Meter position"], ["plan_notes", "Plan notes"],
    ["sketch_filename", "Attached file"],
    ["target_date", "When needed"], ["planning_status", "Planning permission"], ["additional_info", "Other information"],
    ["ack_fees", "Acknowledged: £249.00 excludes DNO admin and other fees; DNO charges at least an admin fee"],
    ["ack_review", "Acknowledged: draft sent for review before submission"], ["privacy", "Agreed to use of details"]
  ];

  function fieldWrap(el) { return el.closest(".field") || el.closest("fieldset"); }

  function validate() {
    var problems = [];
    form.querySelectorAll(".invalid").forEach(function (n) { n.classList.remove("invalid"); });
    form.querySelectorAll(".error[data-auto]").forEach(function (n) { n.remove(); });
    function fail(el, msg) {
      problems.push({ el: el, msg: msg });
      var w = fieldWrap(el); if (w) w.classList.add("invalid");
    }
    var type = form.querySelector("input[name=application_type]:checked");
    if (!type) fail(form.querySelector("input[name=application_type]"), "Choose the type of application.");
    form.querySelectorAll("[required]").forEach(function (el) {
      if (el.type === "radio") return;
      if (el.type === "checkbox") { if (!el.checked) fail(el, el.labels[0].textContent.replace("*", "").trim()); return; }
      if (!el.value.trim()) fail(el, "Fill in: " + el.labels[0].childNodes[0].textContent.trim() + ".");
    });
    var email = form.elements.email;
    if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) fail(email, "Enter a valid email address.");
    var pc = form.elements.site_postcode.value.trim().toUpperCase();
    if (pc && !/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/.test(pc)) fail(form.elements.site_postcode, "Enter a valid UK postcode.");
    var mpan = form.elements.mpan.value.replace(/\s|-/g, "");
    if (mpan && !/^\d{13}$/.test(mpan) && !/^\d{21}$/.test(mpan)) fail(form.elements.mpan, "An MPAN is 13 digits (sometimes written with extra digits before it). Leave it blank if you are not sure.");
    var f = form.elements.sketch.files[0];
    if (f) {
      if (f.size > 8 * 1024 * 1024) fail(form.elements.sketch, "The attached file is larger than 8 MB.");
      if (!/\.(jpe?g|png|pdf)$/i.test(f.name)) fail(form.elements.sketch, "Attach a JPG, PNG or PDF file.");
    }
    if (problems.length) {
      var ul = errorsBox.querySelector("ul"); ul.innerHTML = "";
      problems.forEach(function (p) { var li = document.createElement("li"); li.textContent = p.msg; ul.appendChild(li); });
      errorsBox.hidden = false;
      errorsBox.focus();
      return false;
    }
    errorsBox.hidden = true;
    return true;
  }

  function collect() {
    var fd = new FormData(form), data = {};
    fd.forEach(function (v, k) { if (typeof v === "string") data[k] = v.trim(); });
    ["lr_permission", "ack_fees", "ack_review", "privacy"].forEach(function (k) { data[k] = form.elements[k].checked ? "Yes" : "No"; });
    var f = form.elements.sketch.files[0];
    data.sketch_filename = f ? f.name : "";
    data.site_postcode = (data.site_postcode || "").toUpperCase();
    data.submitted_at = new Date().toISOString();
    data.service_fee = "£249.00";
    delete data.website; delete data.sketch;
    return data;
  }

  function summary(d) {
    var lines = ["DNO application request", "Service fee: £249.00 (does not include any DNO admin or other fees; the DNO will charge at least an admin fee)", ""];
    LABELS.forEach(function (p) { if (d[p[0]]) lines.push(p[1] + ": " + d[p[0]]); });
    return lines.join("\n");
  }

  form.addEventListener("submit", function (e) {
    if (form.elements.website.value) { e.preventDefault(); return; }
    if (!validate()) { e.preventDefault(); return; }
    if (!PREVIEW_MODE) return; // normal post to api/submit.php
    e.preventDefault();
    lastSubmission = collect();
    resultText.value = summary(lastSubmission);
    result.hidden = false;
    result.focus();
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.getElementById("download-json").addEventListener("click", function () {
    if (!lastSubmission) return;
    var blob = new Blob([JSON.stringify(lastSubmission, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "dno-submission-" + (lastSubmission.site_postcode || "sample").replace(/\s+/g, "") + ".json";
    document.body.appendChild(a); a.click(); a.remove();
  });
  document.getElementById("copy-text").addEventListener("click", function () {
    resultText.select();
    try { navigator.clipboard.writeText(resultText.value); } catch (err) { document.execCommand("copy"); }
  });
  document.getElementById("edit-again").addEventListener("click", function () {
    result.hidden = true; form.scrollIntoView({ behavior: "smooth" });
  });
})();
