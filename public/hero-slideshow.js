/* Slideshow foto hero beranda DEINSA.
 * Pasang: letakkan <div id="hero-slider"></div> di tempat foto hero,
 * lalu tambahkan sebelum </body>:  <script src="/hero-slideshow.js" defer></script>
 * Foto dikelola dari Dashboard Admin > "Slideshow Foto Beranda". */
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbzVUGRXk3b-JEBc86Gu_BZ4oep1CR6dMcISknFtSYrNJCMadYvGenMq-ZJPAlqFa73fLQ/exec?action=getHero';
  var JEDA = 5000; // ms antar foto

  var box = document.getElementById('hero-slider');
  if (!box) return;

  var css = document.createElement('style');
  css.textContent =
    '#hero-slider{position:relative;overflow:hidden;width:100%;aspect-ratio:4/3;border-radius:24px;background:#ece6db}' +
    '#hero-slider .hs-slide{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1s ease}' +
    '#hero-slider .hs-slide.on{opacity:1}' +
    '#hero-slider .hs-dots{position:absolute;left:0;right:0;bottom:12px;display:flex;justify-content:center;gap:8px}' +
    '#hero-slider .hs-dot{width:9px;height:9px;border-radius:50%;border:0;padding:0;background:rgba(255,255,255,.55);cursor:pointer}' +
    '#hero-slider .hs-dot.on{background:#fff;transform:scale(1.25)}' +
    '@media (prefers-reduced-motion:reduce){#hero-slider .hs-slide{transition:none}}';
  document.head.appendChild(css);

  fetch(API).then(function (r) { return r.json(); }).then(function (list) {
    if (!Array.isArray(list) || !list.length) return;

    var slides = list.map(function (u, i) {
      var im = new Image();
      im.className = 'hs-slide' + (i === 0 ? ' on' : '');
      im.alt = 'DEINSA koleksi ' + (i + 1);
      im.decoding = 'async';
      if (i > 0) im.loading = 'lazy';
      im.src = u;
      box.appendChild(im);
      return im;
    });
    if (slides.length < 2) return;

    var dots = document.createElement('div');
    dots.className = 'hs-dots';
    var tombol = slides.map(function (_, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hs-dot' + (i === 0 ? ' on' : '');
      b.setAttribute('aria-label', 'Foto ' + (i + 1));
      b.onclick = function () { pindah(i); mulai(); };
      dots.appendChild(b);
      return b;
    });
    box.appendChild(dots);

    var now = 0, timer = null;
    function pindah(n) {
      slides[now].classList.remove('on'); tombol[now].classList.remove('on');
      now = (n + slides.length) % slides.length;
      slides[now].classList.add('on'); tombol[now].classList.add('on');
    }
    function mulai() {
      clearInterval(timer);
      if (window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
      timer = setInterval(function () { pindah(now + 1); }, JEDA);
    }
    box.addEventListener('mouseenter', function () { clearInterval(timer); });
    box.addEventListener('mouseleave', mulai);

    var x0 = null;
    box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { pindah(now + (dx < 0 ? 1 : -1)); mulai(); }
    }, { passive: true });

    document.addEventListener('visibilitychange', function () { document.hidden ? clearInterval(timer) : mulai(); });
    mulai();
  }).catch(function () { /* gagal memuat: biarkan tampilan bawaan */ });
})();
