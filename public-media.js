const backgrounds = {"--media-1c804a95ed4f8191331e8bf2bae8c266": "https://hannah-portfolio-media.stonyglade16.chatgpt.site/m/1c804a95ed4f8191331e8bf2bae8c266.png"};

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
