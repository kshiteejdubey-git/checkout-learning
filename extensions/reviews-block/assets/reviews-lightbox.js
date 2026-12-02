export function openLightbox({el, t, stars, ago, root}, set, start, opener) {
  let index = start;
  const stage = el("div", {class: "rv-lightbox__stage"});
  const caption = el("p", {class: "rv-lightbox__caption"});
  const nav = (label, glyph, step, side) =>
    set.length > 1 ? el("button", {type: "button", class: `rv-lightbox__nav rv-lightbox__nav--${side}`, "aria-label": label, onclick: () => show(index + step)}, el("span", {"aria-hidden": "true"}, glyph)) : null;
  const dialog = el("dialog", {class: "rv-dialog rv-lightbox", "aria-label": t.media_viewer},
    el("button", {type: "button", class: "rv-lightbox__close", "aria-label": t.close, onclick: () => dialog.close()}, el("span", {"aria-hidden": "true"}, "×")),
    nav(t.previous, "‹", -1, "prev"), stage, nav(t.next, "›", 1, "next"), caption);

  function show(n) {
    index = (n + set.length) % set.length;
    const item = set[index];
    stage.replaceChildren(item.type === "video"
      ? el("video", {src: item.url, controls: true, autoplay: true, playsinline: true})
      : el("img", {src: item.url, alt: item.name}));
    caption.replaceChildren(stars(item.rating), el("span", {}, `${item.name} · ${ago(item.createdAt)}`));
  }

  dialog.addEventListener("keydown", (e) => {
    if (e.target.tagName === "VIDEO" || set.length < 2) return;
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => {
    stage.replaceChildren();
    dialog.remove();
    if (opener.isConnected) opener.focus();
  });
  root.append(dialog);
  show(index);
  dialog.showModal();
}
