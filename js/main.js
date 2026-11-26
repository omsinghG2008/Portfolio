/* ==========================================================================
   SCRIPT  (one small module per feature, same pattern as NEXERA)
     1. Helpers   2. Clock   3. Progress + scroll-spy   4. Reveal
     5. Pointer effects (glow, tilt, magnet)   6. Copy buttons
     7. Theme switcher (4 themes)   8. Agency links   9. 3D background
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- 1. Helpers ---------- */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) =>
    Array.from(root.querySelectorAll(selector));
  const reduced = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = () =>
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- 2. Live clock (India time) ---------- */
  const clock = $("#clock");
  const tick = () => {
    clock.textContent = new Date().toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };
  tick();
  setInterval(tick, 15000);

  /* ---------- 3. Reading progress and active section ---------- */
  const bar = $(".top");
  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty(
        "--p",
        max > 0 ? (window.scrollY / max).toFixed(4) : 0,
      );
      queued = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const links = $$(".nav a");
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) =>
          a.toggleAttribute(
            "aria-current",
            a.getAttribute("href") === "#" + entry.target.id,
          ),
        );
      });
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  $$("main section[id]").forEach((section) => spy.observe(section));

  /* ---------- 4. Reveal on scroll ---------- */
  if (!reduced() && "IntersectionObserver" in window) {
    const seen = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((entry) => {
            entry.target.classList.add("in");
            seen.unobserve(entry.target);
          });
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" },
    );
    $$(".reveal").forEach((el) => seen.observe(el));
  } else {
    $$(".reveal").forEach((el) => el.classList.add("in"));
  }

  /* ---------- 5. Pointer effects: card glow, photo tilt, magnetic buttons ---------- */
  const marquee = $("#marquee");
  marquee.innerHTML += marquee.innerHTML; // doubled so the loop is seamless

  if (fine() && !reduced()) {
    let frame = 0,
      last = null;
    const MAX_TILT = 7;
    document.addEventListener(
      "pointermove",
      (event) => {
        last = event;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          const t = last.target instanceof Element ? last.target : null;
          if (!t) return;
          const card = t.closest(".card");
          if (card) {
            const b = card.getBoundingClientRect();
            card.style.setProperty("--mx", last.clientX - b.left + "px");
            card.style.setProperty("--my", last.clientY - b.top + "px");
          }
          const tilt = t.closest("[data-tilt]");
          if (tilt) {
            const b = tilt.getBoundingClientRect();
            tilt.style.setProperty(
              "--ry",
              (
                ((last.clientX - b.left) / b.width - 0.5) *
                MAX_TILT *
                2
              ).toFixed(2) + "deg",
            );
            tilt.style.setProperty(
              "--rx",
              (
                -((last.clientY - b.top) / b.height - 0.5) *
                MAX_TILT *
                2
              ).toFixed(2) + "deg",
            );
          }
          const btn = t.closest(".btn");
          if (btn) {
            const b = btn.getBoundingClientRect();
            const pull = (d) => Math.max(-8, Math.min(8, d * 0.18));
            btn.style.setProperty(
              "--tx",
              pull(last.clientX - b.left - b.width / 2) + "px",
            );
            btn.style.setProperty(
              "--ty",
              pull(last.clientY - b.top - b.height / 2) + "px",
            );
          }
        });
      },
      { passive: true },
    );
    document.addEventListener(
      "pointerout",
      (event) => {
        if (!(event.target instanceof Element)) return;
        [
          ["[data-tilt]", ["--rx", "--ry"]],
          [".btn", ["--tx", "--ty"]],
        ].forEach(([sel, names]) => {
          const el = event.target.closest(sel);
          if (el && !el.contains(event.relatedTarget))
            names.forEach((n) => el.style.removeProperty(n));
        });
      },
      { passive: true },
    );
  }

  /* ---------- 6. Copy buttons ---------- */
  $$(".copy").forEach((button) => {
    button.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      const old = button.textContent;
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = "Copied ✓";
      } catch (error) {
        button.textContent = "Press ⌘/Ctrl+C";
      }
      setTimeout(() => {
        button.textContent = old;
      }, 1600);
    });
  });

  /* ---------- 7. Theme switcher (3 light themes + 1 dark, remembered between visits) ----------
     Each name matches a  :root[data-theme="..."]  block in css/style.css
     and a button with  data-theme="..."  in index.html. */
  const THEMES = ["paper", "mist", "sage", "night"];
  const themeBox = $(".themes") || document.createElement("div"); // (safe if the switcher is missing)
  const themeButtons = $$(".themes button");
  let fadeTimer = 0;
  const setTheme = (name, { save = true, animate = true } = {}) => {
    const root = document.documentElement;
    if (animate && !reduced()) {
      // let every colour glide instead of jumping
      root.classList.add("theme-fade");
      clearTimeout(fadeTimer);
      fadeTimer = setTimeout(() => root.classList.remove("theme-fade"), 750);
    }
    root.setAttribute("data-theme", name);
    themeBox.style.setProperty("--i", THEMES.indexOf(name)); // moves the sliding ring to the chosen dot
    themeButtons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.theme === name)),
    );
    if (save) {
      try {
        localStorage.setItem("om-theme", name);
      } catch (error) {
        /* storage blocked: theme still works, just not remembered */
      }
    }
    window.dispatchEvent(new Event("themechange")); // tells the 3D background to re-read the colours
  };
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("om-theme");
  } catch (error) {
    /* ignore */
  }
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(
    THEMES.includes(savedTheme) ? savedTheme : systemDark ? "night" : "paper",
    { save: false, animate: false },
  ); // first visit follows the device
  requestAnimationFrame(() => themeBox.classList.add("is-ready")); // ring only glides after the first paint
  themeButtons.forEach((b) =>
    b.addEventListener("click", () => setTheme(b.dataset.theme)),
  );

  /* ---------- 8. Agency links (the two venture cards open their websites) ----------
     Put each website address below. Leave '' to make a card not clickable. */
  const AGENCY_LINKS = {
    "nexera-agency": "https://nexerametrics.web.app",
    "growwithwebs-agency": "https://nexerawebs.web.app/",
  };
  Object.entries(AGENCY_LINKS).forEach(([id, url]) => {
    const card = document.getElementById(id);
    if (!card || !url) return;
    const open = () => window.open(url, "_blank", "noopener");
    card.style.cursor = "pointer";
    card.setAttribute("role", "link");
    card.tabIndex = 0; // reachable with the keyboard too
    card.addEventListener("click", open);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter") open();
    });
  });

  /* ---------- 9. Soft 3D background ----------
     A full-screen shader "raymarches" a few soft blobs that melt into each other
     (smooth-min of spheres), lit like clay. The blobs drift, travel with the
     scroll and one follows the pointer. It is drawn at low resolution and
     stretched up on purpose, which is what makes the edges soft.
     Edit CONFIG to change the feel; colours come from the CSS tokens. */
  const CONFIG = {
    scale: 0.6,
    speed: 0.25,
    blend: 0.8,
    scrollTravel: 2.2,
    calmDistance: 1.0,
    calmFloor: 0.5,
    pointerEase: 4,
  };

  const canvas = document.createElement("canvas");
  canvas.className = "bg";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    powerPreference: "low-power",
  });
  if (!gl) return; // no WebGL: the plain paper colour stays

  const FRAG = `
    precision mediump float;
    uniform vec2 uRes, uMouse; uniform float uTime, uScroll, uCalm, uBlend;
    uniform vec3 uPaper, uAccent, uLeaf;
    float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
    float map(vec3 p) {
      p.y = mod(p.y - uScroll + 3.0, 6.0) - 3.0;                 /* blobs repeat down the page */
      float t = uTime;
      float d = length(p - vec3(2.7 + sin(t) * 0.3, 0.4 + cos(t * 1.3) * 0.3, 0.0)) - 1.0;
      d = smin(d, length(p - vec3(3.8 + cos(t * 0.8) * 0.3, -1.0 + sin(t) * 0.3, -0.4)) - 0.55, uBlend);
      d = smin(d, length(p - vec3(-3.3 + sin(t * 0.7) * 0.4, 1.3 + cos(t * 0.9) * 0.2, -0.8)) - 0.75, uBlend);
      d = smin(d, length(p - vec3(uMouse * vec2(4.0, 2.4), 0.2)) - 0.38, uBlend + 0.2);   /* follows the pointer */
      return d;
    }
    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y * 2.0;
      vec3 ro = vec3(0.0, 0.0, 5.0), rd = normalize(vec3(uv, -2.0));
      float t = 0.0, d = 1.0, md = 9.0;
      for (int i = 0; i < 32; i++) { d = map(ro + rd * t); md = min(md, d); if (d < 0.004 || t > 9.0) break; t += d; }
      vec3 col = uPaper * (1.0 - 0.05 * dot(uv, uv) * 0.25);
      col = mix(col, uAccent, exp(-md * 3.0) * 0.16);             /* soft halo around every blob */
      if (d < 0.004) {
        vec3 p = ro + rd * t; vec2 e = vec2(0.01, 0.0);
        vec3 n = normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
        float dif = max(dot(n, normalize(vec3(-0.5, 0.8, 0.6))), 0.0);
        float rim = pow(1.0 - max(dot(n, -rd), 0.0), 2.5);
        vec3 base = mix(uAccent, uPaper, 0.3 + 0.35 * n.y);
        col = base * (0.62 + 0.5 * dif) + rim * 0.2;
        col = mix(col, uLeaf, smoothstep(0.2, -0.9, n.y) * 0.3);
      }
      gl_FragColor = vec4(mix(uPaper, col, uCalm), 1.0);
    }`;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS)
      ? sh
      : (console.warn(gl.getShaderInfoLog(sh)), null);
  };
  const vs = compile(
    gl.VERTEX_SHADER,
    "attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }",
  );
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  [
    "uRes",
    "uMouse",
    "uTime",
    "uScroll",
    "uCalm",
    "uBlend",
    "uPaper",
    "uAccent",
    "uLeaf",
  ].forEach((n) => {
    U[n] = gl.getUniformLocation(program, n);
  });
  gl.uniform1f(U.uBlend, CONFIG.blend);

  /* Read the colours from the CSS tokens, so every theme just works. */
  const rgb = (hex) =>
    [1, 3, 5].map((i) => parseInt(hex.trim().slice(i, i + 2), 16) / 255);
  const target = { paper: [0, 0, 0], accent: [0, 0, 0], leaf: [0, 0, 0] }; // colours of the chosen theme
  const shown = { paper: [0, 0, 0], accent: [0, 0, 0], leaf: [0, 0, 0] }; // colours on screen (they glide toward target)
  const readTheme = (snap) => {
    const css = getComputedStyle(document.documentElement);
    target.paper = rgb(css.getPropertyValue("--paper"));
    target.accent = rgb(css.getPropertyValue("--accent"));
    target.leaf = rgb(css.getPropertyValue("--accent-2"));
    if (snap)
      Object.keys(target).forEach((key) => {
        shown[key] = target[key].slice();
      });
  };
  const glideColours = (amount) =>
    Object.keys(target).forEach((key) => {
      shown[key] = shown[key].map((v, i) => v + (target[key][i] - v) * amount);
    });
  readTheme(true);
  window.addEventListener("themechange", () => {
    readTheme(!s.running);
    if (!s.running) draw(14);
  });

  const s = {
    mx: 0.4,
    my: 0.2,
    tx: 0.4,
    ty: 0.2,
    scroll: 0,
    calm: 1,
    running: false,
    id: 0,
    last: 0,
    t0: performance.now(),
  };
  const resize = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * CONFIG.scale)),
      h = Math.max(1, Math.round(canvas.clientHeight * CONFIG.scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };
  const draw = (seconds) => {
    gl.uniform3fv(U.uPaper, shown.paper);
    gl.uniform3fv(U.uAccent, shown.accent);
    gl.uniform3fv(U.uLeaf, shown.leaf);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform2f(U.uMouse, s.mx, s.my);
    gl.uniform1f(U.uTime, seconds * CONFIG.speed);
    gl.uniform1f(U.uScroll, s.scroll);
    gl.uniform1f(U.uCalm, s.calm);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const frame = (now) => {
    const dt = Math.min((now - s.last) / 1000, 0.1);
    s.last = now;
    glideColours(1 - Math.exp(-7 * dt)); // theme colours ease in over about half a second
    const k = 1 - Math.exp(-CONFIG.pointerEase * dt);
    s.mx += (s.tx - s.mx) * k;
    s.my += (s.ty - s.my) * k;
    const screens = window.scrollY / Math.max(window.innerHeight, 1);
    const calm =
      1 - (1 - CONFIG.calmFloor) * Math.min(screens / CONFIG.calmDistance, 1); // calmer behind long text
    s.scroll +=
      (screens * CONFIG.scrollTravel - s.scroll) * (1 - Math.exp(-5 * dt));
    s.calm += (calm - s.calm) * (1 - Math.exp(-5 * dt));
    draw((now - s.t0) / 1000);
    s.id = requestAnimationFrame(frame);
  };
  const start = () => {
    if (s.running || reduced()) return;
    s.running = true;
    s.last = performance.now();
    s.id = requestAnimationFrame(frame);
  };
  const stop = () => {
    s.running = false;
    cancelAnimationFrame(s.id);
  };

  document.body.prepend(canvas);
  resize();
  draw(14);
  start();
  new ResizeObserver(() => {
    resize();
    if (!s.running) draw(14);
  }).observe(canvas);
  window.addEventListener(
    "pointermove",
    (e) => {
      s.tx = (e.clientX / window.innerWidth) * 2 - 1;
      s.ty = 1 - (e.clientY / window.innerHeight) * 2;
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", () => {
    document.hidden ? stop() : start();
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    stop();
    canvas.remove();
  });
})();
