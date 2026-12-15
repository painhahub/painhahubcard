// Иллюстрация: камера и монитор показывают одно и то же условное окно.
// Данные не кодируются. Плеера, обращения к камере и внешних ресурсов нет.
(() => {
  const film = document.getElementById("proxy-scene");
  if (!film || !("IntersectionObserver" in window)) return;
  const details = film.closest("details");
  const caption = film.querySelector(".transfer__caption");
  const steps = [...details.querySelectorAll("li")];
  const layers = Object.fromEntries([...film.querySelectorAll("[data-layer]")]
    .map(node => [node.dataset.layer, node]));

  // The hand and chassis are a generated photo layer; the camera UI stays live.
  const phonePlate = document.createElementNS("http://www.w3.org/2000/svg", "image");
  phonePlate.setAttribute("class", "transfer__phone-plate");
  phonePlate.setAttribute("x", "-100");
  phonePlate.setAttribute("y", "-161");
  phonePlate.setAttribute("width", "290");
  phonePlate.setAttribute("height", "389");
  phonePlate.setAttribute("preserveAspectRatio", "none");
  phonePlate.setAttribute("opacity", "0");
  const phoneUi = layers.phone.querySelector('g[clip-path="url(#phone-edge)"]');
  if (phoneUi) {
    phonePlate.addEventListener("load", () => {
      phonePlate.setAttribute("opacity", "1");
      layers.phone.classList.add("transfer__phone--photo");
    }, { once: true });
    layers.phone.insertBefore(phonePlate, phoneUi);
    phonePlate.setAttribute("href", "assets/proxy-hand-cinematic.webp");
  }

  // The keyboard, mouse, monitor and desk share one photographic perspective.
  // Mount the live desktop inside the visible LCD area, with the old scene beneath.
  const svgNode = (tag, attributes) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  };
  const workstation = svgNode("g", { opacity: "0", "data-photo-workstation": "" });
  const stationImage = svgNode("image", {
    width: "620", height: "324", preserveAspectRatio: "none"
  });
  const lcd = svgNode("g", { transform: "translate(203.6 109.7) scale(1.032 .923)" });
  const lcdFace = svgNode("use", { href: "#desktop-art", opacity: ".86" });
  const lcdBlur = svgNode("use", { href: "#desktop-art", filter: "url(#back-focus)", opacity: "0" });
  const lcdGlare = svgNode("rect", {
    x: "-179", y: "-101", width: "358", height: "202", rx: "2",
    fill: "url(#glass)", opacity: ".18"
  });
  lcd.append(lcdFace, lcdBlur, lcdGlare);
  workstation.append(stationImage, lcd);
  if (layers.shade) {
    stationImage.addEventListener("load", () => workstation.setAttribute("opacity", "1"), { once: true });
    layers.shade.before(workstation);
    stationImage.setAttribute("href", "assets/proxy-workstation.webp");
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const duration = 7000;
  let visible = false;
  let elapsed = 0;
  let last = 0;
  let frame = 0;
  let stage = 0;
  let wifiLost = false;

  function ease(t, from, to) {
    const k = Math.max(0, Math.min(1, (t - from) / (to - from)));
    return k * k * (3 - 2 * k);
  }

  function transform(node, value) {
    node.setAttribute("transform", value);
  }

  function opacity(node, value) {
    const next = String(value);
    if (node.getAttribute("opacity") !== next) node.setAttribute("opacity", next);
  }

  function announce(next) {
    if (stage === next) return;
    stage = next;
    caption.textContent = ["Windows → телефон", "Одна сеть Wi-Fi", "QR-код на экране",
      "Сканирование", "Настройки получены"][next];
    film.dataset.phase = caption.textContent;
    steps.forEach((step, index) => {
      step.toggleAttribute("data-current", index + 1 === Math.min(next, 3));
    });
  }

  function render(ms, still = false) {
    const t = ms / 1000;
    const turn = ms / duration * Math.PI * 2;
    const enter = ease(t, .14, 1.33);
    const aim = ease(t, 1.72, 3.45);
    const focus = ease(t, 2.94, 3.56);
    const read = ease(t, 4.12, 4.54);
    const leave = ease(t, 5.85, 6.91);
    const travel = (1 - Math.cos(turn)) / 2;
    const drift = still ? 0 : Math.sin(turn * 2.5) * (1 - .76 * focus);
    const adjust = Math.sin(Math.PI * ease(t, 2.82, 3.57));

    // Один проезд: ближайший край стола смещается быстрее дальней стены.
    const magnification = 1.145 - .039 * travel;
    transform(layers.computer, "translate(" + (168 - 17 * travel) + " " + (296 - 145 * magnification) +
      ") skewY(-4) scale(" + magnification + ")");
    transform(layers.keys, "translate(" + (125 - 34 * travel) + " 306) skewY(-4)");
    transform(layers.desk, "translate(" + (-10 - 10 * travel) + " 0)");
    opacity(layers.distance, .69 * aim * (1 - leave));
    opacity(lcdBlur, .76 * focus * (1 - leave));

    // Кисть входит снизу справа и уходит вниз по другой дуге. В точке
    // склейки на экране остаётся только стол, движение не перематывается.
    const x = 484 + 138 * (1 - enter) - 66 * aim + 16 * read - 73 * leave + 2.2 * drift;
    const y = 201 + 351 * (1 - enter) - 18 * aim + 7 * read + 392 * leave +
      2.2 * drift - 10 * Math.sin(Math.PI * aim);
    const scale = .94 + .073 * aim + .07 * read + .07 * leave;
    const angle = 4 + 19 * (1 - enter) - 12 * aim + 4.8 * read - 17 * leave +
      .63 * drift - 3.4 * Math.sin(Math.PI * aim);
    transform(layers.phone, "translate(" + x + " " + y + ") rotate(" + angle + ") skewY(" +
      (1.7 * (1 - aim)) + ") scale(" + (scale * (.89 + .11 * aim)) + " " + scale + ")");
    layers.shade.setAttribute("cx", x);
    opacity(layers.shade, enter * (1 - leave));
    layers.glint.setAttribute("x", -175 + 104 * aim - 55 * read + 84 * leave);

    // Видоискатель смотрит на фрагмент того же окна. Перелёт на несколько
    // пикселей и короткая коррекция объектива заканчиваются до уведомления.
    const seek = ease(t, 1.78, 3.24);
    const dx = -127 * (1 - seek) + 7.6 * adjust - 8 * read + 57 * leave + 1.8 * drift;
    const dy = -3 + 41 * (1 - seek) - 9 * Math.sin(Math.PI * aim) - 2 * drift - 99 * leave;
    const zoom = .79 + .135 * aim + .05 * adjust - .047 * read;
    transform(layers.feed, "translate(" + dx + " " + dy + ") rotate(" + (5.5 - 4.5 * focus - 6 * read + .6 * drift) +
      ") scale(" + zoom + ") translate(-66 -11)");
    opacity(layers.blur, 1 - focus + .66 * read);
    opacity(layers.badge, 1 - ease(t, 1.45, 1.99));
    transform(layers.finder, "scale(" + (1.055 - .055 * focus - .11 * adjust) + ")");
    opacity(layers.finder, .48 + .52 * focus - .83 * read);
    opacity(layers.scan, .57 * ease(t, 3.43, 3.63) * (1 - ease(t, 4.02, 4.22)));
    transform(layers.scan, "translate(0 " + (-52 + 96 * ease(t, 3.43, 4.22)) + ")");
    opacity(layers.received, read);
    transform(layers.received, "translate(0 " + (-65 * (1 - read)) + ")");
    announce(still ? 0 : t < 1.51 ? 1 : t < 2.57 ? 2 : t < 4.38 ? 3 : t < 6.6 ? 4 : 1);
  }

  // This switches only the fictional run. It never requests network state.
  film.dataset.network = "up";
  film.dataset.phase = "Ожидание запуска";
  film.addEventListener("anomaly-wifi", event => {
    wifiLost = event.detail?.failed === true;
    film.dataset.network = wifiLost ? "down" : "up";
    stage = -1;
    elapsed = 0;
    last = 0;
    if (wifiLost) renderOffline();
    else {
      film.dataset.state = "restarting";
      if (reduced.matches) render(3700, true);
      else announce(0);
    }
    sync();
  });

  function renderOffline() {
    // Keep the QR and viewfinder visible but never show the success notification.
    render(3990, true);
    opacity(layers.scan, 0);
    opacity(layers.received, 0);
    caption.textContent = "Нет связи · настройки не применены";
    film.dataset.phase = caption.textContent;
    film.dataset.state = "offline-demo";
  }

  function allowed() {
    return !wifiLost && details.open && visible && !document.hidden && !reduced.matches;
  }

  function tick(now) {
    frame = 0;
    if (!allowed()) return sync();
    if (last) elapsed = (elapsed + Math.max(0, now - last)) % duration;
    last = now;
    render(elapsed);
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (allowed()) {
      if (!frame) {
        film.dataset.state = "playing";
        frame = requestAnimationFrame(tick);
      }
      return;
    }

    cancelAnimationFrame(frame);
    frame = last = 0;
    if (wifiLost && details.open) {
      if (film.dataset.state !== "offline-demo") renderOffline();
      return;
    }
    if (!details.open) {
      elapsed = 0;
      film.dataset.state = "closed";
    } else if (!visible || document.hidden) {
      film.dataset.state = "paused";
    } else if (film.dataset.state !== "poster") {
      elapsed = 0;
      render(3700, true);
      opacity(layers.scan, 0);
      film.dataset.state = "poster";
    }
  }

  const observer = new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting && entry.intersectionRatio > 0;
    sync();
  }, { threshold: [0, .01] });
  observer.observe(film.querySelector(".transfer__stage"));
  details.addEventListener("toggle", sync);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  sync();
})();
