(() => {
  const contactDraft = document.getElementById("project-start");
  if (!contactDraft) return;
  const text = contactDraft.querySelector('#project-draft');
  const feedback = contactDraft.querySelector('.project-start__feedback');
  if (!text) return;
  const questions = document.createElement('details');
  questions.className = 'field-questions';
  questions.innerHTML = `<summary>Большая идея? Начните с трёх уточнений</summary>
    <div class="field-fields">
      <label>Что сейчас делаете вручную?<input type="text" maxlength="180" placeholder="Например, свожу таблицы по пятницам"></label>
      <label>Что поступает на вход?<input type="text" maxlength="180" placeholder="Три файла Excel или один пример"></label>
      <label>Какой первый результат уже принёс бы пользу?<input type="text" maxlength="180" placeholder="Одна сводка, которую можно проверить"></label>
      <button class="link field-use-draft" type="button" disabled>Собрать черновик</button>
      <p class="field-muted">Ничего не отправляется. Поля можно заполнить без личных или рабочих данных.</p>
    </div>`;
  text.previousElementSibling.before(questions);
  const fields = [...questions.querySelectorAll('input')];
  const apply = questions.querySelector('.field-use-draft');
  questions.addEventListener('input', () => { apply.disabled = !fields.some(field => field.value.trim()); });
  apply.addEventListener('click', () => {
    const lines = fields.map((field, i) => [['Сейчас', 'На входе', 'Первый полезный результат'][i], field.value.trim()])
      .filter(([, value]) => value).map(([label, value]) => label + ': ' + value);
    if (!lines.length) return;
    const previous = text.value.trim();
    const next = lines.join('\n');
    if (previous.includes(next)) return;
    text.value = previous ? previous + '\n\n' + next : 'Привет! Хочу обсудить небольшой первый шаг.\n\n' + next;
    text.dispatchEvent(new Event('input', {bubbles:true}));
    text.focus();
    text.setSelectionRange(previous ? previous.length + 2 : 0, text.value.length);
    if (feedback) feedback.textContent = 'Уточнения добавлены к черновику. Предыдущий текст сохранён.';
  });
})();
