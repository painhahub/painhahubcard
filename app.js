/*
 * Ссылки продублированы в HTML для работы без JavaScript.
 * При смене Telegram нужно также обновить изображение QR в assets.
 */
const LINKS = {
  telegram: "https://t.me/porngiant",
  github: "https://github.com/painhahub"
};

const isValidUrl = (value) => typeof value === "string" && /^https?:\/\//i.test(value.trim());

document.querySelectorAll("[data-link]").forEach((element) => {
  const url = LINKS[element.dataset.link];

  if (!isValidUrl(url)) {
    element.remove();
    return;
  }

  element.href = url.trim();
});

/* ---------- Звёздное небо ---------- */

const skyCanvas = document.getElementById("sky");
const skyBase = document.getElementById("sky-base");

if (skyCanvas?.getContext('2d') && skyBase?.getContext('2d')) {
  /*
   * Два слоя вместо одного: статичное небо рисуется один раз в свой
   * canvas, а в кадре остаются только мерцающие звёзды. Раньше каждый
   * кадр копировал полноэкранную картинку — это и было основным тормозом.
   */
  const ctx = skyCanvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const backdrop = skyBase;
  const backdropCtx = skyBase.getContext("2d");

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let meteors = [];
  let asteroids = [];
  let rafId = 0;
  let lastTime = 0;
  let resizeTimer = 0;

  const rand = (min, max) => min + Math.random() * (max - min);

  /* Нормальное распределение: вокруг полосы получается естественное облако. */
  const gauss = () => {
    let u = 0;
    let v = 0;

    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();

    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  /*
   * Статичный слой: градиент неба, полоса Млечного Пути и виньетка.
   * Перерисовывается только при изменении размера окна, поэтому
   * в кадре остаётся только мерцание звёзд.
   */
  const buildBackdrop = () => {
    backdrop.width = Math.max(1, Math.floor(width * dpr));
    backdrop.height = Math.max(1, Math.floor(height * dpr));
    backdropCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sky = backdropCtx.createLinearGradient(0, 0, width * 0.3, height);
    sky.addColorStop(0, "#0B0B10");
    sky.addColorStop(0.5, "#08080B");
    sky.addColorStop(1, "#050506");
    backdropCtx.fillStyle = sky;
    backdropCtx.fillRect(0, 0, width, height);

    // Полоса идёт через экран с лёгким наклоном, как на снимке.
    const angle = 1.1;
    const dirX = Math.sin(angle);
    const dirY = -Math.cos(angle);
    const perpX = Math.cos(angle);
    const perpY = Math.sin(angle);
    const centerX = width * (width >= 800 ? 0.73 : 0.88);
    const centerY = width >= 800 ? Math.min(height * 0.43, 350) : height * 0.14;
    const reach = Math.max(width, height) * 0.9;
    const spread = Math.min(115, Math.min(width, height) * 0.15);

    const place = (along, offset) => ({
      x: centerX + dirX * along + perpX * offset,
      y: centerY + dirY * along + perpY * offset
    });

    // Свечение держим компактным: крупные размытые пятна давали «мыло».
    const clouds = Math.round(26 + width / 140);

    for (let i = 0; i < clouds; i += 1) {
      const point = place(gauss() * reach * 0.6, gauss() * spread * 0.45);
      const radius = rand(spread * 0.1, spread * 0.36);
      const alpha = rand(0.006, 0.02);

      const glow = backdropCtx.createRadialGradient(
        point.x, point.y, 0,
        point.x, point.y, radius
      );
      glow.addColorStop(0, `rgba(232, 232, 242, ${alpha})`);
      glow.addColorStop(0.55, `rgba(232, 232, 242, ${alpha * 0.45})`);
      glow.addColorStop(1, "rgba(232, 232, 242, 0)");

      backdropCtx.fillStyle = glow;
      backdropCtx.fillRect(point.x - radius, point.y - radius, radius * 2, radius * 2);
    }

    // Зерно: плотная россыпь мелких точек — именно она делает полосу резкой.
    const grains = Math.min(8500, Math.round((width * height) / 185));

    for (let i = 0; i < grains; i += 1) {
      const point = place(gauss() * reach * 0.62, gauss() * spread * (0.45 + Math.random() * 0.75));
      const alpha = rand(0.04, 0.38);

      backdropCtx.fillStyle = `rgba(240, 240, 248, ${alpha})`;
      backdropCtx.beginPath();
      backdropCtx.arc(point.x, point.y, rand(0.3, 0.8), 0, Math.PI * 2);
      backdropCtx.fill();
    }

    // Тёмные прожилки пыли поверх свечения.
    const dust = Math.round(20 + width / 130);

    for (let i = 0; i < dust; i += 1) {
      const point = place(gauss() * reach * 0.5, gauss() * spread * 0.45);
      const radius = rand(spread * 0.08, spread * 0.3);

      const vein = backdropCtx.createRadialGradient(
        point.x, point.y, 0,
        point.x, point.y, radius
      );
      vein.addColorStop(0, "rgba(0, 0, 0, 0.34)");
      vein.addColorStop(1, "rgba(0, 0, 0, 0)");

      backdropCtx.fillStyle = vein;
      backdropCtx.fillRect(point.x - radius, point.y - radius, radius * 2, radius * 2);
    }

    // Виньетка: края темнее, центр держит внимание на визитке.
    const vignette = backdropCtx.createRadialGradient(
      width / 2, height / 2, Math.min(width, height) * 0.25,
      width / 2, height / 2, Math.max(width, height) * 0.78
    );
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(0, 0, 0, 0.62)");

    backdropCtx.fillStyle = vignette;
    backdropCtx.fillRect(0, 0, width, height);
  };

  const buildStars = () => {
    const count = Math.min(1200, Math.round((width * height) / 1720));

    stars = Array.from({ length: count }, () => {
      const bright = Math.random() < 0.07;

      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: bright ? rand(0.9, 1.7) : rand(0.3, 0.95),
        base: bright ? rand(0.5, 0.95) : rand(0.14, 0.5),
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.9, 3.2),
        phase2: Math.random() * Math.PI * 2,
        speed2: rand(2.4, 6.5),
        flare: bright ? rand(0.1, 0.26) : rand(0.04, 0.12)
      };
    });
  };

  /*
   * Астероиды: медленные тусклые камни из нескольких граней. Идут по
   * прямой и заворачивают за край, поэтому поток не иссякает и не
   * требует пересоздания объектов в кадре.
   */
  const makeAsteroid = () => {
    const direction = Math.random() * Math.PI * 2;
    const speed = rand(5, 16);

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      dx: Math.cos(direction) * speed,
      dy: Math.sin(direction) * speed,
      size: rand(0.9, 2.2),
      alpha: rand(0.1, 0.26),
      spin: rand(-0.5, 0.5),
      angle: Math.random() * Math.PI * 2,
      chunks: Array.from({ length: 4 }, () => ({
        dx: rand(-1.7, 1.7),
        dy: rand(-1.7, 1.7),
        s: rand(0.5, 1.1)
      }))
    };
  };

  const buildAsteroids = () => {
    const count = Math.round(Math.min(6, Math.max(3, (width * height) / 420000)));

    asteroids = Array.from({ length: count }, () => makeAsteroid());
  };

  const drawAsteroids = (delta) => {
    const dt = Math.min(50, delta) / 1000;

    asteroids.forEach((rock) => {
      rock.angle += rock.spin * dt;
      rock.x += rock.dx * dt;
      rock.y += rock.dy * dt;

      // Заворот за краем: камень возвращается с противоположной стороны.
      if (rock.x < -40) rock.x = width + 40;
      if (rock.x > width + 40) rock.x = -40;
      if (rock.y < -40) rock.y = height + 40;
      if (rock.y > height + 40) rock.y = -40;

      const cos = Math.cos(rock.angle);
      const sin = Math.sin(rock.angle);

      ctx.globalAlpha = rock.alpha;

      rock.chunks.forEach((chunk) => {
        const x = rock.x + chunk.dx * cos - chunk.dy * sin;
        const y = rock.y + chunk.dx * sin + chunk.dy * cos;
        const size = chunk.s * rock.size;

        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      });

      // Ядро камня светлее граней — силуэт читается, но не бросается в глаза.
      const core = rock.size * 1.2;
      ctx.globalAlpha = Math.min(1, rock.alpha * 1.6);
      ctx.fillRect(rock.x - core / 2, rock.y - core / 2, core, core);
    });

    ctx.globalAlpha = 1;
  };

  // Счётчик двигают только подписи. Сначала показываем всех семерых
  // в случайном порядке, затем не повторяем последние пять имён.
  const names = ["painhahaha", "Nox", "Vela", "Rigel", "Lumen", "BShA", "Ren"];
  const lastSeen = new Map();
  let namedFlights = 0;
  function nextSignature(hasRoom, random = Math.random) {
    if (!hasRoom || random() >= .22) return null;
    const step = ++namedFlights;
    const pool = lastSeen.size < names.length
      ? names.filter(name => !lastSeen.has(name))
      : names.filter(name => step - lastSeen.get(name) > 5);
    // Восьмой шаг после появления — крайний срок. На одном шаге
    // было ровно одно имя, поэтому одновременно срок наступает у одного.
    const due = pool.find(name => step - lastSeen.get(name) >= 8);
    const chosen = due ?? pool[Math.floor(random() * pool.length)];
    lastSeen.set(chosen, step);
    return chosen;
  }

  // Полоска за пределами центральной надписи движется вместе с небом,
  // а не с окном браузера. Только на время одного именного следа.
  const field = document.querySelector(".hero__sky");
  let fieldVisible = false;
  let signature = null;
  function clearSignature() {
    signature?.canvas.remove();
    signature = null;
  }
  if (field && "IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      const last = entries[entries.length - 1];
      fieldVisible = last.isIntersecting && last.intersectionRatio >= .98;
      if (!fieldVisible) clearSignature();
    }, {threshold: [0, .98]}).observe(field);
  }

  function signFlight(meteor) {
    const name = nextSignature(fieldVisible && !signature &&
      field.clientWidth >= 260 && field.clientHeight >= 180);
    if (!name) return;
    const upper = Math.random() < .5;
    const w = Math.round(field.clientWidth * .72);
    const h = Math.round(field.clientHeight * .28);
    const canvas = document.createElement("canvas");
    canvas.className = "meteor-signature";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = `position:absolute;pointer-events:none;
      left:${upper ? 3 : 24}%;top:${upper ? 4 : 68}%;width:72%;height:28%`;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ink = canvas.getContext("2d");
    if (!ink) return;
    ink.scale(dpr, dpr);
    ink.fillStyle = "#FFFFFF";
    const size = Math.max(17, Math.min(22, w / 16));
    ink.font = `350 ${size}px "Segoe UI", system-ui, sans-serif`;
    ink.textAlign = "center";
    ink.textBaseline = "middle";

    // Не порождаем вторую звезду: тот же метеор проходит по свободной
    // дуге, но в локальных координатах неба. Время его жизни не меняется.
    const distance = Math.hypot(w, h * .52);
    const angle = Math.atan2(h * .52, w);
    Object.assign(meteor, { signed:true, x:0, y:0, dx:1, dy:0,
      speed:distance / meteor.life, length:w * .25, width:1.15 });
    const letters = Array.from(name, char => ({ char, width:ink.measureText(char).width + 2.4 }));
    let x = (distance - letters.reduce((sum, item) => sum + item.width, 0)) / 2;
    for (const letter of letters) {
      letter.x = x + letter.width / 2;
      letter.at = letter.x / meteor.speed + .04;
      x += letter.width;
    }
    signature = { canvas, ink, w, h, meteor, angle, letters, age:0 };
    field.append(canvas);
  }

  function drawSignature(delta) {
    if (!signature) return;
    const { ink, w, h, meteor, angle, letters } = signature;
    const age = Math.max(signature.age, meteor.age);
    if (age > letters[letters.length - 1].at + 1.95) return clearSignature();
    signature.age = age + delta / 1000;
    ink.clearRect(0, 0, w, h);
    ink.save();
    ink.translate(0, h * .24);
    ink.rotate(angle);
    if (meteor.age < meteor.life) drawMeteor(meteor, ink);

    // Голова проходит первой, затем из искр проступают буквы. При
    // угасании пыль расходится поперёк следа, а сами буквы не дрожат.
    ink.shadowColor = "#c8ddff";
    letters.forEach(({char, x, at}, i) => {
      const t = age - at;
      if (t <= 0 || t >= 1.95) return;
      const arrive = Math.min(1, t / .22);
      const disperse = Math.max(0, (t - 1.03) / .92);
      // Снижаем яркость только у надписи, её ореола и пыли, не у звезды.
      const fade = .60 * (1 - disperse * disperse * (3 - 2 * disperse));
      ink.shadowBlur = (3 + 6 * (1 - arrive)) * dpr;
      ink.globalAlpha = .86 * arrive * fade;
      ink.fillText(char, x, -2 * disperse);
      ink.shadowBlur = 0;
      for (let j = 0; j < 3; j++) {
        const seed = i * 7.31 + j * 2.1;
        const radius = 3 + 8 * arrive + 12 * disperse;
        ink.globalAlpha = (.12 + .64 * (1 - arrive) + .32 * disperse) * fade;
        ink.fillRect(x + Math.cos(seed) * radius * .53, Math.sin(seed) * radius, 1.25, 1.25);
      }
    });
    ink.restore();
  }

  const spawnMeteor = () => {
    // Большая часть летит слева направо, примерно треть — встречным курсом.
    const mirrored = Math.random() < 0.3;
    const angle = mirrored ? rand(1.75, 2.2) : rand(0.95, 1.4);
    const speed = rand(0.75, 1.5) * Math.max(width, height);

    const meteor = {
      x: rand(width * 0.05, width * 0.95),
      y: rand(-height * 0.15, height * 0.25),
      dx: Math.cos(angle),
      dy: Math.sin(angle),
      speed,
      length: rand(0.08, 0.2) * Math.max(width, height),
      width: rand(1, 2),
      core: rand(1.6, 2.6),
      age: 0,
      life: rand(0.8, 1.6)
    };
    signFlight(meteor);
    meteors.push(meteor);
  };

  function drawMeteor(meteor, ctx) {
    const fade = Math.sin(Math.min(1, meteor.age / meteor.life) * Math.PI);
    const tailX = meteor.x - meteor.dx * meteor.length;
    const tailY = meteor.y - meteor.dy * meteor.length;

    const trail = ctx.createLinearGradient(meteor.x, meteor.y, tailX, tailY);
    trail.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
    trail.addColorStop(0.22, `rgba(255, 255, 255, ${0.42 * fade})`);
    trail.addColorStop(0.6, `rgba(255, 255, 255, ${0.1 * fade})`);
    trail.addColorStop(1, "rgba(255, 255, 255, 0)");

    ctx.strokeStyle = trail;
    ctx.lineWidth = meteor.width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(meteor.x, meteor.y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();

    // Ядро и ореол: без них след читается как простая царапина.
    const halo = meteor.core * 3;
    ctx.globalAlpha = fade * 0.22;
    ctx.fillRect(meteor.x - halo / 2, meteor.y - halo / 2, halo, halo);

    ctx.globalAlpha = fade;
    ctx.fillRect(
      meteor.x - meteor.core / 2,
      meteor.y - meteor.core / 2,
      meteor.core,
      meteor.core
    );

    ctx.globalAlpha = 1;
  }

  function drawMeteors(delta) {
    for (const meteor of meteors) {
      if (!meteor.signed) drawMeteor(meteor, ctx);
    }
    drawSignature(delta);
  }

  const drawScene = (seconds, delta) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "#FFFFFF";

    /*
     * Только звёзды: небо уже лежит в отдельном слое. fillRect дешевле
     * дуг со сглаживанием, а строка цвета больше не пересобирается
     * на каждую звезду — кадр стал заметно легче.
     */
    /*
     * Двойное мерцание: медленная волна плюс быстрая дрожь. Одна
     * гармоника выглядела механически, две дают живое поле.
     */
    stars.forEach((star) => {
      const slow = Math.sin(seconds * star.speed + star.phase);
      const fast = Math.sin(seconds * star.speed2 + star.phase2);
      const twinkle = 0.62 + 0.3 * slow + star.flare * fast;
      const alpha = Math.max(0.05, Math.min(1, star.base * twinkle));
      // Крупные звёзды «дышат» и размером — поле перестаёт быть статичным.
      const size = star.radius * (0.9 + 0.22 * (fast * 0.5 + 0.5));

      if (star.radius > 1.05) {
        const halo = size * 3.2;
        ctx.globalAlpha = alpha * 0.1;
        ctx.fillRect(star.x - halo, star.y - halo, halo * 2, halo * 2);
      }

      ctx.globalAlpha = alpha;
      ctx.fillRect(star.x - size, star.y - size, size * 2, size * 2);
    });

    ctx.globalAlpha = 1;

    drawAsteroids(delta);
    drawMeteors(delta);
    ctx.globalCompositeOperation = "source-over";

    if (delta <= 0) return;

    /*
     * Кометы идут чаще и по несколько сразу, чтобы небо не пустовало.
     * При 30 кадрах 0.012 — примерно одна за три секунды.
     */
    if (meteors.length < 3 && Math.random() < (meteors.length ? 0.012 : 0.03)) {
      spawnMeteor();
    }

    meteors.forEach((meteor) => {
      meteor.age += delta / 1000;

      const step = (meteor.speed * delta) / 1000;
      meteor.x += meteor.dx * step;
      meteor.y += meteor.dy * step;
    });

    meteors = meteors.filter((meteor) => meteor.age < meteor.life);
  };

  /*
   * 30 кадров вместо 60: мерцание звёзд от этого не страдает,
   * а работы вдвое меньше.
   */
  const FRAME = 1000 / 30;

  const loop = (time) => {
    rafId = window.requestAnimationFrame(loop);

    if (lastTime && time - lastTime < FRAME) return;

    const delta = lastTime ? Math.min(80, time - lastTime) : 16;
    lastTime = time;

    drawScene(time / 1000, delta);
  };

  const stop = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const start = () => {
    stop();
    lastTime = 0;

    if (document.hidden) return;

    if (reduceMotion.matches) {
      clearSignature();
      meteors = [];
      // При отключённой анимации небо остаётся, но замирает.
      drawScene(0, 0);
      return;
    }

    rafId = window.requestAnimationFrame(loop);
  };

  const resize = () => {
    clearSignature();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;

    skyCanvas.width = Math.max(1, Math.floor(width * dpr));
    skyCanvas.height = Math.max(1, Math.floor(height * dpr));

    buildBackdrop();
    buildStars();
    buildAsteroids();

    if (reduceMotion.matches) drawScene(0, 0);
  };

  resize();
  start();

  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 160);
  });

  reduceMotion.addEventListener("change", start);

  // Скрытая вкладка не жжёт батарею.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
      return;
    }

    start();
  });
}

