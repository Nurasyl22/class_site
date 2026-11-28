/* ============================================================
   БІЗДІҢ СЫНЫП — премиум интерактивтілік
   ============================================================ */
(function () {
  'use strict';

  var mq = window.matchMedia || function () { return { matches: false }; };
  var reduce = mq('(prefers-reduced-motion: reduce)').matches;
  var hover = mq('(hover: hover)').matches;
  var desktop = window.innerWidth > 760;

  /* ---------- 1. Page transition (жүктелу экраны жоқ) ---------- */
  var fade = document.createElement('div');
  fade.className = 'page-fade';
  document.body.appendChild(fade);

  Array.prototype.forEach.call(document.querySelectorAll('a[href$=".html"]'), function (link) {
    link.addEventListener('click', function (event) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      fade.classList.add('show');
      window.setTimeout(function () { window.location.href = link.href; }, 280);
    });
  });

  /* ---------- 2. Text reveal ---------- */
  function splitText(el) {
    Array.prototype.forEach.call(Array.from(el.childNodes), function (node) {
      if (node.nodeType !== 3 || !node.textContent.trim()) return;
      var words = node.textContent.trim().split(/\s+/);
      var frag = document.createDocumentFragment();
      words.forEach(function (word, i) {
        var line = document.createElement('span');
        line.className = 'split-line';
        var inner = document.createElement('span');
        inner.className = 'word';
        inner.style.setProperty('--wd', (i * 0.055).toFixed(2) + 's');
        inner.textContent = word;
        line.appendChild(inner);
        frag.appendChild(line);
        if (i < words.length - 1) frag.appendChild(document.createTextNode(' '));
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('h1, h2'), splitText);
  var heroTitle = document.querySelector('.hero h1');
  if (heroTitle) window.setTimeout(function () { heroTitle.classList.add('is-visible'); }, 180);

  /* ---------- 3. Scroll reveal ---------- */
  var revealSelector = '.section-head, .prose, .section-image, .fact, .card, .person, .news-item, .event, .photo, .rule-list, .table-wrap, .edit-note, .tabs';
  var revealItems = document.querySelectorAll(revealSelector);

  Array.prototype.forEach.call(revealItems, function (el) {
    el.classList.add('reveal');
    var index = Array.prototype.indexOf.call(el.parentElement.children, el);
    el.style.setProperty('--d', (Math.min(index, 8) * 0.06).toFixed(2) + 's');
  });

  if (window.IntersectionObserver) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    Array.prototype.forEach.call(revealItems, function (el) { revealObserver.observe(el); });
  }

  // Қауіпсіздік: observer істемей қалса, мазмұн жасырын қалмайды.
  window.setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll('.reveal'), function (el) { el.classList.add('is-visible'); });
    Array.prototype.forEach.call(document.querySelectorAll('.split-line'), function (el) { el.classList.add('is-visible'); });
  }, 2800);

  /* ---------- 4. Count up ---------- */
  function countUp(el) {
    var match = el.textContent.trim().match(/^(\d+)$/);
    if (!match || reduce) return;
    var target = parseInt(match[1], 10);
    var start = null;
    function step(now) {
      if (start === null) start = now;
      var p = Math.min((now - start) / 1200, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) window.requestAnimationFrame(step);
      else el.textContent = String(target);
    }
    window.requestAnimationFrame(step);
  }

  var numbers = document.querySelectorAll('.fact strong, .stat strong');
  if (window.IntersectionObserver) {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { countUp(entry.target); countObserver.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(numbers, function (el) { countObserver.observe(el); });
  } else {
    Array.prototype.forEach.call(numbers, countUp);
  }

  /* ---------- 5. Scroll progress + back to top ---------- */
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
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  /* ---------- 6. 3D tilt + spotlight + magnetic ---------- */
  if (hover && !reduce) {
    var tiltItems = document.querySelectorAll('.card, .hero-card, .person, .news-item, .photo, .fact, .event');
    Array.prototype.forEach.call(tiltItems, function (el) {
      el.addEventListener('mousemove', function (event) {
        var rect = el.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width;
        var y = (event.clientY - rect.top) / rect.height;
        if (!el.classList.contains('event') && !el.classList.contains('fact')) {
          el.style.setProperty('--ry', ((x - 0.5) * 9).toFixed(2) + 'deg');
          el.style.setProperty('--rx', (-(y - 0.5) * 9).toFixed(2) + 'deg');
        }
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      el.addEventListener('mouseleave', function () {
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--rx', '0deg');
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('.btn, .tab, .to-top, .menu'), function (el) {
      el.addEventListener('mousemove', function (event) {
        var rect = el.getBoundingClientRect();
        el.style.setProperty('--mag-x', (((event.clientX - rect.left) / rect.width - 0.5) * 7).toFixed(1) + 'px');
        el.style.setProperty('--mag-y', (((event.clientY - rect.top) / rect.height - 0.5) * 5).toFixed(1) + 'px');
      });
      el.addEventListener('mouseleave', function () {
        el.style.setProperty('--mag-x', '0px');
        el.style.setProperty('--mag-y', '0px');
      });
    });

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

  /* ---------- 7. Floating particles ---------- */
  if (desktop && hover && !reduce) {
    var heroForParticles = document.querySelector('.hero');
    if (heroForParticles) {
      var canvas = document.createElement('canvas');
      canvas.className = 'particles';
      heroForParticles.appendChild(canvas);
      var ctx = canvas.getContext('2d');
      var w = 0, h = 0, points = [], raf = null;

      function resizeCanvas() {
        var rect = heroForParticles.getBoundingClientRect();
        w = rect.width; h = rect.height;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      function buildPoints() {
        points = [];
        var n = Math.min(26, Math.max(10, Math.floor(w / 44)));
        for (var i = 0; i < n; i++) {
          points.push({
            x: Math.random() * w, y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.22,
            vy: (Math.random() - 0.5) * 0.22,
            r: Math.random() * 1.6 + 0.8
          });
        }
      }
      function drawParticles() {
        ctx.clearRect(0, 0, w, h);
        points.forEach(function (p) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(49,87,213,.24)';
          ctx.fill();
        });
        for (var i = 0; i < points.length; i++) {
          for (var j = i + 1; j < points.length; j++) {
            var dx = points[i].x - points[j].x;
            var dy = points[i].y - points[j].y;
            var d2 = dx * dx + dy * dy;
            if (d2 < 13000) {
              ctx.beginPath();
              ctx.moveTo(points[i].x, points[i].y);
              ctx.lineTo(points[j].x, points[j].y);
              ctx.strokeStyle = 'rgba(49,87,213,' + (0.12 * (1 - d2 / 13000)).toFixed(3) + ')';
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }
        }
        raf = window.requestAnimationFrame(drawParticles);
      }
      function stopParticles() { if (raf) { window.cancelAnimationFrame(raf); raf = null; } }
      function startParticles() { if (!raf) drawParticles(); }

      resizeCanvas(); buildPoints(); startParticles();
      window.addEventListener('resize', function () { resizeCanvas(); buildPoints(); }, { passive: true });
      document.addEventListener('visibilitychange', function () { if (document.hidden) stopParticles(); else startParticles(); });
      if (window.IntersectionObserver) {
        new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting) startParticles(); else stopParticles();
        }, { threshold: 0 }).observe(heroForParticles);
      }
    }
  }

  /* ---------- 8. Tabs (жетістіктер) ---------- */
  var achievementGrid = document.querySelector('#achievements .grid');
  if (achievementGrid) {
    var cards = Array.prototype.slice.call(achievementGrid.children);
    var categories = ['olympiad', 'sport', 'creative', 'creative', 'creative', 'sport'];
    var tabs = [
      ['all', 'Барлығы'], ['olympiad', 'Олимпиада'],
      ['sport', 'Спорт'], ['creative', 'Шығармашылық']
    ];
    var tabBar = document.createElement('div');
    tabBar.className = 'tabs';
    tabBar.setAttribute('role', 'tablist');
    tabs.forEach(function (tab, i) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'tab' + (i === 0 ? ' active' : '');
      button.textContent = tab[1];
      button.setAttribute('data-filter', tab[0]);
      tabBar.appendChild(button);
    });
    achievementGrid.parentNode.insertBefore(tabBar, achievementGrid);
    cards.forEach(function (card, i) { card.setAttribute('data-cat', categories[i] || 'creative'); });

    tabBar.addEventListener('click', function (event) {
      var button = event.target.closest('.tab');
      if (!button) return;
      var filter = button.getAttribute('data-filter');
      Array.prototype.forEach.call(tabBar.querySelectorAll('.tab'), function (t) { t.classList.toggle('active', t === button); });
      cards.forEach(function (card) {
        var show = filter === 'all' || card.getAttribute('data-cat') === filter;
        card.classList.toggle('is-filtered', !show);
        if (show) {
          card.classList.remove('is-entering');
          void card.offsetWidth;
          card.classList.add('is-entering');
        }
      });
    });
  }

  /* ---------- 9. Lightbox (фотоальбом) ---------- */
  var photos = document.querySelectorAll('.photo');
  if (photos.length) {
    var box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<div class="lightbox-card"><button class="lightbox-close" type="button" aria-label="Жабу">×</button>' +
      '<div class="lightbox-emoji"></div><h3></h3><p></p></div>';
    document.body.appendChild(box);

    function openLightbox(photo) {
      var emojiNode = photo.childNodes[0];
      box.querySelector('.lightbox-emoji').textContent = emojiNode ? emojiNode.textContent.trim() : '📸';
      var caption = photo.querySelector('span');
      box.querySelector('h3').textContent = caption ? caption.textContent : 'Сынып өмірі';
      box.querySelector('p').textContent = 'Фотоальбом · Біздің сынып';
      box.classList.add('open');
      box.querySelector('.lightbox-close').focus();
    }
    function closeLightbox() { box.classList.remove('open'); }

    Array.prototype.forEach.call(photos, function (photo) {
      photo.setAttribute('role', 'button');
      photo.setAttribute('tabindex', '0');
      photo.addEventListener('click', function () { openLightbox(photo); });
      photo.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openLightbox(photo); }
      });
    });

    box.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
    box.addEventListener('click', function (event) { if (event.target === box) closeLightbox(); });
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeLightbox(); });
  }

  /* ---------- 10. Hero image + decorative floating shapes ---------- */
  var heroForMedia = document.querySelector('.hero');
  if (heroForMedia && !heroForMedia.querySelector('.hero-media')) {
    var heroImage = document.createElement('img');
    heroImage.className = 'hero-media';
    heroImage.src = 'assets/hero-bg.jpg';
    heroImage.alt = '';
    heroImage.setAttribute('aria-hidden', 'true');
    heroForMedia.insertBefore(heroImage, heroForMedia.firstChild);
  }
  if (desktop && !reduce) {
    var heroForShapes = document.querySelector('.hero');
    if (heroForShapes) {
      ['s1', 's2', 's3'].forEach(function (cls) {
        var shape = document.createElement('i');
        shape.className = 'shape ' + cls;
        heroForShapes.appendChild(shape);
      });
    }
  }
})();
