// A way back to the syllabus map. Add <script type="module" src=".../visualise/shared/back.js"></script> to a page.
// The map opens our pages with ?topic=binary-search in the address, and the link then goes back to that topic.

const id = new URLSearchParams(location.search).get("topic") ?? "", MAP = new URL("../map/", import.meta.url);

async function add() {
  const scene = document.querySelector(".scene"), bar = document.querySelector("#top"); // our 3D pages, or the bar on the practice pages
  let text = "Syllabus map";
  if (id) {
    const { topics } = await import("../map/syllabus.js");
    if (!topics.has(id)) return;
    text = `${topics.get(id).name} on the map`;
    MAP.hash = id;
  } else if (!scene) return;
  const link = Object.assign(document.createElement("a"), { href: MAP.href, textContent: `\u2190 ${text}` });
  link.style.cssText = `color:${scene ? "#fff" : "inherit"};font-size:16px;text-underline-offset:3px;display:inline-flex;align-items:center;min-height:44px;` + (scene ? `position:absolute;z-index:1;left:22px;top:${scene.querySelector("button") ? 108 : 50}px` : "");
  if (scene) { link.className = "back"; scene.append(link); } else bar?.append(link);
}
add();