/* ---------- Созвездие: звёзды складываются в имя ---------- */

// Декоративная подпись только справа от текста. Шапка и ссылки
// видны сразу и не зависят от загрузки слоя или полёта частиц.
const constellation = document.getElementById("constellation");
const title = document.querySelector(".brand__name");

if (title && constellation?.getContext("2d")) {
  const skyCtx = constellation.getContext("2d");
  const shape = document.createElement("canvas");
  const shapeCtx = shape.getContext("2d", { willReadFrequently: true });
  const prefersReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const TITLE_TEXT = title.textContent.trim();
  const random = (min, max) => min + Math.random() * (max - min);
  const easeOut = (value) => 1 - (1 - value) ** 3;
  let points = [];
  let rafId = 0;
  let width = 0;
  let height = 0;
  let startedAt;
  let formed = false;

  // Как в исходной визитке: снимаем точки с контура системного шрифта.
  // Все координаты теперь локальные, поэтому скролл не требует перерисовки.
  function buildPoints() {
    shape.width = width;
    shape.height = height;
    const font = getComputedStyle(title).fontFamily;
    shapeCtx.font = "650 100px " + font;
    const size = width * 0.87 / shapeCtx.measureText(TITLE_TEXT).width * 100;
    shapeCtx.font = "650 " + size + "px " + font;
    shapeCtx.textAlign = "center";
    shapeCtx.textBaseline = "middle";
    shapeCtx.fillStyle = "#fff";
    shapeCtx.fillText(TITLE_TEXT, width / 2, height / 2);
    const pixels = shapeCtx.getImageData(0, 0, width, height).data;
    const step = Math.max(2, Math.round(width / 170));
    points = [];
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        if (pixels[(y * width + x) * 4 + 3] < 120) continue;
        points.push({
          x, y,
          startX: random(0, width),
          startY: random(0, height),
          size: step * random(0.46, 0.75),
          alpha: random(0.57, 1),
          delay: random(0, 0.28)
        });
      }
    }
  }

  function render(time) {
    startedAt ??= time;
    const progress = formed || prefersReduce.matches ? 1 : Math.min(1, (time - startedAt) / 820);
    skyCtx.clearRect(0, 0, width, height);
    skyCtx.fillStyle = "#fff";

    for (const point of points) {
      const local = Math.max(0, (progress - point.delay) / (1 - point.delay));
      const eased = easeOut(local);
      const x = point.startX + (point.x - point.startX) * eased;
      const y = point.startY + (point.y - point.startY) * eased;
      skyCtx.globalAlpha = point.alpha * Math.min(1, eased * 1.5);
      skyCtx.fillRect(x, y, point.size, point.size);
    }
    formed = progress === 1;
    rafId = formed ? 0 : requestAnimationFrame(render);
  }

  function setup() {
    cancelAnimationFrame(rafId);
    width = constellation.clientWidth;
    height = constellation.clientHeight;
    if (!width || !height || !shapeCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    constellation.width = Math.round(width * dpr);
    constellation.height = Math.round(height * dpr);
    skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildPoints();
    render(performance.now());
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(setup).observe(constellation);
  } else {
    setup();
    window.addEventListener("resize", setup);
  }
  prefersReduce.addEventListener("change", setup);
}


