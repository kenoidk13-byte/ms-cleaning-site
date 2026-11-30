(function () {
  var DESIGN_WIDTH = 1920;
  var DESIGN_HEIGHT = 3515;
  var canvas = document.getElementById('canvas');
  var viewport = document.querySelector('.viewport');

  function fit() {
    var scale = window.innerWidth / DESIGN_WIDTH;
    canvas.style.transform = 'scale(' + scale + ')';
    viewport.style.height = (DESIGN_HEIGHT * scale) + 'px';
  }

  window.addEventListener('resize', fit);
  fit();
})();

/*
  Hero grime. The whole first screen starts dirty; moving the pointer across
  it wipes the grime away without a click. On the banner there is an extra
  layer: a darker, desaturated copy of the photo, exactly like the wash demo,
  so wiping reveals the clean image underneath. Foam appears while wiping.
  Reset by reloading.
*/
(function () {
  var layer = document.getElementById('hero-grime');
  if (!layer || !layer.getContext) return;

  var bannerLayer = document.getElementById('banner-grime');
  var foamLayer = document.getElementById('hero-foam');
  var brush = document.getElementById('dust-brush');
  var photo = document.querySelector('.hero-photo');
  var ctx = layer.getContext('2d');
  var bctx = bannerLayer && bannerLayer.getContext ? bannerLayer.getContext('2d') : null;
  var fctx = foamLayer && foamLayer.getContext ? foamLayer.getContext('2d') : null;
  var W = layer.width;
  var H = layer.height;
  var BX = 160, BY = 200, BW = 1600, BH = 736;
  var DARKEN = 1.15; // keep the 15% darker grime requested earlier
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = !window.matchMedia || window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function seeded(seed) {
    return function () {
      seed |= 0;
      seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // Fine film over the entire first screen: tint, blotches, scratches,
  // specks, vignette and a tiny black/white grain tile.
  (function paintFilm() {
    var rnd = seeded(1977);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(48, 58, 66, ' + (0.045 * DARKEN) + ')';
    ctx.fillRect(0, 0, W, H);

    for (var i = 0; i < 54; i++) {
      var x = rnd() * W;
      var y = rnd() * H;
      var r = (0.05 + rnd() * 0.17) * W;
      var blot = ctx.createRadialGradient(x, y, 0, x, y, r);
      blot.addColorStop(0, rnd() > 0.55
        ? 'rgba(105, 84, 60, ' + (0.045 * DARKEN) + ')'
        : 'rgba(38, 50, 60, ' + (0.052 * DARKEN) + ')');
      blot.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = blot;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    ctx.lineCap = 'round';
    for (var j = 0; j < 110; j++) {
      var sx = rnd() * W;
      var sy = rnd() * H;
      var len = (0.02 + rnd() * 0.08) * W;
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.018 + rnd() * 0.045) + ')';
      ctx.lineWidth = (0.6 + rnd() * 2.2) * (W / 1600);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + len, sy + len * 0.2);
      ctx.stroke();
    }

    for (var k = 0; k < 1100; k++) {
      var px = rnd() * W;
      var py = rnd() * H;
      var pr = (0.6 + rnd() * 2.1) * (W / 1600);
      ctx.fillStyle = 'rgba(22, 28, 34, ' + ((0.018 + rnd() * 0.045) * DARKEN) + ')';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    var vignette = ctx.createRadialGradient(
      W / 2, H / 2, Math.min(W, H) * 0.25,
      W / 2, H / 2, Math.max(W, H) * 0.72
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(18, 28, 38, ' + (0.06 * DARKEN) + ')');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    var noiseTile = document.createElement('canvas');
    noiseTile.width = 128;
    noiseTile.height = 128;
    var nctx = noiseTile.getContext('2d');
    var noiseData = nctx.createImageData(128, 128);
    for (var n = 0; n < noiseData.data.length; n += 4) {
      var shade = rnd() > 0.5 ? 255 : 0;
      noiseData.data[n] = shade;
      noiseData.data[n + 1] = shade;
      noiseData.data[n + 2] = shade;
      noiseData.data[n + 3] = Math.floor(rnd() * 24);
    }
    nctx.putImageData(noiseData, 0, 0);
    ctx.fillStyle = ctx.createPattern(noiseTile, 'repeat');
    ctx.fillRect(0, 0, W, H);

    // The demo recipe was painted over an opaque photo; here it sits over the
    // live page, so scale the accumulated film down to a barely visible layer.
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  })();

  // On the banner the grime is an actual copy of the photo, dulled and dirty,
  // so wiping uncovers the clean, brighter image below — as in the demo.
  function paintBanner() {
    if (!bctx || !photo || !photo.naturalWidth) return;
    var rnd = seeded(1977);
    bctx.clearRect(0, 0, BW, BH);
    bctx.drawImage(photo, 0, 0, BW, BH);
    bctx.fillStyle = 'rgba(72, 78, 84, ' + (0.04 * DARKEN) + ')';
    bctx.fillRect(0, 0, BW, BH);

    for (var i = 0; i < 40; i++) {
      var x = rnd() * BW;
      var y = rnd() * BH;
      var r = (0.05 + rnd() * 0.17) * BW;
      var blot = bctx.createRadialGradient(x, y, 0, x, y, r);
      blot.addColorStop(0, rnd() > 0.55
        ? 'rgba(105, 84, 60, ' + (0.03 * DARKEN) + ')'
        : 'rgba(38, 50, 60, ' + (0.035 * DARKEN) + ')');
      blot.addColorStop(1, 'rgba(0, 0, 0, 0)');
      bctx.fillStyle = blot;
      bctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    bctx.lineCap = 'round';
    for (var j = 0; j < 80; j++) {
      var sx = rnd() * BW;
      var sy = rnd() * BH;
      var len = (0.02 + rnd() * 0.08) * BW;
      bctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.018 + rnd() * 0.045) + ')';
      bctx.lineWidth = 0.6 + rnd() * 2.2;
      bctx.beginPath();
      bctx.moveTo(sx, sy);
      bctx.lineTo(sx + len, sy + len * 0.2);
      bctx.stroke();
    }

    for (var k = 0; k < 900; k++) {
      var px = rnd() * BW;
      var py = rnd() * BH;
      var pr = 0.6 + rnd() * 2.1;
      bctx.fillStyle = 'rgba(22, 28, 34, ' + ((0.018 + rnd() * 0.045) * DARKEN) + ')';
      bctx.beginPath();
      bctx.arc(px, py, pr, 0, Math.PI * 2);
      bctx.fill();
    }

    var vignette = bctx.createRadialGradient(
      BW / 2, BH / 2, Math.min(BW, BH) * 0.25,
      BW / 2, BH / 2, Math.max(BW, BH) * 0.72
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(18, 28, 38, ' + (0.045 * DARKEN) + ')');
    bctx.fillStyle = vignette;
    bctx.fillRect(0, 0, BW, BH);

    var noiseTile = document.createElement('canvas');
    noiseTile.width = 128;
    noiseTile.height = 128;
    var nctx = noiseTile.getContext('2d');
    var noiseData = nctx.createImageData(128, 128);
    for (var n = 0; n < noiseData.data.length; n += 4) {
      var shade = rnd() > 0.5 ? 255 : 0;
      noiseData.data[n] = shade;
      noiseData.data[n + 1] = shade;
      noiseData.data[n + 2] = shade;
      noiseData.data[n + 3] = Math.floor(rnd() * 24);
    }
    nctx.putImageData(noiseData, 0, 0);
    bctx.fillStyle = bctx.createPattern(noiseTile, 'repeat');
    bctx.fillRect(0, 0, BW, BH);
  }

  if (photo && photo.complete && photo.naturalWidth) paintBanner();
  else if (photo) photo.addEventListener('load', paintBanner, { once: true });

  var BRUSH = 160;
  var last = null;
  var foamRaf = 0;
  var lastMove = 0;

  function pos(e) {
    var box = layer.getBoundingClientRect();
    var scale = W / box.width;
    var x = (e.clientX - box.left) * scale;
    var y = (e.clientY - box.top) * scale;
    return { x: x, y: y, lx: x, ly: y };
  }

  function dab(p) {
    var g = ctx.createRadialGradient(p.x, p.y, BRUSH * 0.12, p.x, p.y, BRUSH);
    g.addColorStop(0, 'rgba(0, 0, 0, 1)');
    g.addColorStop(0.55, 'rgba(0, 0, 0, 0.82)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, BRUSH, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    if (!bctx) return;
    var bx = p.x - BX, by = p.y - BY;
    var bg = bctx.createRadialGradient(bx, by, BRUSH * 0.12, bx, by, BRUSH);
    bg.addColorStop(0, 'rgba(0, 0, 0, 1)');
    bg.addColorStop(0.55, 'rgba(0, 0, 0, 0.82)');
    bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    bctx.globalCompositeOperation = 'destination-out';
    bctx.fillStyle = bg;
    bctx.beginPath();
    bctx.arc(bx, by, BRUSH, 0, Math.PI * 2);
    bctx.fill();
    bctx.globalCompositeOperation = 'source-over';
  }

  function stroke(from, to) {
    var dx = to.x - from.x;
    var dy = to.y - from.y;
    var dist = Math.hypot(dx, dy);
    var steps = Math.max(1, Math.ceil(dist / (BRUSH * 0.28)));
    for (var i = 1; i <= steps; i++) {
      dab({ x: from.x + dx * i / steps, y: from.y + dy * i / steps });
    }
  }

  function addFoam(p) {
    if (!fctx || reduce) return;
    var r = BRUSH * 0.72;
    var g = fctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    g.addColorStop(0.7, 'rgba(255, 255, 255, 0.12)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    fctx.fillStyle = g;
    fctx.beginPath();
    fctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    fctx.fill();
    lastMove = performance.now();
    if (!foamRaf) foamRaf = requestAnimationFrame(fadeFoam);
  }

  function fadeFoam() {
    fctx.globalCompositeOperation = 'destination-out';
    fctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
    fctx.fillRect(0, 0, W, H);
    fctx.globalCompositeOperation = 'source-over';
    if (performance.now() - lastMove < 1300) foamRaf = requestAnimationFrame(fadeFoam);
    else foamRaf = 0;
  }

  function moveBrush(p) {
    if (!brush || !finePointer || reduce) return;
    brush.style.transform = 'translate3d(' + p.lx + 'px,' + p.ly + 'px,0) translate(-50%, -50%)';
    brush.classList.add('is-active');
  }

  // No click needed: simply moving the pointer across the hero wipes the grime.
  function wipe(e) {
    var p = pos(e);
    moveBrush(p);
    if (last) stroke(last, p); else dab(p);
    last = p;
    addFoam(p);
    if (e.cancelable && e.pointerType !== 'mouse') e.preventDefault();
  }

  function reset() {
    last = null;
    if (brush) brush.classList.remove('is-active');
  }

  layer.addEventListener('pointerenter', function (e) {
    if (e.pointerType === 'mouse') last = null;
    moveBrush(pos(e));
  });
  layer.addEventListener('pointermove', wipe);
  layer.addEventListener('pointerdown', wipe);
  layer.addEventListener('pointerleave', reset);
  layer.addEventListener('pointerup', function () { last = null; });
  layer.addEventListener('pointercancel', reset);
  window.addEventListener('blur', reset);
})();
