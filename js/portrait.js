/* Digital rain behind the portrait. Coordinates are in a 400 × 480 frame. */
(function () {
  "use strict";

  const portrait = document.querySelector(".portrait-plate");
  if (!portrait) return;
  const control = portrait.querySelector(".plate-control");
  const readout = portrait.querySelector(".plate-readout");
  const canvas = portrait.querySelector(".plate-rain");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Skip katakana on systems that only supply a missing-character box.
  ctx.font = "32px monospace";
  const kana = ctx.measureText("ア").width === ctx.measureText("\uffff").width
    ? "" : "アイウカキクケコサシスセタチナハミヤリロ";
  const glyphs = "01010101010101010123456789ABCDEF<>/{}=+*" + kana;
  const tile = 64;
  const symbol = () => Math.floor(Math.random() * glyphs.length);

  // Paint each glyph and its bloom once. A frame only needs sprite copies.
  function createAtlas() {
    const atlas = document.createElement("canvas");
    const colors = ["#00ea77", "#26ff91", "#ecfff7"];
    atlas.width = tile * (glyphs.length + 1);
    atlas.height = tile * colors.length;
    const pen = atlas.getContext("2d");
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = "32px monospace";
    pen.shadowColor = "#00ff84";
    colors.forEach((color, row) => {
      pen.fillStyle = color;
      pen.shadowBlur = [0, 5, 10][row];
      for (let i = 0; i < glyphs.length; i++) {
        pen.fillText(glyphs[i], (i + .5) * tile, (row + .5) * tile);
      }
    });
    // The last sprite is a soft point of light under the leading character.
    const center = tile * (glyphs.length + .5);
    const light = pen.createRadialGradient(center, 32, 0, center, 32, 32);
    light.addColorStop(0, "#85ffdc");
    light.addColorStop(.25, "#00ff9a80");
    light.addColorStop(1, "#00ff6a00");
    pen.shadowBlur = 0;
    pen.fillStyle = light;
    pen.fillRect(center - 32, 0, tile, tile);
    return atlas;
  }

  function layer(width, velocity, brightness) {
    const columns = [];
    for (let x = width / 2; x < 400; x += width) {
      const length = Math.floor(11 + Math.random() * 15);
      columns.push({
        x, length,
        spacing: width * (.76 + Math.random() * .45),
        period: length + 3 + Math.random() * 12,
        offset: Math.random() * 36,
        speed: velocity * (.65 + Math.random() * .7),
        opacity: brightness * (.55 + Math.random() * .45),
        symbols: Array.from({ length }, symbol),
      });
    }
    return columns;
  }

  const streams = [...layer(7, 3, .28), ...layer(13, 5, .86)];
  let atlas;
  let time = 0;
  function draw() {
    if (!atlas) atlas = createAtlas();
    ctx.setTransform(canvas.width / 400, 0, 0, canvas.height / 480, 0, 0);
    ctx.clearRect(0, 0, 400, 480);
    for (const stream of streams) {
      const { x, spacing, length, period, symbols, speed, opacity, offset } = stream;
      const head = (offset + time * speed) % period;
      const size = spacing * 1.88;
      for (let start = head; start < 480 / spacing + length; start += period) {
        ctx.globalAlpha = opacity * .8;
        ctx.drawImage(atlas, glyphs.length * tile, 0, tile, tile,
          x - size * .8, start * spacing - size, size * 1.6, size * 2);
        for (let i = 0; i < length; i++) {
          const y = (start - i) * spacing;
          if (y < -spacing) break;
          if (y > 480 + spacing) continue;
          if (Math.random() < .015) symbols[i] = symbol();
          const row = i === 0 ? 2 : i < 5 ? 1 : 0;
          ctx.globalAlpha = opacity * (1 - i / length);
          ctx.drawImage(atlas, symbols[i] * tile, row * tile, tile, tile,
            x - size / 2, y - size / 2, size, size);
        }
      }
    }
  }

  let visible = true;
  let frame = 0;
  let last = 0;
  function tick(now) {
    const elapsed = now - last;
    // Allow for fractional frame timestamps on 60 and 120 Hz displays.
    if (elapsed >= 1000 / 30 - 1) {
      time += Math.min(elapsed, 80) / 1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function updateMotion() {
    const active = control.valueAsNumber < 100 && visible && !document.hidden;
    if (active && !atlas) draw();
    const running = active && !motion.matches;
    if (running === Boolean(frame)) return;
    canvas.classList.toggle("is-running", running);
    if (running) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateMotion();
    }).observe(portrait);
  }
  document.addEventListener("visibilitychange", updateMotion);
  motion.addEventListener("change", updateMotion);

  const digits = (n) => String(n).padStart(3, "0");
  control.hidden = false;
  function scan(level = 50) {
    const cut = control.valueAsNumber;
    portrait.style.setProperty("--cut", cut + "%");
    portrait.style.setProperty("--level", level + "%");
    readout.textContent = "X " + digits(cut) + " Y " + digits(level);
    portrait.classList.toggle("is-scanning", cut < 100);
    updateMotion();
  }

  function closeScan() {
    control.value = "100";
    scan();
  }

  let pointerLevel = 50;
  function trackPointer(event) {
    const rect = control.getBoundingClientRect();
    pointerLevel = Math.max(0, Math.min(100, Math.round(100 * (event.clientY - rect.top) / rect.height)));
    // Range inputs already handle dragging. Only hover needs a manual value.
    if (event.pointerType === "mouse" && !event.buttons) {
      control.value = String(100 * (event.clientX - rect.left) / rect.width);
    }
    scan(pointerLevel);
  }
  control.addEventListener("pointerdown", trackPointer);
  control.addEventListener("pointermove", trackPointer);
  control.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") closeScan();
  });
  control.addEventListener("input", () => scan(pointerLevel));
  control.addEventListener("blur", closeScan);
  control.addEventListener("keydown", (event) => {
    pointerLevel = 50;
    if (event.key === "Escape") closeScan();
  });
})();