/* ---------- Приёмник Telegram: галактика ↔ неподвижный PNG ---------- */
function setupQrReceiver(figure) {
  const img = figure.querySelector(".side__qr-img");
  const button = figure.querySelector(".qr-receiver");
  const field = button.querySelector(".qr-field");
  const hint = button.querySelector(".qr-hint");
  const enabled = matchMedia("(min-width: 60em) and (min-height: 32em) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  let frame = 0;
  let visible = false;
  let last = 0;
  let amount = 0;
  let velocity = 0;
  let hovered = false;
  let keyboard = false;
  let seconds = 0;
  let failed = false;
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = n => {
    const u = clamp(n);
    return u * u * (3 - 2 * u);
  };

  function stopFrames() {
    cancelAnimationFrame(frame);
    frame = last = 0;
  }

  function useStatic() {
    stopFrames();
    img.style.opacity = "";
    amount = velocity = 0;
    hovered = keyboard = false;
    button.hidden = true;
    button.removeAttribute("data-phase");
  }

  function restoreImage() {
    if (failed) return;
    failed = true;
    useStatic();
    // Статичная копия того же PNG на случай ошибки загрузки assets/tg-qr.png.
    // При смене адреса заменять вместе с файлом.
    img.src = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAkQAAAJEAQAAAADfmwb3AAADHklEQVR4nO2dXXKsIBBGoeu+OzvI/nc3roBbIij4k3xmJhHNOQ8TETwVXrqotkEf3Hvo7U0i5zBpYNLApIFJA5MGJg1MGpg0MF3X5MLA6m6X7q16u+3BITxbnJ1hksCkgUkD02+b/qW/3bO46YefUF+VrAc3OjvDJIFJA5MGphNNfuQx3ej9GKP9cK/s2Brc+uxexF4VTGDSwKSBSeNvrMfXpKV4/xh+0qLb10vx5mdnmCQwaWDSwNROHHdDzPauG7IqXXB+CuY//j8ZJglMGpg0MN0ijoeN7rgUD8OifJEVD5eYnWGSwKSBSQPTWXG8315sx/W4H3/mvMrm4BZnZ5gkMGlg0sB0ThwPe91pPV4RrjM7wySBSQOTBqbfNrlUIR5rwPNV6qruRT55lvpxEUwamDQwadzb5MYAHZ7TVdXMQdplqmb5GHFcBJMGJg1MGvc2uTlcl0F6cbUb24veFmdnmCQwaWDSwHRWfrz3RS48beXMbzcjqQIxVq7EcbkWMTQ8O8MkgUkDkwamc+K4n9qpLCVSveIMRXMsWnnUe4NanJ1hksCkgUkD01l5lUyZPonkhIubmovkCnmVY9jB8ftg0sCkgem6JjcluKsDDncKVNzyvEPy44ex44/sgEkDkwamm5i6EOLpV3GdPR+CFab3nKmZX3HOR2ldYXYvYa89XoBJA5MGJo17m9wqh1JdCcvzBOtxEUwamDQwadzb5MIeqX9Ogz+nZhXbiePHsIPj98GkgUkD09VNfsljtTz3/iM1FyeR/9T/9A7sLZYBTBqYNDBpYHr9e0DVqeNh6k1X82FZ1B0ewQ6N/gxMGpg0MN3i3FpfR/S88SdtEMpV4/5KszNMEpg0MGlgOjGOL0gbf+Zza/syhM9f72x5doZJApMGJg1MLZm6VIboxvLC6lSVeK98AXq52R3DDo7fB5MGJg1MGn/9e0CP4iOdcXk+J1dYj38D+85Dm2DSwKSB6T778hPz8YfVRs+wLD7Mg6k7lDF96Bdg0sCkgem6Jr/7KaCD9C3OzjBJYNLApIFJA5MGJg1MGpg0MGm8L6/yH+jX3Kgg8u4SAAAAAElFTkSuQmCC";
  }

  img.addEventListener("error", restoreImage, { once: true });
  if (img.complete && !img.naturalWidth) {
    restoreImage();
    return;
  }

  const ctx = field.getContext("2d");
  const mask = document.createElement("canvas");
  // Данный файл: 25×25 ячеек плюс поля по две ячейки с каждой стороны.
  const grid = 29;
  const pitch = field.width / grid;
  const side = field.width;
  mask.width = mask.height = grid;
  const ink = mask.getContext("2d");
  if (!ctx || !ink || !("IntersectionObserver" in window)) return;
  const dust = document.createElement("canvas");
  dust.width = dust.height = side;
  const haze = dust.getContext("2d");
  if (!haze) return;
  const tilt = -.46;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const spiral = r => 1.4 * (1 - r) - 1.3 * Math.log(r + .12);
  let stars;

  // Мелкая пыль рассчитана один раз. В ней две размытые ветви;
  // отдельные звёзды ниже движутся независимо и быстрее у центра.
  function seedDust() {
    const center = side / 2;
    const glow = haze.createRadialGradient(center, center, 0, center, center, center);
    glow.addColorStop(0, "#09090c");
    glow.addColorStop(.065, "#121217");
    glow.addColorStop(.11, "#dcdce263");
    glow.addColorStop(.24, "#bdbdcb20");
    glow.addColorStop(.65, "#94949f08");
    glow.addColorStop(1, "transparent");
    haze.fillStyle = glow;
    haze.fillRect(0, 0, side, side);
    haze.fillStyle = "#eeeeff";
    for (let i = 0; i < 4200; i++) {
      const r = .09 + Math.random() * .89;
      const angle = spiral(r) + i % 2 * Math.PI + (Math.random() - Math.random()) * 1.32;
      const width = .6 + Math.random() * 1.8;
      haze.globalAlpha = (.08 + Math.random() * .5) * (1 - r);
      haze.fillRect(center + Math.cos(angle) * center * r, center + Math.sin(angle) * center * r, width, width);
    }
  }

  function prepare() {
    // Белые участки настоящего QR становятся целями звёзд. Все ячейки,
    // включая поля и углы, летят вместе, без отдельной отрисовки рамки.
    ink.imageSmoothingEnabled = false;
    ink.drawImage(img, 0, 0, grid, grid);
    ctx.imageSmoothingEnabled = false;

    seedDust();
    stars = [];
    for (let row = 0; row < grid; row++) {
      for (let col = 0; col < grid; col++) {
        const depth = Math.random();
        stars.push({
          col, row, depth,
          age: Math.random(),
          drift: .018 + Math.random() * .024,
          offset: Math.random() < .24 ? Math.random() * Math.PI * 2 :
            Math.round(Math.random()) * Math.PI + (Math.random() - Math.random()) * 1.08,
          phase: Math.random() * Math.PI * 2,
          speed: 1.5 + Math.random() * 2.25
        });
      }
    }
  }

  // Одна координата для обоих направлений. У звёзд нет второго набора
  // позиций: смена знака скорости не меняет ни орбиту, ни место в сетке.
  function paint(p) {
    const k = ease(p / .96);
    const bend = .78 * k * (1 - k);
    const clock = seconds;
    const rotation = clock * .23;
    const cx = side * .5;
    const cy = side * .42;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, side, side);
    if (p < .51) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.scale(.95, .63);
      ctx.rotate(rotation);
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = 1 - ease(p / .51);
      ctx.drawImage(dust, -side / 2, -side / 2);
      ctx.restore();
    }
    ctx.globalCompositeOperation = "lighter";
    for (const s of stars) {
      const r = 1 - (s.age + clock * s.drift) % 1;
      const flicker = Math.sin(s.phase + clock * s.speed);
      const angle = rotation + spiral(r) + s.offset + .09 * Math.sin(s.phase + clock * .68);
      const px = side * .475 * r * Math.cos(angle);
      const py = side * .315 * r * Math.sin(angle);
      const sx = cx + px * cos - py * sin;
      const sy = cy + px * sin + py * cos;
      const fade = Math.max(0, Math.min(1, (r - .075) * 11, (1 - r) * 8));
      const light = fade * (.45 + .42 * s.depth) * (.77 + .23 * flicker);
      const radius = 1.2 + 2.2 * s.depth + .55 * flicker;
      const dx = (s.col + .5) * pitch - sx;
      const dy = (s.row + .5) * pitch - sy;
      const size = radius + (pitch - radius) * k * k * k;
      const x = sx + dx * k - dy * bend - size / 2;
      const y = sy + dy * k + dx * bend - size / 2;
      ctx.globalAlpha = light + (1 - light) * k;
      ctx.drawImage(mask, s.col, s.row, 1, 1, x, y, size, size);
    }

    // Сводим последние доли движения с самим PNG: без инверсии,
    // диагонального проявления и второго шага для белой подложки.
    if (p > .84) {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = ease((p - .84) / .16);
      ctx.drawImage(img, 0, 0, side, side);
    }
    if (!img.style.opacity) img.style.opacity = "0";
    const label = String(1 - ease(p / .21));
    if (hint.style.opacity !== label) hint.style.opacity = label;
  }

  function tick(now) {
    frame = 0;
    if (!enabled.matches) return useStatic();
    if (!visible || document.hidden || button.hidden) return;
    const hold = hovered || keyboard;
    const dt = last ? Math.min(64, Math.max(0, now - last)) : 0;
    if (!hold && !amount && last && dt < 32) {
      frame = requestAnimationFrame(tick);
      return;
    }
    last = now;

    // Небольшое торможение при реверсе. Полный путь занимает около 1,6 с.
    const direction = hold ? 1 : -1;
    velocity += (direction - velocity) * (1 - Math.exp(-dt / 48));
    amount = clamp(amount + velocity * dt / 1550);
    if (!amount || amount === 1) velocity = 0;
    seconds += dt / 1000 * (1 - ease(amount / .55));

    if (hold && amount === 1) {
      stopFrames();
      field.hidden = hint.hidden = true;
      img.style.opacity = "";
      button.dataset.phase = "ready";
      return;
    }

    const phase = hold ? "assembling" : amount ? "dispersing" : "idle";
    if (button.dataset.phase !== phase) button.dataset.phase = phase;
    try {
      paint(amount);
      if (field.hidden) field.hidden = hint.hidden = false;
      frame = requestAnimationFrame(tick);
    } catch {
      useStatic();
    }
  }

  function updateMotion() {
    if (!enabled.matches) return useStatic();
    if (!visible || document.hidden || button.hidden) {
      stopFrames();
      return;
    }
    if ((hovered || keyboard) && button.dataset.phase === "ready") return;
    if (!frame) tick(performance.now());
  }

  function sync() {
    useStatic();
    if (failed || !enabled.matches || !img.complete || !img.naturalWidth) return;
    try {
      if (!stars) prepare();
      img.style.opacity = "0";
      button.hidden = false;
      button.dataset.phase = "idle";
      hovered = figure.matches(":hover");
      updateMotion();
    } catch {
      useStatic();
    }
  }

  const observer = new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting;
    hovered = visible && figure.matches(":hover");
    updateMotion();
  });
  observer.observe(img);
  document.addEventListener("visibilitychange", updateMotion);
  figure.addEventListener("pointerenter", () => { hovered = true; updateMotion(); });
  figure.addEventListener("pointerleave", () => { hovered = false; updateMotion(); });
  button.addEventListener("focus", () => { keyboard = button.matches(":focus-visible"); updateMotion(); });
  button.addEventListener("blur", () => { keyboard = false; updateMotion(); });
  button.addEventListener("pointerdown", () => { keyboard = false; updateMotion(); });
  button.addEventListener("keydown", () => { keyboard = true; updateMotion(); });
  img.addEventListener("load", sync, { once: true });
  enabled.addEventListener("change", sync);
  sync();
}

