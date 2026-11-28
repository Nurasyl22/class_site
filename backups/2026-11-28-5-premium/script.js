// Сайттың қосымша әсерлері:
// 1) карточкаларды тінтуірге қарай 3D-көлбеуту және жарық ізі;
// 2) hero фонындағы шарлардың параллаксы;
// 3) бет оқу жолағы мен «жоғары қайту» түймесі;
// 4) сандардың 0-ден бастап саналуы.
(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hover = window.matchMedia && window.matchMedia('(hover: hover)').matches;

  // --- 1. 3D-көлбеу + жарық ізі ---
  if (hover && !reduce) {
    var items = document.querySelectorAll('.card, .hero-card, .person, .news-item, .photo, .fact, .event');

    Array.prototype.forEach.call(items, function (el) {
      el.addEventListener('mousemove', function (event) {
        var rect = el.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width;
        var y = (event.clientY - rect.top) / rect.height;

        if (el.classList.contains('event') || el.classList.contains('fact')) {
          el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
          el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        } else {
          el.style.setProperty('--ry', ((x - 0.5) * 10).toFixed(2) + 'deg');
          el.style.setProperty('--rx', (-(y - 0.5) * 10).toFixed(2) + 'deg');
          el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
          el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        }
      });

      el.addEventListener('mouseleave', function () {
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--rx', '0deg');
      });
    });

    // --- 2. Hero шарларының параллаксы ---
    var hero = document.querySelector('.hero');
    if (hero) {
      hero.addEventListener('mousemove', function (event) {
        var rect = hero.getBoundingClientRect();
        hero.style.setProperty('--px', (((event.clientX - rect.left) / rect.width) - 0.5).toFixed(3));
        hero.style.setProperty('--py', (((event.clientY - rect.top) / rect.height) - 0.5).toFixed(3));
      });
      hero.addEventListener('mouseleave', function () {
        hero.style.setProperty('--px', '0');
        hero.style.setProperty('--py', '0');
      });
    }
  }

  // --- 3. Оқу жолағы мен «жоғары қайту» ---
  var bar = document.createElement('div');
  bar.className = 'scroll-progress';
  document.body.appendChild(bar);

  var toTop = document.createElement('button');
  toTop.className = 'to-top';
  toTop.type = 'button';
  toTop.textContent = '↑';
  toTop.setAttribute('aria-label', 'Жоғары қайту');
  toTop.setAttribute('title', 'Жоғары қайту');
  document.body.appendChild(toTop);

  function updateScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    bar.style.width = (max > 0 ? (doc.scrollTop / max) * 100 : 0) + '%';
    toTop.classList.toggle('show', doc.scrollTop > 300);
  }

  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll, { passive: true });
  updateScroll();

  toTop.addEventListener('click', function () {
    window.scrollTo(0, 0);
  });

  // --- 4. Сандарды санау ---
  var numbers = document.querySelectorAll('.fact strong, .stat strong');

  function countUp(el) {
    var match = el.textContent.trim().match(/^(\d+)$/);
    if (!match) return;
    var target = parseInt(match[1], 10);
    if (reduce) return;

    var start = null;
    var duration = 1100;

    function step(now) {
      if (start === null) start = now;
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) window.requestAnimationFrame(step);
      else el.textContent = String(target);
    }

    window.requestAnimationFrame(step);
  }

  if (window.IntersectionObserver) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          countUp(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });

    Array.prototype.forEach.call(numbers, function (el) { observer.observe(el); });
  } else {
    Array.prototype.forEach.call(numbers, countUp);
  }
})();
