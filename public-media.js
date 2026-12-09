for (const type of ['contextmenu', 'dragstart']) {
  document.addEventListener(type, event => {
    if (event.target.closest('img, video, .ai-media, .ad-image-link, .work-image-link')) {
      event.preventDefault();
    }
  });
}