document.querySelectorAll(".side__qr").forEach(setupQrReceiver);

/* Пасхалка: звезда рядом с именем. Нет таймеров и фонового цикла. */
(() => {
  const star = document.querySelector(".masthead .brand > .brand__star");
  if (!star || document.getElementById("bsa-star")) return;

  const trigger = document.createElement("button");
  trigger.id = "bsa-star";
  trigger.type = "button";
  trigger.setAttribute("aria-label", "Показать созвездие");
  trigger.setAttribute("aria-controls", "bsa-sky");
  trigger.setAttribute("aria-expanded", "false");
  // Зона касания 44 × 44, положение исходного значка и текста не меняется.
  trigger.style.cssText = `
    display:grid;place-items:center;flex:none;width:44px;height:44px;
    margin:calc(.775rem - 22px);padding:0;border:0;border-radius:50%;
    cursor:pointer;appearance:none;background:transparent;color:inherit;
    outline-offset:-4px`;

  const note = document.createElement("span");
  note.id = "bsa-sky";
  note.hidden = true;
  note.setAttribute("role", "note");
  // В шапке это третий элемент потока, а не всплывающая карточка.
  // Если навигации тесно, созвездие занимает свою собственную строку.
  const header = star.closest(".masthead");
  const layout = document.createElement("style");
  layout.textContent = `
    #bsa-sky:not([hidden]) {
      display:flex;align-items:center;justify-content:center;flex-wrap:wrap;
      gap:.3rem clamp(.4rem,.8vw,.9rem);line-height:1.42;max-width:100%;
    }
    #bsa-sky svg { display:block;width:clamp(7rem,13vw,10.5rem);height:auto }
    #bsa-sky small { display:block;font-size:.81rem;color:#c1c2ce }
    #bsa-sky strong { font-size:.96rem;font-weight:600 }
    @media (max-width:66em) {
      .masthead[data-bsa-open] { flex-wrap:wrap }
      .masthead[data-bsa-open] > .brand { min-height:calc(5.5rem - 1px) }
      #bsa-sky:not([hidden]) { order:1;flex:0 0 100%;padding-bottom:1rem }
      #bsa-sky svg { width:clamp(6rem,33vw,10rem) }
    }
    @media (max-width:49.99em) {
      .masthead[data-bsa-open] > .brand { min-height:calc(4.5rem - 1px) }
    }`;
  document.head.append(layout);

  const lines = [
    "57,15 23,18 20,55 49,56 60,46 52,35 22,34",
    "81,15 79,54 100,56 121,53 122,14",
    "100,56 101,18",
    "145,56 166,13 187,54",
    "180,39 154,38"
  ];
  const paths = lines.map(points =>
    `<polyline points="${points}" fill="none" stroke="#b3c2e0" stroke-width="1.1" pathLength="1"/>`);
  const dots = [...new Set(lines.join(" ").split(" "))].map((point, i) => {
    const r = i % 4 === 0 ? 6 : 3.8;
    return `<g transform="translate(${point})"><use href="#star" x="${-r}" y="${-r}" width="${2*r}" height="${2*r}" fill="#fff"/></g>`;
  });
  note.innerHTML = `
    <svg aria-hidden="true" viewBox="0 0 206 70">
      <path d="M7 39h.1M26 5h.2M37 24h.1M11 59h.2M72 8h.4M68 28h.1M40 64h.1M94 41h.2M121 64h.1M138 28h.3M163 62h.2M180 11h.2M201 44h.4M129 31h.1M108 7h.1M158 50h.2M76 61h.1M47 48h.1M112 25h.2M195 19h.3" stroke="#ffffff72" stroke-linecap="round" stroke-width="1.1"/>
      ${paths.join("")}${dots.join("")}
    </svg>
    <span><small>Бюро штатных аномалий</small><strong>Делаем красиво.</strong></span>`;

  star.replaceWith(trigger);
  trigger.append(star);
  trigger.closest(".brand").after(note);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const stop = () => note.getAnimations?.({subtree:true}).forEach(a => a.cancel());

  function close() {
    stop();
    note.hidden = true;
    header.removeAttribute("data-bsa-open");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-label", "Показать созвездие");
    trigger.removeAttribute("aria-describedby");
    document.removeEventListener("click", outside);
    document.removeEventListener("focusin", outside);
    document.removeEventListener("keydown", escape);
    reduce.removeEventListener("change", stop);
  }
  function outside(e) {
    // При клике не сдвигать ссылку под указателем до её активации.
    if (e.type === "focusin" && !e.target.matches(":focus-visible")) return;
    if (!trigger.contains(e.target) && !note.contains(e.target)) close();
  }
  function escape(e) {
    if (e.key === "Escape") close();
  }

  trigger.addEventListener("click", () => {
    if (!note.hidden) return close();
    header.setAttribute("data-bsa-open", "");
    note.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    trigger.setAttribute("aria-label", "Скрыть созвездие");
    trigger.setAttribute("aria-describedby", note.id);
    document.addEventListener("click", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    reduce.addEventListener("change", stop);
    if (reduce.matches || !note.animate) return;
    note.querySelectorAll("polyline").forEach((line, i) => {
      line.animate([{strokeDasharray:"1 1",strokeDashoffset:1},{strokeDasharray:"1 1",strokeDashoffset:0}],
        {duration:[625,550,285,520,250][i],delay:[0,175,320,350,610][i],fill:"backwards",easing:"ease-out"});
    });
    note.querySelectorAll("g").forEach((dot, i) => {
      dot.animate([{opacity:.3},{opacity:1}], {duration:420,delay:i*27,fill:"backwards"});
    });
  });
})();
