(() => {
  const triggers = [...document.querySelectorAll('[data-trend-video]')];
  const dialog = document.getElementById('trend-player');
  if (!dialog || !triggers.length) return;

  const video = document.getElementById('trend-player-video');
  const title = document.getElementById('trend-player-title');
  const count = document.getElementById('trend-player-count');
  const error = document.getElementById('trend-player-error');
  const previous = document.getElementById('trend-player-prev');
  const next = document.getElementById('trend-player-next');
  let position = 0;
  let opener = null;

  function show(index) {
    const trigger = triggers[index];
    if (!trigger) return;
    position = index;
    video.pause();
    error.hidden = true;
    title.textContent = trigger.closest('.trend-case').querySelector('h3').textContent;
    count.textContent = `${index + 1} / ${triggers.length}`;
    previous.disabled = index === 0;
    next.disabled = index === triggers.length - 1;
    video.poster = trigger.querySelector('img').src;
    video.src = trigger.dataset.trendVideo;
    video.play().catch(() => {});
  }

  triggers.forEach((trigger, index) => trigger.addEventListener('click', () => {
    opener = trigger;
    dialog.showModal();
    document.body.classList.add('ai-player-open');
    show(index);
  }));
  previous.addEventListener('click', () => show(position - 1));
  next.addEventListener('click', () => show(position + 1));
  document.getElementById('trend-player-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(position + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
    document.body.classList.remove('ai-player-open');
    opener?.focus({ preventScroll: true });
  });
  video.addEventListener('error', () => { error.hidden = false; });
  video.addEventListener('contextmenu', event => event.preventDefault());
})();
