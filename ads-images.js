(() => {
  const dialog = document.getElementById('ad-image-viewer');
  const chapter = document.getElementById('ad-design');
  if (!dialog || !chapter) return;

  const image = document.getElementById('ad-image-large');
  const title = document.getElementById('ad-image-title');
  const count = document.getElementById('ad-image-count');
  const previous = document.getElementById('ad-image-prev');
  const next = document.getElementById('ad-image-next');
  const grids = [...chapter.querySelectorAll('[data-image-grid]')];
  const candidates = Object.fromEntries(grids.map(grid => [
    grid.dataset.imageGrid, [...grid.querySelectorAll('[data-image-id]')].map(card => card.dataset.imageId),
  ]));
  const limits = Object.fromEntries(grids.map(grid => [
    grid.dataset.imageGrid, Number(grid.dataset.imageLimit) || candidates[grid.dataset.imageGrid].length,
  ]));
  const originals = Object.fromEntries(Object.entries(candidates).map(([key, ids]) => [
    key, ids.slice(0, limits[key]),
  ]));
  const cards = new Map([...chapter.querySelectorAll('[data-image-id]')].map(card => [card.dataset.imageId, card]));
  const storageKey = 'hannah-ad-images-v1';
  const configVersion = 2;
  const toggles = [...chapter.querySelectorAll('[data-image-edit-toggle]')];
  const statuses = [...chapter.querySelectorAll('[data-image-status]')];
  const history = [];
  let order = structuredClone(originals);
  let editing = false;
  let collection = [];
  let position = 0;
  let opener = null;

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if ([1, configVersion].includes(saved?.version) && saved.grids) {
      for (const key of Object.keys(originals)) {
        const ids = saved.grids[key];
        if (ids === undefined) continue;
        if (!Array.isArray(ids) || new Set(ids).size !== ids.length || ids.some(id => typeof id !== 'string')) throw Error();
        const retained = ids.filter(id => candidates[key].includes(id));
        const added = candidates[key].filter(id =>
          Number(cards.get(id).dataset.imageAdded) > saved.version && !retained.includes(id)
        );
        order[key] = [...retained, ...added].slice(0, limits[key]);
      }
    }
  } catch {
    order = structuredClone(originals);
  }

  function save(message) {
    let feedback = message + '，已保存到当前浏览器。';
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: configVersion, grids: order }));
    } catch {
      feedback = message + '。浏览器存储不可用，刷新后会恢复默认展示。';
    }
    statuses.forEach(status => { status.textContent = feedback; });
  }

  function commit(updated, message) {
    history.push(structuredClone(order));
    if (history.length > 20) history.shift();
    order = updated;
    save(message);
    render();
  }

  function move(key, id, delta) {
    const updated = structuredClone(order);
    const ids = updated[key];
    const index = ids.indexOf(id);
    const other = index + delta;
    if (other < 0 || other >= ids.length) return;
    [ids[index], ids[other]] = [ids[other], ids[index]];
    commit(updated, '图片顺序已调整');
    cards.get(id).querySelector('[data-image-move]')?.focus({ preventScroll: true });
  }

  for (const grid of grids) {
    const key = grid.dataset.imageGrid;
    for (const id of candidates[key]) {
      const card = cards.get(id);
      const tools = document.createElement('div');
      tools.className = 'ad-clip-tools ad-image-tools';
      for (const [label, delta] of [['前移', -1], ['后移', 1]]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.dataset.imageMove = String(delta);
        button.addEventListener('click', () => move(key, id, delta));
        tools.append(button);
      }
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '删除';
      remove.className = 'ad-remove';
      remove.addEventListener('click', () => {
        const updated = structuredClone(order);
        updated[key] = updated[key].filter(other => other !== id);
        const focus = card.nextElementSibling || card.previousElementSibling;
        commit(updated, '图片已删除，可撤销');
        (focus?.querySelector('a') || toggles[0])?.focus({ preventScroll: true });
      });
      tools.append(remove);
      card.append(tools);
    }
  }

  function render() {
    for (const grid of grids) {
      const ids = order[grid.dataset.imageGrid];
      grid.replaceChildren(...ids.map(id => cards.get(id)));
      ids.forEach((id, index) => {
        const card = cards.get(id);
        card.querySelector('.ad-image-tools').hidden = !editing;
        card.querySelector('[data-image-move="-1"]').disabled = index === 0;
        card.querySelector('[data-image-move="1"]').disabled = index === ids.length - 1;
      });
      if (!ids.length) {
        const empty = document.createElement('p');
        empty.className = 'ad-image-empty';
        empty.textContent = '此组图片已删除，可点击「恢复全部图片」重新展示。';
        grid.append(empty);
      }
    }
    chapter.querySelectorAll('[data-image-undo]').forEach(button => { button.disabled = !history.length; });
  }

  for (const toggle of toggles) {
    toggle.addEventListener('click', () => {
      editing = !editing;
      toggles.forEach(button => {
        button.textContent = editing ? '完成整理' : '整理图片';
        button.setAttribute('aria-pressed', String(editing));
      });
      chapter.querySelectorAll('[data-image-edit-tools], [data-image-status]').forEach(node => { node.hidden = !editing; });
      render();
    });
  }
  chapter.querySelectorAll('[data-image-undo]').forEach(button => button.addEventListener('click', () => {
    if (!history.length) return;
    order = history.pop();
    save('已撤销上一步');
    render();
  }));
  chapter.querySelectorAll('[data-image-reset]').forEach(button => button.addEventListener('click', () => {
    commit(structuredClone(originals), '已恢复全部图片及默认顺序');
  }));

  function show(index) {
    const link = collection[index];
    if (!link) return;
    position = index;
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    count.textContent = `${position + 1} / ${collection.length}`;
    previous.disabled = !position;
    next.disabled = position === collection.length - 1;
  }

  const viewableImage = '.ad-image-link, .work-image-link';
  document.querySelector('.book').addEventListener('click', event => {
    const link = event.target.closest(viewableImage);
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const project = link.closest('[data-work-gallery], .ad-project-block, .ad-project-page');
    if (!project) return;
    event.preventDefault();
    dialog.classList.toggle('artwork-viewer', project.hasAttribute('data-work-gallery'));
    collection = [...project.querySelectorAll(viewableImage)];
    title.textContent = link.closest('[data-image-grid]')?.dataset.imageTitle || project.querySelector('h3, h4').textContent;
    opener = link;
    show(collection.indexOf(link));
    dialog.showModal();
    document.body.classList.add('ai-player-open');
  });

  previous.addEventListener('click', () => show(position - 1));
  next.addEventListener('click', () => show(position + 1));
  document.getElementById('ad-image-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(position + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    image.removeAttribute('src');
    document.body.classList.remove('ai-player-open');
    opener?.focus({ preventScroll: true });
  });
  render();
})();
