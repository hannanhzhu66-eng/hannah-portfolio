(() => {
  const catalogue = window.HANNAH_AD_PROJECTS;
  const projects = catalogue?.projects;
  const host = document.getElementById('ad-projects');
  const storeVideos = document.getElementById('ad-store-videos');
  const status = document.getElementById('ad-gallery-status');
  if (!host || !projects?.length) return;

  const inlineImages = new Map(
    [...document.querySelectorAll('#ad-static [data-image-grid]')].map(grid => [grid.dataset.imageGrid, grid])
  );
  const imageToggle = document.querySelector('#ad-static [data-image-edit-toggle]');
  if (imageToggle) document.querySelector('.ads-toolbar').append(imageToggle);
  const imageTools = document.querySelector('#ad-static [data-image-edit-tools]');
  const imageStatus = document.querySelector('#ad-static [data-image-status]');
  if (imageTools && imageStatus) status.after(imageTools, imageStatus);
  document.getElementById('ad-static')?.remove();

  const storageKey = 'hannah-project-videos-v1';
  const movedFrom = catalogue.movedFrom || {};
  const configVersion = 4;
  const originals = Object.fromEntries(projects.map(project => [project.id, project.items.map(item => item.id)]));
  const indexes = Object.fromEntries(projects.map(project => [project.id, new Map(project.items.map(item => [item.id, item]))]));
  const clone = value => JSON.parse(JSON.stringify(value));
  let order = clone(originals);
  let editing = false;
  const history = [];
  const dialog = document.getElementById('ad-player');
  const video = document.getElementById('ad-player-video');
  const previous = document.getElementById('ad-player-prev');
  const next = document.getElementById('ad-player-next');
  const error = document.getElementById('ad-player-error');
  let playingProject = null;
  let position = 0;
  let origin = null;
  const editToggle = document.getElementById('ad-edit-toggle');
  const undo = document.getElementById('ad-undo');
  const isLandscape = (project, id) => {
    const item = indexes[project.id].get(id);
    return item.width > item.height;
  };
  const isPinned = (project, id) => indexes[project.id].get(id).pinned === true;
  const displayIds = project => {
    const ids = order[project.id];
    const regular = ids.filter(id => !isPinned(project, id));
    return [
      ...regular.filter(id => !isLandscape(project, id)),
      ...regular.filter(id => isLandscape(project, id)),
      ...originals[project.id].filter(id => isPinned(project, id) && ids.includes(id)),
    ];
  };

  function validate(value) {
    if (![1, 2, 3, configVersion].includes(value?.version) || !value.projects) throw Error('Invalid configuration');
    const valid = {};
    for (const project of projects) {
      const ids = value.projects[project.id];
      if (value.version < 3) {
        const sections = new Map();
        for (const id of originals[project.id]) {
          const oldId = (value.version === 1 ? movedFrom[id] : null) || catalogue.movedFromV2?.[id] || project.id;
          if (!sections.has(oldId)) sections.set(oldId, []);
          sections.get(oldId).push(id);
        }
        const migrated = [...sections].flatMap(([oldId, known]) => {
          const previousIds = value.projects[oldId];
          if (previousIds === undefined) return known;
          if (!Array.isArray(previousIds) || new Set(previousIds).size !== previousIds.length) throw Error('Invalid video');
          const allowed = new Set(known);
          return previousIds.filter(id => allowed.has(id));
        });
        if (project.id === 'playable') {
          const requested = catalogue.restorePlayableV3 || [];
          valid[project.id] = [...new Set([...requested, ...migrated])].filter(id => indexes[project.id].has(id));
        } else {
          valid[project.id] = migrated;
        }
        continue;
      }
      if (ids === undefined) {
        valid[project.id] = [...originals[project.id]];
        continue;
      }
      if (!Array.isArray(ids) || ids.length > project.items.length || new Set(ids).size !== ids.length || ids.some(id => !indexes[project.id].has(id))) throw Error('Invalid video');
      valid[project.id] = ids;
    }
    for (const project of projects) {
      const ids = valid[project.id];
      for (const item of project.items) {
        if (item.restoredIn > value.version && !ids.includes(item.id)) ids.push(item.id);
      }
    }
    return valid;
  }
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) order = validate(JSON.parse(saved));
  } catch { status.textContent = '当前显示默认作品顺序。'; }

  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (tag === 'img' && location.protocol === 'https:') node.crossOrigin = 'anonymous';
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (label, action, className) => {
    const node = element('button', className, label);
    node.type = 'button'; node.addEventListener('click', action); return node;
  };
  function save(message) {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: configVersion, projects: order }));
      status.textContent = message + '，已保存到当前浏览器。';
    } catch { status.textContent = message + '，请导出备份以保留修改。'; }
  }
  function commit(value, message) {
    history.push(clone(order));
    if (history.length > 20) history.shift();
    order = value; save(message); render();
  }
  function openVideo(project, index, opener) {
    playingProject = project;
    position = index;
    if (opener) origin = opener;
    const ids = displayIds(project);
    const item = indexes[project.id].get(ids[index]);
    if (!item) return;
    video.pause();
    document.getElementById('ad-player-title').textContent = item.title || project.title;
    document.getElementById('ad-player-count').textContent = `${String(index + 1).padStart(2, '0')} / ${String(ids.length).padStart(2, '0')}`;
    previous.disabled = index === 0;
    next.disabled = index === ids.length - 1;
    error.hidden = true;
    video.poster = item.poster;
    video.src = item.video;
    if (!dialog.open) { dialog.showModal(); document.body.classList.add('ai-player-open'); }
    video.play().catch(() => {});
  }
  function move(project, id, delta) {
    const value = clone(order), ids = value[project.id];
    const siblings = ids.filter(other => !isPinned(project, other) && isLandscape(project, other) === isLandscape(project, id));
    const siblingIndex = siblings.indexOf(id), otherId = siblings[siblingIndex + delta];
    if (siblingIndex === -1 || !otherId) return;
    const index = ids.indexOf(id), other = ids.indexOf(otherId);
    [ids[index], ids[other]] = [ids[other], ids[index]];
    commit(value, '顺序已调整');
    document.getElementById('ad-manage-' + id)?.focus({ preventScroll: true });
  }
  function card(project, item, index) {
    const node = element('article', 'ad-clip');
    node.dataset.clipId = item.id;
    node.dataset.brand = project.id;
    node.dataset.orientation = item.width > item.height ? 'landscape' : 'portrait';
    const preview = button('', () => openVideo(project, index, preview), 'ad-preview');
    preview.id = 'ad-preview-' + item.id;
    preview.setAttribute('aria-label', `播放 ${item.title || project.title} 视频 ${index + 1}`);
    const image = element('img');
    image.loading = 'lazy'; image.decoding = 'async';
    image.src = item.poster; image.alt = ''; image.width = item.width; image.height = item.height;
    const play = element('span', 'ad-play'); play.setAttribute('aria-hidden', 'true');
    const time = element('span', 'ad-duration', `${Math.floor(item.duration / 60)}:${String(Math.floor(item.duration % 60)).padStart(2, '0')}`);
    time.setAttribute('aria-hidden', 'true');
    preview.append(image, play, time); node.append(preview);
    if (editing) {
      const tools = element('div', 'ad-clip-tools');
      const left = button('前移', () => move(project, item.id, -1));
      const siblings = displayIds(project).filter(id => !isPinned(project, id) && isLandscape(project, id) === (item.width > item.height));
      left.id = 'ad-manage-' + item.id; left.disabled = item.pinned || siblings[0] === item.id;
      const right = button('后移', () => move(project, item.id, 1));
      right.disabled = item.pinned || siblings[siblings.length - 1] === item.id;
      const remove = button('移除', () => {
        if (!window.confirm('从当前作品集中移除这段视频？可撤销，视频文件会保留。')) return;
        const value = clone(order); value[project.id] = value[project.id].filter(id => id !== item.id);
        commit(value, '视频已移除'); editToggle.focus({ preventScroll: true });
      }, 'ad-remove');
      tools.append(left, right, remove); node.append(tools);
    }
    return node;
  }
  function appendBrand(name, project) {
    if (project.logo) {
      const logo = element('img');
      logo.loading = 'lazy'; logo.decoding = 'async';
      logo.src = project.logo; logo.alt = ''; logo.width = 36; logo.height = 36;
      name.append(logo);
    }
    name.append(element('span', '', project.title));
  }

  function renderProject(project, ids, offset, pageNumber, pageCount) {
    const block = element('div', 'ad-project-block');
    block.dataset.project = project.id;
    const heading = element('header', 'ad-project-heading');
    const name = element('h3', 'ad-project-name');
    appendBrand(name, project);
    heading.append(name);
    const label = project.label || '信息流视频素材';
    if (pageCount > 1) {
      heading.append(element('span', '', `${label} · ${String(pageNumber).padStart(2, '0')} / ${String(pageCount).padStart(2, '0')}`));
    } else if (project.label) {
      heading.append(element('span', '', project.label));
    }
    const grid = element('div', project.store ? 'ad-video-grid ad-store-video-grid' : 'ad-video-grid');
    ids.forEach((id, index) => grid.append(card(project, indexes[project.id].get(id), offset + index)));
    block.append(heading, grid);
    if (!ids.length) block.append(element('p', 'ad-empty', '当前未展示视频，可通过「恢复全部」重新加入。'));
    return block;
  }

  function page(title) {
    const sheet = element('section', 'ad-project-page');
    sheet.setAttribute('aria-label', title);
    const foot = element('footer', 'sheet-foot');
    foot.append(element('span', '', 'HANNAH ZHU · PORTFOLIO'), element('span'));
    sheet.append(foot);
    return sheet;
  }

  function appendImages(group, projectId) {
    const imageKey = projectId === 'uplive-cuteu' ? 'ad-static-uplive' : 'ad-static-' + projectId;
    const images = inlineImages.get(imageKey);
    if (!images) return;
    const lastPage = group.lastElementChild;
    const grid = lastPage.querySelector('.ad-video-grid');
    images.classList.add('ad-inline-images');
    images.dataset.imageTitle = projectId === 'uplive-cuteu' ? 'Uplive / CuteU' : projects.find(project => project.id === projectId).title;
    images.setAttribute('aria-label', images.dataset.imageTitle + ' 图片素材');
    if (projectId === 'hiya') lastPage.id = 'ad-static';
    grid.classList.add('ad-video-grid-with-images');
    grid.append(images);
  }

  function render() {
    const content = document.createDocumentFragment();
    const storeContent = document.createDocumentFragment();
    const groups = new Map();
    for (const project of projects) {
      const key = project.sharedPage || project.id;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(project);
    }
    for (const [key, members] of groups) {
      const group = element('div', 'ad-project');
      group.dataset.project = key;
      const first = members[0];
      if (first.anchor) group.id = first.anchor;
      if (first.sharedPage) {
        const sheet = page(members.map(project => project.title).join(' / '));
        const heading = element('header', 'ad-project-heading ad-shared-heading');
        const grid = element('div', 'ad-video-grid');
        const pinnedClips = [];
        for (const project of members) {
          const name = element('h3', 'ad-project-name');
          appendBrand(name, project);
          heading.append(name);
          displayIds(project).forEach((id, index) => {
            const clip = card(project, indexes[project.id].get(id), index);
            if (isPinned(project, id)) pinnedClips.push(clip);
            else grid.append(clip);
          });
        }
        grid.append(...pinnedClips);
        sheet.prepend(heading, grid);
        if (!grid.children.length) grid.after(element('p', 'ad-empty', '当前未展示视频，可通过「恢复全部」重新加入。'));
        group.append(sheet);
      } else {
        const ids = displayIds(first);
        const pageSize = first.singlePage ? Math.max(ids.length, 1) : 16;
        const count = Math.max(1, Math.ceil(ids.length / pageSize));
        for (let index = 0; index < count; index++) {
          const offset = index * pageSize;
          const sheet = page(`${first.title} 第 ${index + 1} 页`);
          sheet.prepend(renderProject(first, ids.slice(offset, offset + pageSize), offset, index + 1, count));
          group.append(sheet);
        }
      }
      appendImages(group, key);
      (first.store && storeVideos ? storeContent : content).append(group);
    }
    host.replaceChildren(content);
    storeVideos?.replaceChildren(storeContent);
    undo.disabled = !history.length;
    const sheets = [...document.querySelectorAll('.book > .sheet')];
    const adPages = [...document.querySelectorAll('#ad-design .ad-project-page, #ad-design .ad-image-page')];
    const total = sheets.length - 1 + adPages.length;
    let number = 1;
    for (const sheet of sheets) {
      const pages = sheet.id === 'ad-design' ? adPages : [sheet];
      for (const page of pages) {
        const folio = page.querySelector(':scope > .sheet-foot > span:last-child');
        if (folio) folio.textContent = `${String(number).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
        number++;
      }
    }
  }
  editToggle.addEventListener('click', () => {
    editing = !editing; editToggle.setAttribute('aria-pressed', String(editing));
    editToggle.textContent = editing ? '完成整理' : '整理视频';
    document.getElementById('ad-edit-tools').hidden = !editing;
    status.hidden = !editing; render();
  });
  undo.addEventListener('click', () => {
    if (!history.length) return;
    order = history.pop(); save('已撤销上一步'); render();
  });
  document.getElementById('ad-reset').addEventListener('click', () => {
    if (window.confirm('恢复全部视频及默认顺序？这次操作仍可撤销。')) commit(clone(originals), '已恢复全部视频');
  });
  document.getElementById('ad-export').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ version: configVersion, projects: order }, null, 2)], { type: 'application/json' }));
    const link = element('a'); link.href = url; link.download = 'portfolio-video-order.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000); status.textContent = '顺序配置已导出。';
  });
  const input = document.getElementById('ad-import-file');
  document.getElementById('ad-import').addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    try {
      const file = input.files[0]; if (!file) return; if (file.size > 1048576) throw Error();
      const value = validate(JSON.parse(await file.text()));
      if (window.confirm('用备份中的视频顺序替换当前展示？')) commit(value, '配置已导入');
    } catch { status.textContent = '无法读取此配置，当前作品保持不变。'; }
    input.value = '';
  });
  document.getElementById('ad-player-close').addEventListener('click', () => dialog.close());
  previous.addEventListener('click', () => openVideo(playingProject, position - 1));
  next.addEventListener('click', () => openVideo(playingProject, position + 1));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    video.pause(); video.removeAttribute('src'); video.load(); document.body.classList.remove('ai-player-open');
    if (origin?.isConnected) origin.focus({ preventScroll: true });
  });
  video.addEventListener('contextmenu', event => event.preventDefault());
  video.addEventListener('error', () => { error.hidden = false; });
  render();
})();
