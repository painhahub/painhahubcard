(() => {
  const block = document.getElementById("project-start");
  if (!block) return;
  const choices = block.querySelector(".project-start__choices");
  const draft = block.querySelector(".project-start__draft");
  const copy = block.querySelector(".project-start__copy");
  const status = block.querySelector(".project-start__feedback");
  const topics = [...choices.querySelectorAll("input[data-draft]")];
  const drafts = new Map(topics.map(topic => [topic, topic.dataset.draft]));
  let active = topics.find(topic => topic.checked);
  if (!active) return;

  // Keep edits for all three examples while the visitor is on the page.
  drafts.set(active, active === topics[0] ? draft.value : drafts.get(active));
  draft.value = drafts.get(active);
  choices.hidden = false;
  status.hidden = false;
  copy.hidden = false;
  copy.disabled = !draft.value.trim();

  choices.addEventListener("change", ({ target }) => {
    if (!drafts.has(target)) return;
    drafts.set(active, draft.value);
    active = target;
    draft.value = drafts.get(active);
    copy.disabled = !draft.value.trim();
    status.textContent = "Черновик для выбранной задачи открыт.";
  });

  draft.addEventListener("input", () => {
    copy.disabled = !draft.value.trim();
    status.textContent = "";
  });

  copy.addEventListener("click", async () => {
    const message = draft.value.trim();
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      status.textContent = "Текст скопирован. Его можно вставить в Telegram.";
    } catch {
      draft.focus();
      draft.select();
      status.textContent = "Текст выделен. Скопируйте его вручную.";
    }
  });
})();
