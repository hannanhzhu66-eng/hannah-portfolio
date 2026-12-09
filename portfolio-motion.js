(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.intersectionRatio < 0.25) return;
      entry.target.classList.add('chapter-arrived');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '-58px 0px -6% 0px', threshold: 0.25 });

  document.querySelectorAll('.book .chapter-head, .about > .hand-title, .contents-head').forEach(heading => {
    observer.observe(heading);
  });
})();

(() => {
  const picker = document.querySelector('.chapter-picker');
  if (!picker) return;

  const summary = picker.querySelector('summary');
  const chapters = Array.from(picker.querySelectorAll('a[href^="#"]'), link => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  }));
  let chapterFrame = 0;

  function markCurrentChapter() {
    chapterFrame = 0;
    const current = chapters.findLast(({ section }) => section.getBoundingClientRect().top <= innerHeight * 0.3)
      || chapters.find(({ link }) => link.hash === location.hash);
    for (const chapter of chapters) {
      if (chapter === current) chapter.link.setAttribute('aria-current', 'location');
      else chapter.link.removeAttribute('aria-current');
    }
  }

  picker.addEventListener('toggle', () => {
    if (picker.open && !chapterFrame) chapterFrame = requestAnimationFrame(markCurrentChapter);
  });
  window.addEventListener('scroll', () => {
    if (picker.open && !chapterFrame) chapterFrame = requestAnimationFrame(markCurrentChapter);
  }, { passive: true });
  picker.addEventListener('click', event => {
    const chapter = chapters.find(({ link }) => link === event.target.closest('a'));
    if (!chapter || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    picker.open = false;
    const heading = document.getElementById(chapter.section.getAttribute('aria-labelledby'));
    heading.tabIndex = -1;
    requestAnimationFrame(() => {
      heading.focus({ preventScroll: true });
      chapter.section.scrollIntoView({ block: 'start' });
    });
  });
  document.addEventListener('click', event => {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !picker.open) return;
    picker.open = false;
    summary.focus();
  });

  const canTilt = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  for (const link of document.querySelectorAll('.contents-link')) {
    const swatch = link.querySelector('.swatch');
    link.addEventListener('pointermove', event => {
      if (!canTilt.matches || event.pointerType !== 'mouse') return;
      const bounds = link.getBoundingClientRect();
      swatch.style.setProperty('--tile-y', `${(event.clientX - bounds.left - bounds.width / 2) / bounds.width * 20}deg`);
      swatch.style.setProperty('--tile-x', `${(bounds.top + bounds.height / 2 - event.clientY) / bounds.height * 16}deg`);
    });
    link.addEventListener('pointerleave', () => {
      swatch.style.removeProperty('--tile-x');
      swatch.style.removeProperty('--tile-y');
    });
  }
})();
