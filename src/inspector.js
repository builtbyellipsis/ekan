const sectionNames = {
  all: 'All sections',
  handle: 'Handle',
  control: 'Control unit',
  power: 'Shaft & power',
  lower: 'Sensors & tip'
};

export function createInspector(actions) {
  const panel = document.createElement('aside');
  panel.className = 'ekan-inspector';
  panel.setAttribute('aria-label', 'Assembly inspector');
  panel.innerHTML = `
    <header class="inspector-heading">
      <h1>EKAN</h1>
      <button type="button" class="inspector-reset" title="Reset view (R)" disabled>Reset view</button>
    </header>
    <fieldset disabled>
      <legend>Assembly view</legend>
      <label class="inspector-section">Section <select aria-label="Section"></select></label>
      <div class="inspector-explode">
        <button type="button" class="inspector-mode" title="Toggle exploded view (E)">Explode</button>
        <output for="explode-amount">0%</output>
        <input id="explode-amount" type="range" min="0" max="100" value="0" aria-label="Explode amount">
      </div>
    </fieldset>
    <div class="inspector-parts" aria-label="Components"></div>
    <div class="inspector-detail" aria-live="polite">Loading assembly…</div>
  `;
  document.body.append(panel);

  const select = panel.querySelector('select');
  const slider = panel.querySelector('input');
  const output = panel.querySelector('output');
  const mode = panel.querySelector('.inspector-mode');
  const list = panel.querySelector('.inspector-parts');
  const detail = panel.querySelector('.inspector-detail');
  const reset = panel.querySelector('.inspector-reset');
  let parts = [];

  const state = {
    section: 'all',
    amount: 0,
    load(modelParts, sections) {
      parts = modelParts.slice().sort((a, b) => a.id.localeCompare(b.id));
      for (const [id, name] of Object.entries(sectionNames)) {
        if (id === 'all' || sections[id].available) select.add(new Option(name, id));
      }
      reset.disabled = false;
      panel.querySelector('fieldset').disabled = false;
      state.render('all', 0, null);
    },
    render(section, amount, selected) {
      const rebuildList = section !== state.section || !list.childElementCount;
      state.section = section;
      state.amount = amount;
      select.value = section;
      slider.value = Math.round(amount * 100);
      output.value = `${slider.value}%`;
      mode.textContent = amount > 0 ? 'Assemble' : 'Explode';
      if (rebuildList) {
        const focusedPart = list.contains(document.activeElement) ? document.activeElement.dataset.part : null;
        list.replaceChildren(...parts.filter(part =>
          section === 'all' || part.config.section === section
        ).map(part => {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.part = part.id;
          button.textContent = part.config.name;
          button.addEventListener('click', () => actions.onPart(part.id));
          return button;
        }));
        if (focusedPart) list.querySelector(`[data-part="${focusedPart}"]`)?.focus();
      }
      for (const button of list.children) {
        button.setAttribute('aria-pressed', String(button.dataset.part === selected?.id));
      }
      if (detail.dataset.part === (selected?.id ?? '')) return;
      detail.dataset.part = selected?.id ?? '';
      detail.replaceChildren();
      if (!selected) {
        detail.textContent = 'Select a component to identify it in the model.';
        return;
      }
      const title = document.createElement('strong');
      title.textContent = selected.config.name;
      const description = document.createElement('p');
      description.textContent = selected.config.description;
      const source = document.createElement('small');
      source.textContent = selected.hardwareSource ? 'STL from supplied CAD' : 'Original assembly mesh';
      detail.append(title, description, source);
      if (selected.id !== '16') {
        const focus = document.createElement('button');
        focus.className = 'inspector-focus';
        focus.type = 'button';
        focus.textContent = 'Focus component';
        focus.addEventListener('click', actions.onFocus);
        detail.append(focus);
      }
    }
  };

  select.addEventListener('change', () => actions.onSection(select.value));
  slider.addEventListener('input', () => actions.onAmount(slider.valueAsNumber / 100));
  slider.addEventListener('change', actions.onFrame);
  mode.addEventListener('click', actions.onMode);
  reset.addEventListener('click', actions.onReset);

  if (new URLSearchParams(location.search).has('hardwarePreview')) panel.remove();
  else document.body.classList.add('has-inspector');
  return state;
}
