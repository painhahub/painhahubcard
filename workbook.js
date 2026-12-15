// Демонстрация работает только с этими вымышленными листами.
(() => {
  const panel = document.getElementById("excel-demo");
  if (!panel) return;

  const sheets = [
    ["Отчёт в Excel", "Telegram-бот", "", "Отчёт в Excel"],
    ["Telegram-бот", "Скрипт", "Отчёт в Excel", "Telegram-бот"],
    ["Скрипт", "Отчёт в Excel", "Отчёт в Excel", "Telegram-бот"]
  ];
  const book = panel.querySelector(".workbook");
  const picker = book.querySelector(".sheet-picker");
  const days = [...picker.querySelectorAll("input")];
  const status = book.querySelector(".workbook__status");
  const button = book.querySelector("button");
  const table = book.querySelector("table");
  const [first, second] = table.tHead.rows[0].cells;
  const body = table.tBodies[0];

  function row(name, value) {
    const tr = body.insertRow();
    tr.insertCell().textContent = name;
    const cell = tr.insertCell();
    cell.textContent = value === "" ? "пусто" : value;
    if (value === "") cell.className = "is-empty";
    return tr;
  }

  function showDay() {
    const i = days.findIndex(day => day.checked);
    table.setAttribute("aria-label", "Заявки: " + days[i].getAttribute("aria-label"));
    first.textContent = "№";
    second.textContent = "Тип заявки";
    body.replaceChildren();
    sheets[i].forEach((value, index) => row(index + 1, value));
    button.textContent = "Собрать сводку";
    book.classList.remove("is-total");
    status.hidden = true;
    picker.hidden = false;
  }

  function summarize() {
    const rows = sheets.flat();
    const counts = new Map();
    let used = 0;
    for (const cell of rows) {
      const value = cell.trim();
      if (!value) continue;
      counts.set(value, (counts.get(value) || 0) + 1);
      used++;
    }

    table.setAttribute("aria-label", "Сводка по всем трём листам");
    first.textContent = "Тип заявки";
    second.textContent = "Количество";
    body.replaceChildren();
    const sorted = [...counts].sort((a, b) => b[1] - a[1]);
    for (const [name, count] of sorted) {
      row(name, count).style.setProperty("--bar", (100 * count / sorted[0][1]) + "%");
    }
    row("Всего", used);
    picker.hidden = true;
    status.hidden = false;
    status.textContent = "Учтено строк: " + used + " из " + rows.length + ". Пустых ячеек: " + (rows.length - used) + ".";
    book.classList.add("is-total");
    button.textContent = "Посмотреть исходные";
  }

  picker.addEventListener("change", showDay);
  button.addEventListener("click", () => picker.hidden ? showDay() : summarize());
  if (!days.some(input => input.checked)) days[0].checked = true;
  showDay();
  panel.hidden = false;

  // При раскрытии рядом с краем экрана не оставляем пример за сгибом.
  document.querySelectorAll(".case-more").forEach(details => {
    details.addEventListener("toggle", () => {
      if (details.open && details.getBoundingClientRect().bottom > window.innerHeight) {
        details.scrollIntoView({ block: "nearest" });
      }
    });
  });
})();
