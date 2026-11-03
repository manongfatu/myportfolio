/* three.js background — a soft, slow particle wave field.
   Theme-aware, pauses when the tab is hidden, honours the Motion toggle. */
(function () {
  var canvas = document.getElementById("bg-canvas");
  if (!canvas || typeof THREE === "undefined") { if (canvas) canvas.style.display = "none"; return; }

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: "low-power" });
  } catch (e) { canvas.style.display = "none"; return; }

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  camera.position.set(0, 9, 26);
  camera.lookAt(0, 3, 0);

  var COLS = 150, ROWS = 70, GAP = 0.62;
  var count = COLS * ROWS;
  var pos = new Float32Array(count * 3);
  var k = 0;
  for (var r = 0; r < ROWS; r++) {
    for (var c = 0; c < COLS; c++) {
      pos[k++] = (c - COLS / 2) * GAP;
      pos[k++] = 0;
      pos[k++] = (r - ROWS / 2) * GAP - 6;
    }
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));

  var uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uA: { value: new THREE.Color("#8a98ff") },
    uB: { value: new THREE.Color("#ffab66") },
    uSize: { value: 2.4 },
    uAlpha: { value: 0.9 }
  };
  var mat = new THREE.ShaderMaterial({
    uniforms: uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: [
      "uniform float uTime; uniform vec2 uMouse; uniform float uSize;",
      "varying float vH; varying float vFade;",
      "void main(){",
      "  vec3 p = position;",
      "  float w = sin(p.x*0.28 + uTime*0.55) * 0.9 + cos(p.z*0.33 + uTime*0.42) * 0.9;",
      "  w += sin((p.x+p.z)*0.16 + uTime*0.3) * 1.2;",
      "  float d = distance(p.xz, uMouse * vec2(26.0, 18.0));",
      "  w += exp(-d*0.12) * 1.8 * sin(uTime*1.4 - d*0.7);",
      "  p.y = w;",
      "  vH = (w + 3.0) / 6.0;",
      "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
      "  vFade = smoothstep(70.0, 12.0, -mv.z);",
      "  gl_PointSize = uSize * (34.0 / -mv.z) * (0.6 + vH * 0.8);",
      "  gl_Position = projectionMatrix * mv;",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform vec3 uA; uniform vec3 uB; uniform float uAlpha;",
      "varying float vH; varying float vFade;",
      "void main(){",
      "  float d = length(gl_PointCoord - 0.5);",
      "  if (d > 0.5) discard;",
      "  float a = smoothstep(0.5, 0.15, d) * vFade * uAlpha;",
      "  vec3 col = mix(uA, uB, smoothstep(0.55, 0.95, vH));",
      "  gl_FragColor = vec4(col, a);",
      "}"
    ].join("\n")
  });
  var points = new THREE.Points(geo, mat);
  scene.add(points);

  function applyTheme() {
    var light = document.documentElement.getAttribute("data-theme") === "light";
    uniforms.uA.value.set(light ? "#3a4ae0" : "#8a98ff");
    uniforms.uB.value.set(light ? "#d9650f" : "#ffab66");
    uniforms.uAlpha.value = light ? 0.8 : 0.9;
    uniforms.uSize.value = light ? 2.8 : 2.4;
    if (!running) renderOnce();
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, w < 720 ? 1.25 : 1.6);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 720 ? 70 : 55;
    camera.updateProjectionMatrix();
  }

  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", function (e) {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  var running = false, raf = 0, last = performance.now(), t = 0, scrollY = 0;

  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    scrollY += ((window.scrollY || 0) - scrollY) * 0.06;
    uniforms.uTime.value = t;
    uniforms.uMouse.value.set(mouse.x, mouse.y);
    camera.position.x = mouse.x * 2.2;
    camera.position.y = 9 + mouse.y * -1.2 - Math.min(scrollY * 0.0016, 3.5);
    camera.lookAt(0, 3, 0);
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }
  function renderOnce() { frame(performance.now()); }
  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function motionOff() {
    var d = document.documentElement;
    var m = d.getAttribute("data-motion");
    if (m === "off") return true;
    if (m === "on") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function sync() {
    if (motionOff() || document.hidden) { stop(); renderOnce(); } else start();
  }

  resize();
  applyTheme();
  sync();
  window.addEventListener("resize", function () { resize(); if (!running) renderOnce(); });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("themeChanged", applyTheme);
  window.addEventListener("motionChanged", sync);
})();
