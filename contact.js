/* Contact section: keeps the WhatsApp link's prefilled message in the language the
   page is in, and reveals the block the same way the rest of the page does.
   Content stays visible by default and is only hidden once it is known to be
   below the fold. */
(function () {
  var a = document.getElementById('wa');
  if (!a) return;

  var BASE = 'https://wa.me/201065876893';
  var MSG = {
    ar: 'أهلاً محمد، شفت البورتفوليو وحبيت أتكلم معاك.',
    en: 'Hi Mohamed, I saw your portfolio and wanted to talk.'
  };

  function lang() {
    return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ar';
  }

  function sync() {
    var l = lang();
    a.setAttribute('href', BASE + '?text=' + encodeURIComponent(MSG[l]));
    a.setAttribute('aria-label', l === 'en'
      ? 'Message Mohamed Amery on WhatsApp at +20 106 587 6893'
      : 'كلّم محمد عَمري على واتساب على الرقم +20 106 587 6893');
  }

  sync();
  try {
    new MutationObserver(sync).observe(document.documentElement,
      { attributes: true, attributeFilter: ['lang'] });
  } catch (e) { /* older browsers: the link keeps its initial language */ }

  var box = document.getElementById('contactBox');
  if (!box) return;
  if (!('IntersectionObserver' in window) ||
      !matchMedia('(prefers-reduced-motion:no-preference)').matches) {
    box.classList.add('in');
    return;
  }
  if (box.getBoundingClientRect().top < innerHeight * 0.9) {
    box.classList.add('in');
    return;
  }
  box.classList.add('pre');
  var io = new IntersectionObserver(function (es) {
    for (var i = 0; i < es.length; i++) {
      if (!es[i].isIntersecting) continue;
      box.classList.add('in');
      io.disconnect();
      return;
    }
  }, { rootMargin: '0px 0px -14% 0px', threshold: 0 });
  io.observe(box);
  addEventListener('scroll', function () {
    if (box.getBoundingClientRect().top < innerHeight * 0.95) box.classList.add('in');
  }, { passive: true });
  setTimeout(function () { box.classList.add('in'); }, 3200);
})();
