// Joins the sampling steps, the 3D view and the page.

import { IMAGE, RULES, SOUND, image, sound } from "./media.js";
import { image as drawImage, sound as drawSound } from "./layout.js";
import { createLesson, element, fillTable } from "../shared/lesson.js";

const $ = (id) => document.getElementById(id);
const chosen = { rate: SOUND.rate, resolution: SOUND.depth, width: IMAGE.width, depth: IMAGE.depth };

const write = (frame) => { $("size").hidden = !frame.size.length; fillTable($("size"), frame.size); };
const lesson = createLesson({
  image: { name: "Bitmap image", rules: RULES.image, run: () => image(chosen.width, chosen.depth), picture: drawImage, write },
  sound: { name: "Sound", rules: RULES.sound, run: () => sound(chosen.rate, chosen.resolution), picture: drawSound, write },
});

const bits = (n) => `${n} bit${n > 1 ? "s" : ""}`;
const CHOICES = { rate: [SOUND.rates, (n) => `${n} kHz`], resolution: [SOUND.depths, bits], width: [IMAGE.widths, (n) => `${n} × ${n}`], depth: [IMAGE.depths, bits] };
for (const [id, [values, text]] of Object.entries(CHOICES)) {
  $(id).replaceChildren(...values.map((v) => element("option", text(v), { value: v })));
  $(id).value = chosen[id];
  // Go straight to the finished picture, so that two settings are easy to compare.
  $(id).addEventListener("change", () => { chosen[id] = Number($(id).value); lesson.reload("end", true); });
}

lesson.start();
