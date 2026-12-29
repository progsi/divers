"use strict";
// Renders examples.json. Edit that file to change songs, labels, start times (seconds) and notes.
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

let stopCurrent = null; // only one player at a time

function card(video, label, subtitle) {
  const id = encodeURIComponent(video.youtube_id);
  const start = Number(video.start) || 0;
  const frame = el("div", { className: "frame" });

  const showPreview = () => {
    const button = el("button", { type: "button" },
      el("img", { src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, alt: "", loading: "lazy" }));
    button.setAttribute("aria-label", `Play ${video.title}`);
    button.addEventListener("click", play);
    frame.replaceChildren(button);
  };
  const play = () => {
    if (stopCurrent) stopCurrent();
    stopCurrent = showPreview;
    const player = el("iframe", {
      title: video.title,
      allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
      referrerPolicy: "strict-origin-when-cross-origin", // YouTube rejects embeds without a referrer
      src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&start=${start}`,
    });
    frame.replaceChildren(player);
    player.focus();
  };
  showPreview();

  const caption = el("figcaption", {}, el("b", { textContent: label }));
  if (subtitle) caption.append(el("div", { textContent: subtitle }));
  caption.append(el("a", {
    href: `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ""}`,
    textContent: video.title,
  }));
  if (video.note) caption.append(el("p", { textContent: video.note }));
  return el("figure", { className: "card" }, frame, caption);
}

function bySong(songs) {
  return songs.map((song) => el("section", { className: "group" },
    el("h3", { textContent: song.title }),
    el("p", { textContent: `${song.artist} · clique ${song.clique} (${song.split})` }),
    el("div", { className: "song" },
      el("div", { className: "refs" },
        el("h4", { textContent: "From Discogs-VI-YT" }),
        ...song.references.map((v) => card(v, v.performer))),
      el("div", { className: "new" },
        el("h4", { textContent: "New in DiVers" }),
        el("div", { className: "grid" }, ...song.versions.map((v) => card(v, v.type)))))));
}

function byType(songs) {
  const groups = new Map();
  for (const song of songs)
    for (const v of song.versions) {
      if (!groups.has(v.type)) groups.set(v.type, []);
      groups.get(v.type).push(card(v, song.title, song.artist));
    }
  return [...groups].sort((a, b) => b[1].length - a[1].length).map(([type, cards]) =>
    el("section", { className: "group" },
      el("h3", { textContent: type }), el("p"),
      el("div", { className: "grid" }, ...cards)));
}

async function main() {
  const target = document.getElementById("examples");
  let data;
  try {
    const response = await fetch("examples.json");
    if (!response.ok) throw new Error(response.status);
    data = await response.json();
  } catch (error) {
    target.replaceChildren(el("p", { textContent: "The examples could not be loaded. If you opened this file directly, serve the folder with a local web server instead." }));
    return;
  }
  const views = { "by-song": bySong, "by-type": byType };
  const show = (name) => {
    stopCurrent = null;
    for (const key of Object.keys(views))
      document.getElementById(key).setAttribute("aria-pressed", String(key === name));
    target.replaceChildren(...views[name](data.songs));
  };
  for (const key of Object.keys(views))
    document.getElementById(key).addEventListener("click", () => show(key));
  show("by-song");
}
main();
