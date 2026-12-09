(() => {
  const dialog = document.getElementById('ai-player');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const works = [...document.querySelectorAll('[data-ai-work]')].map(card => ({
    link: card.querySelector('[data-ai-video]'),
    title: card.querySelector('.ai-work-title').textContent.replace(/\s+/g, ' ').trim(),
    description: card.querySelector('.ai-work-description').textContent.trim(),
  }));
  const video = document.getElementById('ai-player-video');
  const title = document.getElementById('ai-player-title');
  const description = document.getElementById('ai-player-description');
  const count = document.getElementById('ai-player-count');
  const previous = document.getElementById('ai-player-prev');
  const next = document.getElementById('ai-player-next');
  const error = document.getElementById('ai-player-error');
  let current = 0;

  function showWork(index) {
    const work = works[index];
    if (!work) return;
    current = index;
    video.pause();
    title.textContent = work.title;
    description.textContent = work.description;
    count.textContent = `AI NATIVE / ${String(index + 1).padStart(2, '0')} — ${String(works.length).padStart(2, '0')}`;
    previous.disabled = index === 0;
    next.disabled = index === works.length - 1;
    error.hidden = true;
    video.poster = work.link.querySelector('img').src;
    video.src = work.link.href;
    if (!dialog.open) {
      dialog.showModal();
      document.body.classList.add('ai-player-open');
    }
    // Playback starts only after a visitor chooses a work.
    video.play().catch(() => {});
  }

  works.forEach((work, index) => {
    work.link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showWork(index);
    });
  });
  dialog.querySelector('.ai-player-close').addEventListener('click', () => dialog.close());
  previous.addEventListener('click', () => showWork(current - 1));
  next.addEventListener('click', () => showWork(current + 1));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
    document.body.classList.remove('ai-player-open');
    works[current].link.focus({ preventScroll: true });
  });
  video.addEventListener('error', () => { error.hidden = false; });
  video.addEventListener('contextmenu', event => event.preventDefault());
})();
