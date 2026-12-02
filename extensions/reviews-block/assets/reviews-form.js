const MAX_FILES = 5;
const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_VIDEO = 50 * 1024 * 1024;
const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm", "video/quicktime"];

export function openForm({el, fmt, t, cfg, root, refresh}, opener) {
  const uid = `rv${Math.random().toString(36).slice(2, 7)}`;
  let files = [];
  const dialog = el("dialog", {class: "rv-dialog rv-formdialog", "aria-labelledby": `${uid}-form-title`});
  const form = el("form", {class: "rv-form", novalidate: true});
  const formError = el("p", {class: "rv-field__error", role: "alert", hidden: true});

  const errorFor = (id) => el("p", {class: "rv-field__error", id: `${uid}-${id}-error`, hidden: true});
  const describe = (control, ...ids) => control.setAttribute("aria-describedby", ids.filter(Boolean).join(" "));
  const field = (name, label, control, {hint, required} = {}) => {
    const error = errorFor(name);
    const hintEl = hint ? el("p", {class: "rv-field__hint", id: `${uid}-${name}-hint`}, hint) : null;
    control.id = `${uid}-${name}`;
    control.name = name;
    if (required) control.setAttribute("aria-required", "true");
    describe(control, hintEl?.id, error.id);
    return {control, error, root: el("div", {class: "rv-field"}, el("label", {for: control.id}, label, required ? el("span", {"aria-hidden": "true"}, " *") : null), control, hintEl, error)};
  };

  // rating
  const ratingError = errorFor("rating");
  const ratingRow = el("div", {class: "rv-rate"}, [1, 2, 3, 4, 5].map((n) =>
    el("span", {class: "rv-rate__opt"},
      el("input", {type: "radio", name: "rating", id: `${uid}-rating-${n}`, value: n, class: "rv-sr", "aria-describedby": ratingError.id,
        onchange: () => ratingRow.querySelectorAll("label").forEach((l, i) => l.classList.toggle("is-on", i < n))}),
      el("label", {for: `${uid}-rating-${n}`}, el("span", {"aria-hidden": "true"}, "★"), el("span", {class: "rv-sr"}, fmt(t.rating_out_of, {rating: n}))))));
  const ratingField = el("fieldset", {class: "rv-field rv-field--rating"},
    el("legend", {}, t.field_rating, el("span", {"aria-hidden": "true"}, " *")), ratingRow, ratingError);

  const name = field("name", t.field_name, el("input", {type: "text", autocomplete: "name", maxlength: "60"}));
  const email = field("email", t.field_email, el("input", {type: "email", autocomplete: "email", maxlength: "120"}), {hint: t.field_email_hint, required: true});
  const title = field("title", t.field_title, el("input", {type: "text", maxlength: "100"}));
  const text = field("body", t.field_body, el("textarea", {rows: "5", maxlength: "2000"}), {required: true});
  const recommend = el("label", {class: "rv-check"}, el("input", {type: "checkbox", name: "recommend", checked: true}), el("span", {}, t.field_recommend));
  const honeypot = el("div", {hidden: true}, el("input", {type: "text", name: "website", tabindex: "-1", autocomplete: "off"}));

  // media
  const previews = el("ul", {class: "rv-previews"});
  const media = field("media", t.field_media, el("input", {type: "file", multiple: true, accept: FILE_TYPES.join(",")}), {hint: fmt(t.field_media_hint, {max: MAX_FILES})});
  media.control.removeAttribute("name");

  function renderPreviews() {
    previews.replaceChildren(...files.map((entry) =>
      el("li", {class: "rv-preview"},
        entry.file.type.startsWith("video/") ? el("video", {src: `${entry.url}#t=0.1`, preload: "metadata", muted: true, "aria-hidden": "true"}) : el("img", {src: entry.url, alt: ""}),
        el("button", {type: "button", "aria-label": fmt(t.remove_file, {name: entry.file.name}), onclick: () => {
          URL.revokeObjectURL(entry.url);
          files = files.filter((f) => f !== entry);
          renderPreviews();
          media.control.focus();
        }}, el("span", {"aria-hidden": "true"}, "×")))));
  }

  media.control.addEventListener("change", () => {
    const problems = [];
    for (const file of media.control.files) {
      if (files.length >= MAX_FILES) { problems.push(fmt(t.error_files_count, {max: MAX_FILES})); break; }
      if (!FILE_TYPES.includes(file.type)) problems.push(fmt(t.error_files_type, {name: file.name}));
      else if (file.size > (file.type.startsWith("video/") ? MAX_VIDEO : MAX_IMAGE)) problems.push(fmt(t.error_files_size, {name: file.name}));
      else files.push({file, url: URL.createObjectURL(file)});
    }
    media.control.value = "";
    renderPreviews();
    showError(media.error, media.control, [...new Set(problems)].join(" "));
  });

  const cancel = el("button", {type: "button", class: "rv-btn", onclick: () => dialog.close()}, t.cancel);
  const submit = el("button", {type: "submit", class: "rv-btn rv-btn--primary"}, t.submit);

  form.append(ratingField, name.root, email.root, title.root, text.root, recommend,
    el("div", {class: "rv-field"}, media.root, previews), honeypot, formError, el("div", {class: "rv-form__actions"}, cancel, submit));
  dialog.append(
    el("div", {class: "rv-dialog__head"},
      el("h2", {id: `${uid}-form-title`}, t.form_title),
      el("button", {type: "button", class: "rv-dialog__close", "aria-label": t.close, onclick: () => dialog.close()}, el("span", {"aria-hidden": "true"}, "×"))),
    form);

  function showError(errorEl, control, message) {
    errorEl.textContent = message;
    errorEl.hidden = !message;
    if (control) control.setAttribute("aria-invalid", message ? "true" : "false");
  }

  const messages = {rating: t.error_rating, email: t.error_email, body: t.error_body};
  function showErrors(errors) {
    showError(ratingError, null, errors.rating ? messages.rating : "");
    showError(email.error, email.control, errors.email ? messages.email : "");
    showError(text.error, text.control, errors.body ? messages.body : "");
    const first = errors.rating ? ratingRow.querySelector("input") : errors.email ? email.control : errors.body ? text.control : null;
    first?.focus();
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    formError.hidden = true;
    const values = {
      rating: Number(form.elements.rating.value) || 0,
      email: email.control.value.trim(),
      body: text.control.value.trim(),
    };
    const errors = {
      rating: values.rating < 1,
      email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email),
      body: values.body.length < 10,
    };
    showErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    submit.disabled = true;
    submit.textContent = t.submitting;
    try {
      const res = await fetch(`${cfg.proxy}/api/reviews`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          productId: cfg.productId,
          productHandle: cfg.productHandle,
          productTitle: cfg.productTitle,
          rating: values.rating,
          name: name.control.value,
          email: values.email,
          title: title.control.value,
          body: values.body,
          recommend: form.elements.recommend.checked,
          website: form.elements.website.value,
        }),
      });
      const result = await res.json().catch(() => ({}));
      if (res.status === 422) return showErrors(Object.fromEntries(Object.keys(result.errors || {}).map((k) => [k, true])));
      if (res.status === 409) throw new Error(t.error_duplicate);
      if (!res.ok) throw new Error(t.error_generic);

      let mediaFailed = false;
      if (files.length && result.uploadUrl) {
        const data = new FormData();
        files.forEach((entry) => data.append("files", entry.file));
        try {
          mediaFailed = !(await fetch(result.uploadUrl, {method: "POST", body: data})).ok;
        } catch {
          mediaFailed = true;
        }
      }
      showThanks(result.status === "published", mediaFailed);
      refresh();
    } catch (error) {
      formError.textContent = error.message === t.error_duplicate ? t.error_duplicate : t.error_generic;
      formError.hidden = false;
    } finally {
      submit.disabled = false;
      submit.textContent = t.submit;
    }
  });

  function showThanks(published, mediaFailed) {
    const close = el("button", {type: "button", class: "rv-btn rv-btn--primary", onclick: () => dialog.close()}, t.close);
    dialog.replaceChildren(el("div", {class: "rv-thanks"},
      el("h2", {id: `${uid}-form-title`}, t.thanks_title),
      el("p", {role: "status"}, published ? t.thanks_published : t.thanks_pending),
      mediaFailed ? el("p", {role: "alert"}, t.thanks_media_failed) : null,
      close));
    close.focus();
  }

  dialog.addEventListener("close", () => {
    files.forEach((entry) => URL.revokeObjectURL(entry.url));
    dialog.remove();
    (opener.isConnected ? opener : root.querySelector(".rv-btn--primary"))?.focus();
  });
  root.append(dialog);
  dialog.showModal();
}
