(() => {
  const block = document.getElementById("project-start");
  const form = document.getElementById("project-lead");
  if (!block || !form) return;
  let base = "";
  try {
    const url = new URL(String(window.PAIN_LEAD_API_ORIGIN || "").trim());
    if (url.protocol === "https:" && !url.username && !url.password &&
        url.pathname === "/" && !url.search && !url.hash &&
        !/^(127\.0\.0\.1|localhost|\[::1\])$/i.test(url.hostname)) base = url.origin;
  } catch { /* Direct contact and copy remain available. */ }
  const draft = document.getElementById("project-draft");
  const contact = document.getElementById("project-contact");
  const submit = document.getElementById("project-send");
  const result = document.getElementById("project-lead-result");
  const fields = document.getElementById("project-contact-fields");
  const availability = document.getElementById("project-lead-availability");
  let ready = false;
  let sent;
  function report(message, state) {
    result.textContent = message;
    result.dataset.state = state;
    result.hidden = false;
  }
  if (base) {
    const statusHeaders = new URL(base).hostname.endsWith(".a.tuna.free")
      ? {"tuna-skip-browser-warning":"1"} : {};
    fetch(base + "/api/lead-status", {
      cache:"no-store", credentials:"omit", signal:AbortSignal.timeout(3000), headers:statusHeaders
    })
      .then(response => response.ok ? response.json() : null)
      .then(info => {
        if (info?.available === true && info.demo === false) {
          ready = true;
          fields.disabled = false;
          submit.disabled = false;
          submit.removeAttribute("aria-describedby");
          availability.hidden = true;
        }
      }).catch(() => {});
  }
  draft.addEventListener("input", () => draft.setCustomValidity(""));
  contact.addEventListener("input", () => contact.setCustomValidity(""));
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!ready || submit.disabled) return;
    const message = draft.value.trim();
    const reply = contact.value.trim();
    if (!message) {
      draft.setCustomValidity("Добавьте пару слов о задаче.");
      draft.reportValidity();
      return;
    }
    if (!reply) {
      contact.setCustomValidity("Оставьте контакт, по которому можно ответить.");
      contact.reportValidity();
      return;
    }
    if (message.length > 3000 || reply.length > 240) {
      report("Текст или контакт слишком длинные. Сократите их и попробуйте ещё раз.","error");
      return;
    }
    const payload = JSON.stringify({message, contact:reply});
    if (sent === payload) {
      report("Эту заявку уже отправили. Повторять не нужно.","success");
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    submit.disabled = true;
    form.setAttribute("aria-busy","true");
    report("Отправляем заявку…","waiting");
    try {
      const response = await fetch(base + "/api/lead", {
        method:"POST", credentials:"omit", headers:{"Content-Type":"application/json"},
        body:payload, signal:controller.signal
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.ok !== true) {
        report(response.status === 429
          ? "Слишком много попыток. Попробуйте позже или скопируйте текст и напишите в Telegram."
          : "Заявка не отправлена. Можно скопировать текст и написать в Telegram.","error");
        return;
      }
      if (data.demo === false) {
        sent = payload;
        report("Заявка отправлена. Отвечу по указанному контакту.","success");
      } else {
        report("Не удалось подтвердить отправку. Черновик остался на месте.","error");
      }
    } catch (error) {
      report(error.name === "AbortError"
        ? "Сервер не ответил вовремя. Не удалось подтвердить отправку."
        : "Нет связи с сервером. Заявка не отправлена.","error");
    } finally {
      clearTimeout(timeout);
      form.removeAttribute("aria-busy");
      submit.disabled = false;
    }
  });
})();