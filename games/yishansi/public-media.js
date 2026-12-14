const backgrounds = {"--media-4049da2120abd428917a9ea30e9753c9": "https://hannah-portfolio-media.stonyglade16.chatgpt.site/m/4049da2120abd428917a9ea30e9753c9.webp", "--media-c95eb01539c12ce6f942d1e7f7625a31": "https://hannah-portfolio-media.stonyglade16.chatgpt.site/m/c95eb01539c12ce6f942d1e7f7625a31.webp", "--media-ee8172fe02f49fe33888621519624e65": "https://hannah-portfolio-media.stonyglade16.chatgpt.site/m/ee8172fe02f49fe33888621519624e65.webp", "--media-37bd20320b26bb36196d34d82aa61c9b": "https://hannah-portfolio-media.stonyglade16.chatgpt.site/m/37bd20320b26bb36196d34d82aa61c9b.webp", "--media-255db43c736f3514e76f307b2151a233": "https://hannah-portfolio-media.stonyglade16.chatgpt.site/m/255db43c736f3514e76f307b2151a233.webp", "--media-0caef254b5316be11c40d227ff0d5e98": "https://hannah-portfolio-media.stonyglade16.chatgpt.site/m/0caef254b5316be11c40d227ff0d5e98.webp"};

for (const [property, source] of Object.entries(backgrounds)) {
  fetch(source, {mode: 'cors', credentials: 'omit'})
    .then(response => {
      if (!response.ok) throw new Error(`Media request failed (${response.status})`);
      return response.blob();
    })
    .then(blob => document.documentElement.style.setProperty(property, `url("${URL.createObjectURL(blob)}")`))
    .catch(error => console.warn('Could not load a portfolio background', error));
}
for (const type of ['contextmenu', 'dragstart']) {
  document.addEventListener(type, event => {
    if (event.target.closest('img, video, .ai-media, .ad-image-link, .work-image-link')) {
      event.preventDefault();
    }
  });
}
