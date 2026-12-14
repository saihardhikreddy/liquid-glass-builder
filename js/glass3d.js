// A real 3D glass tile in Three.js: physical transmission, rounded box, spring-driven tilt.
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Spring } from "/lib/liquid-glass.js";
import { plainBackdrop } from "/js/backdrops.js";

export function mountGlass3D(el, THREE) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  // Backdrop plane, painted with the same procedural art as the 2D demos.
  const bg = document.createElement("canvas");
  bg.width = 1600; bg.height = 1000;
  const ctx = bg.getContext("2d");
  plainBackdrop({ color: "#0b0b0d", cols: 40, rows: 25, cell: 40 })(ctx, 1600, 1000);
  const tex = new THREE.CanvasTexture(bg);
  tex.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshBasicMaterial({ map: tex }));
  plane.position.z = -2.5;
  scene.add(plane);

  const glass = new THREE.MeshPhysicalMaterial({
    transmission: 1, roughness: 0.08, thickness: 0.6, ior: 1.45, dispersion: 0.3,
    clearcoat: 1, clearcoatRoughness: 0.05, color: 0xffffff, specularIntensity: 1,
  });
  const tile = new THREE.Mesh(new RoundedBoxGeometry(3.6, 2.2, 0.5, 8, 0.48), glass);
  scene.add(tile);

  const pills = [];
  for (const [x, y, s] of [[-2.9, 1.3, 0.55], [2.8, -1.25, 0.42]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(s, 48, 32), glass);
    m.position.set(x, y, 0.6);
    scene.add(m);
    pills.push(m);
  }

  const rx = new Spring(0, [6, 0.5]), ry = new Spring(0, [6, 0.5]);
  let pointer = false, visible = true, running = false, t = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  el.addEventListener("pointermove", (e) => {
    const b = el.getBoundingClientRect();
    ry.to(((e.clientX - b.left) / b.width - 0.5) * 0.9);
    rx.to(((e.clientY - b.top) / b.height - 0.5) * 0.6);
    pointer = true;
    start();
  });
  el.addEventListener("pointerleave", () => { rx.to(0); ry.to(0); pointer = false; });

  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w < 600 ? 52 : 35;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  new ResizeObserver(resize).observe(el);

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    t += dt;
    rx.step(dt); ry.step(dt);
    const drift = reduce ? 0 : Math.sin(t * 0.6) * 0.12;
    tile.rotation.set(rx.x, ry.x + drift, 0);
    pills.forEach((p, i) => (p.position.y += Math.sin(t * 0.9 + i * 2) * (reduce ? 0 : 0.002)));
    renderer.render(scene, camera);
    // Sleep when offscreen, or when nothing moves under reduced motion.
    if (!visible || (reduce && !pointer && rx.idle && ry.idle)) stop();
  }
  function start() {
    if (running || !visible) return;
    running = true;
    last = performance.now();
    renderer.setAnimationLoop(loop);
  }
  function stop() { renderer.setAnimationLoop(null); running = false; }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(el);
  resize();
  start();
}
