/* Side-by-side standalone SVG and the same live vector geometry. */
(async function () {
  'use strict';
  const labels = { idle: 'Đứng', run: 'Chạy', wall: 'Bám tường', swing: 'Đu tơ', reach: 'Bắn tơ', fly: 'Nhảy', tuck: 'Nhào lộn', star: 'Giăng lưới', sit: 'Ngồi xích đu' };
  const checks = [];
  for (const pose of Object.keys(labels)) {
    const j = Spider.POSES[pose];
    const card = document.createElement('div'); card.className = 'card';
    const title = document.createElement('p'); title.textContent = labels[pose]; card.append(title);
    const pair = document.createElement('div'); pair.className = 'pair'; card.append(pair);
    const image = new Image(); image.alt = labels[pose]; image.src = '../assets/spiderman-chibi-v1/' + pose + '.svg'; pair.append(image);
    const canvas = document.createElement('canvas'); canvas.width = 328; canvas.height = 328; pair.append(canvas);
    const info = document.createElement('small'); info.textContent = 'SVG · Canvas'; card.append(info);
    document.getElementById('grid').append(card);
    checks.push(image.decode().then(() => {
      const source = new DOMParser().parseFromString(SpiderArt.svg(j, { pose }), 'image/svg+xml');
      const view = source.documentElement.getAttribute('viewBox').split(' ').map(Number), g = canvas.getContext('2d');
      const scale = canvas.width / view[2];
      Spider.paint(g, { x: -view[0] * scale, y: -view[1] * scale, s: scale * 1000, j, pose });
      const svgCanvas = document.createElement('canvas'); svgCanvas.width = canvas.width; svgCanvas.height = canvas.height;
      const sg = svgCanvas.getContext('2d'); sg.drawImage(image, 0, 0, canvas.width, canvas.height);
      const a = g.getImageData(0, 0, canvas.width, canvas.height).data, b = sg.getImageData(0, 0, canvas.width, canvas.height).data;
      let pixels = 0, difference = 0, edgePixels = 0;
      for (let p = 0; p < a.length; p += 4) {
        if (a[p + 3]) pixels++;
        difference += Math.abs(a[p + 3] - b[p + 3]);
        const n = p / 4, x = n % canvas.width, y = Math.floor(n / canvas.width);
        if ((x < 2 || y < 2 || x > canvas.width - 3 || y > canvas.height - 3) && a[p + 3]) edgePixels++;
      }
      return { pose, pixels, edgePixels, alphaDifference: difference / (canvas.width * canvas.height) };
    }));
  }
  window.previewChecks = await Promise.all(checks);
  document.body.dataset.ready = 'true';
})();
