// A 3D stage that any visualisation can use: renderer, lights, glow, camera and
// a drawing loop that runs only while something is moving.

import * as THREE from "../vendor/three.module.min.js";
import { RoomEnvironment } from "../vendor/addons/RoomEnvironment.js";
import { EffectComposer } from "../vendor/addons/EffectComposer.js";
import { RenderPass } from "../vendor/addons/RenderPass.js";
import { UnrealBloomPass } from "../vendor/addons/UnrealBloomPass.js";
import { OutputPass } from "../vendor/addons/OutputPass.js";
import { createLogo } from "./logo.js";

export const FONT = '"Gill Sans", "Gill Sans MT", "Gill Sans Nova", Calibri, "Segoe UI", system-ui, sans-serif';
export const still = matchMedia("(prefers-reduced-motion: reduce)");
const { clamp } = THREE.MathUtils;

// What to draw at each quality level. A slow device moves down the list.
const QUALITY = [
  { glow: true, sharpness: 2 },
  { glow: true, sharpness: 1.25 },
  { glow: false, sharpness: 1.5 },
  { glow: false, sharpness: 1 },
];

// A flat, transparent picture. draw(g, width, height, ...what) runs only when "what" changes.
export class Face {
  constructor(width, height, draw) {
    this.draw = draw;
    this.canvas = document.createElement("canvas");
    this.canvas.width = Math.round(width * 128);
    this.canvas.height = Math.round(height * 128);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, depthWrite: false }));
  }
  set(...what) {
    const key = what.join("|");
    if (key === this.key) return;
    this.key = key;
    const g = this.canvas.getContext("2d");
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.draw(g, this.canvas.width, this.canvas.height, ...what);
    this.texture.needsUpdate = true;
  }
  dispose() {
    this.texture.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

// Remove an object and free what it used on the graphics card.
export function discard(object) {
  object.removeFromParent();
  object.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
}

// move(seconds, dt) is called before each picture. It returns true while anything is still moving.
// pick(raycaster) is called when someone clicks or taps the stage without dragging.
export function createStage(host, { background, move, pick, fixedLevel = null }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.domElement.setAttribute("aria-hidden", "true"); // the page says all of this in text
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  const studio = new THREE.PMREMGenerator(renderer);
  scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture; // something to reflect
  scene.environmentIntensity = 0.45;
  studio.dispose();
  const sun = new THREE.DirectionalLight("#ffffff", 1.7);
  sun.position.set(-7, 12, 14);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 300);
  const logo = createLogo(() => wake());
  camera.add(logo); // so it never turns or moves
  scene.add(camera);

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.5, 1.05)); // only colours brighter than white glow
  composer.addPass(new OutputPass());

  // ---- Camera: always far enough back to show the whole box it is given ----
  let subject = new THREE.Box3(new THREE.Vector3(-5, 0, -1), new THREE.Vector3(5, 5, 1));
  let angle = { turn: 0, elevation: 0.3 };
  const user = { turn: 0, lift: 0 };
  let flight = null; // from one view to the next, when look() is given some seconds
  function fly(dt) {
    flight.time += dt;
    const t = Math.min(1, flight.time / flight.seconds), ease = t * t * (3 - 2 * t);
    subject = new THREE.Box3(flight.box.min.clone().lerp(flight.to.min, ease), flight.box.max.clone().lerp(flight.to.max, ease));
    for (const key of ["turn", "elevation"]) angle[key] = THREE.MathUtils.lerp(flight.angle[key], flight.from[key], ease);
    if (t === 1) flight = null;
  }
  function placeCamera() {
    const e = clamp(angle.elevation + user.lift, 0.05, 1.3), a = angle.turn + user.turn;
    const back = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const right = new THREE.Vector3(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right);
    const target = subject.getCenter(new THREE.Vector3());
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), tanH = tanV * camera.aspect;
    const { min, max } = subject;
    let distance = 0;
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
      const d = new THREE.Vector3(x, y, z).sub(target);
      distance = Math.max(distance, Math.abs(d.dot(right)) / tanH + d.dot(back), Math.abs(d.dot(up)) / tanV + d.dot(back));
    }
    camera.position.copy(target).addScaledVector(back, distance * 1.03);
    camera.lookAt(target);
  }

  // ---- Drawing ----
  let request = 0, previous = 0, seconds = 0, level = 0, slow = 0;
  function wake() {
    if (!request) { previous = performance.now(); request = requestAnimationFrame(tick); }
  }
  function setLevel(n) {
    level = n;
    slow = 0;
    const ratio = Math.min(devicePixelRatio, QUALITY[n].sharpness);
    renderer.setPixelRatio(ratio);
    composer.setPixelRatio(ratio);
  }
  function tick(ms) {
    request = 0;
    const gap = Math.max(0, (ms - previous) / 1000), dt = Math.min(0.1, gap);
    previous = ms;
    seconds += dt;
    const moving = move(seconds, dt) || flight !== null;
    if (flight) fly(dt);
    placeCamera();
    if (QUALITY[level].glow) composer.render(dt); else renderer.render(scene, camera);
    if (gap < 1) slow = gap > 1 / 28 ? slow + 1 : Math.max(0, slow - 1);
    if (fixedLevel === null && slow > 20 && level < QUALITY.length - 1) setLevel(level + 1);
    if (moving) request = requestAnimationFrame(tick);
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    logo.place(camera, w, h);
    wake();
  }
  setLevel(fixedLevel ?? 0);
  new ResizeObserver(resize).observe(host);
  resize();

  // Drag to look from another side, double-click to go back. A finger moving up or down still scrolls the page.
  const canvas = renderer.domElement;
  let down = null;
  canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointermove", (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    user.turn = clamp(user.turn - e.movementX * 0.005, -0.7, 0.7);
    if (e.pointerType === "mouse") user.lift = clamp(user.lift + e.movementY * 0.004, -0.25, 0.8);
    wake();
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!pick || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const box = canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
    pick(ray);
  });
  canvas.addEventListener("dblclick", () => { Object.assign(user, { turn: 0, lift: 0 }); wake(); });

  return { scene, wake, look(box, from, seconds = 0) {
    if (seconds && !still.matches) flight = { box: subject, angle: { ...angle }, to: box, from, seconds, time: 0 };
    else { flight = null; subject = box; angle = { ...from }; }
    wake();
  } };
}
