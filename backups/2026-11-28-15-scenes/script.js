/* ============================================================
   БІЗДІҢ СЫНЫП — CLASS ORBIT
   GSAP + ScrollTrigger + Three.js + Lenis + ваниль JS
   ============================================================ */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var fine = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var lenis = null;
  var isSmall = function () { return window.innerWidth <= 980; };
  /* ЛКМ/ПКМ-мен 3D сахналарды басып-сүйреу үшін ортақ күй */
  var sceneDrag = { active: false, button: 0, x: 0, y: 0, spinX: 0, spinY: 0, moved: false };

  if (hasGsap) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    root.classList.add('has-gsap');
  }

  function each(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }
  function qs(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function qsa(sel, ctx) { return (ctx || doc).querySelectorAll(sel); }
  function on(el, type, fn, opts) { if (el) el.addEventListener(type, fn, opts || false); }

  /* Тек өз сайтымыздың http(s)/file сілтемесін қайтарады.
     javascript:, data:, vbscript: және бөтен домендер өткізілмейді. */
  function safeUrl(value) {
    if (!value) return null;
    try {
      var url = new URL(value, window.location.href);
      if (!/^(https?:|file:)$/.test(url.protocol)) return null;
      if (url.host && url.host !== window.location.host) return null;
      return url.href;
    } catch (err) {
      return null;
    }
  }

  /* ============================================================
     01. SMOOTH SCROLL (LENIS) + ANCHORS
     ============================================================ */
  function initLenis() {
    if (reduce || !window.Lenis) return;
    try {
      lenis = new window.Lenis({
        lerp: 0.09,
        wheelMultiplier: 1,
        smoothWheel: true,
        syncTouch: false
      });
      lenis.on('scroll', onScroll);
      if (hasGsap) {
        lenis.on('scroll', window.ScrollTrigger.update);
        window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
        window.gsap.ticker.lagSmoothing(0);
      } else {
        var raf = function (time) { lenis.raf(time); window.requestAnimationFrame(raf); };
        window.requestAnimationFrame(raf);
      }
    } catch (err) {
      lenis = null;
    }
  }

  function scrollToTarget(target) {
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { offset: -76, duration: 1.25 });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  function initAnchors() {
    doc.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
      if (!link || link.classList.contains('skip-link')) return;
      var hash = link.getAttribute('href');
      if (!hash || hash.length < 2) return;
      /* querySelector-ге шикі мән бермейміз: кездейсоқ селектор қатесін тудырмайды */
      var target = doc.getElementById(hash.slice(1));
      if (!target) return;
      event.preventDefault();
      scrollToTarget(target);
    });
  }

  /* ============================================================
     02. PAGE TRANSITION (тек навигация кезінде)
     ============================================================ */
  function initPageTransition() {
    var overlay = qs('.page-transition');
    if (!overlay || reduce) return;
    doc.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a[href]') : null;
      if (!link || link.target || link.hasAttribute('download')) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      var href = link.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(https?:|mailto:|tel:)/i.test(href)) return;
      if (!/\.html($|[?#])/i.test(href)) return;
      var url = safeUrl(link.href);
      if (!url) return;
      event.preventDefault();
      overlay.classList.add('is-active');
      window.setTimeout(function () { window.location.href = url; }, 580);
    });
    on(window, 'pageshow', function () { overlay.classList.remove('is-active'); });
  }

  /* ============================================================
     03. HEADER / MOBILE NAV
     ============================================================ */
  var header = qs('.site-header');
  var nav = qs('.site-nav');
  var menuToggle = qs('.menu-toggle');
  var lastY = 0;

  function closeNav() {
    if (!doc.body.classList.contains('nav-open')) return;
    doc.body.classList.remove('nav-open');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
    if (lenis) lenis.start();
  }

  function initNav() {
    if (menuToggle && nav) {
      on(menuToggle, 'click', function () {
        var open = doc.body.classList.toggle('nav-open');
        menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (lenis) { if (open) lenis.stop(); else lenis.start(); }
      });
      on(nav, 'click', function (event) {
        if (event.target.closest('a')) closeNav();
      });
      on(doc, 'keydown', function (event) {
        if (event.key === 'Escape') closeNav();
      });
      on(window, 'resize', function () {
        if (window.innerWidth > 980) closeNav();
      });
    }
  }

  /* ============================================================
     04. SCROLL PROGRESS / HEADER STATE / TO TOP
     ============================================================ */
  var progress = qs('.scroll-progress');
  var toTop = qs('.to-top');

  function onScroll() {
    var y = window.scrollY || doc.documentElement.scrollTop || 0;
    if (header) {
      header.classList.toggle('is-scrolled', y > 28);
      if (!doc.body.classList.contains('nav-open')) {
        header.classList.toggle('is-hidden', y > lastY && y > 520);
      }
    }
    if (progress) {
      var max = doc.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(y / max, 1) : 0;
      progress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    if (toTop) toTop.classList.toggle('is-visible', y > 520);
    lastY = y;
  }

  function initScrollUi() {
    on(window, 'scroll', onScroll, { passive: true });
    on(window, 'resize', onScroll, { passive: true });
    onScroll();
    if (toTop) {
      on(toTop, 'click', function () {
        if (lenis) lenis.scrollTo(0, { duration: 1.4 });
        else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      });
    }
  }

  /* ============================================================
     05. REVEAL (IntersectionObserver — GSAP-қа тәуелсіз)
     ============================================================ */
  function initReveal() {
    var items = qsa('[data-reveal]');
    if (!items.length) return;
    if (reduce || !window.IntersectionObserver) {
      each(items, function (el) { el.classList.add('is-visible'); });
      return;
    }
    each(items, function (el, i) {
      el.classList.add('will-reveal');
      el.style.setProperty('--reveal-delay', ((i % 4) * 0.055).toFixed(2) + 's');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -7% 0px' });
    each(items, function (el) { io.observe(el); });
  }

  /* ============================================================
     06. SPLIT TEXT (сөздерге бөлу)
     ============================================================ */
  function splitWords(el) {
    if (!el || el.dataset.split === 'done' || el.closest('.hero-title')) return;
    var nodes = Array.prototype.slice.call(el.childNodes);
    nodes.forEach(function (node) {
      if (node.nodeType !== 3 || !node.textContent.trim()) return;
      var raw = node.textContent;
      var leading = /^\s/.test(raw);
      var trailing = /\s$/.test(raw);
      var words = raw.trim().split(/\s+/);
      var frag = doc.createDocumentFragment();
      if (leading) frag.appendChild(doc.createTextNode(' '));
      words.forEach(function (word, i) {
        var wrap = doc.createElement('span');
        wrap.className = 'word-wrap';
        var inner = doc.createElement('span');
        inner.className = 'word';
        inner.style.setProperty('--wd', (i * 0.045).toFixed(3) + 's');
        inner.textContent = word;
        wrap.appendChild(inner);
        frag.appendChild(wrap);
        if (i < words.length - 1) frag.appendChild(doc.createTextNode(' '));
      });
      if (trailing) frag.appendChild(doc.createTextNode(' '));
      node.parentNode.replaceChild(frag, node);
    });
    el.dataset.split = 'done';
    el.classList.add('split');
  }

  function initSplitText() {
    if (reduce) return;
    var targets = qsa('.page-title, .section-head h2, .footer-title, .quote-band blockquote, .explore-head h2, .numbers-head h2');
    if (!targets.length) return;
    each(targets, splitWords);
    if (!window.IntersectionObserver) {
      each(targets, function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    each(targets, function (el) { io.observe(el); });
    window.setTimeout(function () {
      each(targets, function (el) { el.classList.add('is-visible'); });
    }, 4200);
  }

  /* ============================================================
     07. HERO TIMELINE (GSAP)
     ============================================================ */
  function initHeroTimeline() {
    if (!hasGsap || reduce) return;
    var hero = qs('.hero');
    if (!hero) return;
    var tl = window.gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (qs('.hero-kicker', hero)) tl.from(qs('.hero-kicker', hero), { y: 16, autoAlpha: 0, duration: 0.7 }, 0.05);
    var lines = qsa('.hero-title .title-line > span', hero);
    if (lines.length) tl.from(lines, { yPercent: 118, rotateX: -35, autoAlpha: 0, stagger: 0.12, duration: 1.05 }, 0.15);
    if (qs('.hero-lede', hero)) tl.from(qs('.hero-lede', hero), { y: 20, autoAlpha: 0, duration: 0.8 }, 0.55);
    if (qs('.hero-actions', hero)) tl.from(qs('.hero-actions', hero), { y: 18, autoAlpha: 0, duration: 0.75 }, 0.68);
    if (qs('.hero-panel', hero)) tl.from(qs('.hero-panel', hero), { y: 36, autoAlpha: 0, rotateY: -7, duration: 1.1 }, 0.45);
    if (qs('.hero-bottom', hero)) tl.from(qs('.hero-bottom', hero), { autoAlpha: 0, y: 16, duration: 0.7 }, 0.9);
  }

  /* ============================================================
     08. COUNT UP
     ============================================================ */
  function animateCount(el) {
    if (reduce) return;
    var raw = el.textContent.trim();
    var match = raw.match(/^(\d+)$/);
    if (!match) return;
    var target = parseInt(match[1], 10);
    if (target > 2100) return;
    var start = null;
    function step(now) {
      if (start === null) start = now;
      var p = Math.min((now - start) / 1300, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) window.requestAnimationFrame(step);
      else el.textContent = String(target);
    }
    el.textContent = '0';
    window.requestAnimationFrame(step);
  }

  function initCounters() {
    var numbers = qsa('.fact strong, .stat strong, .number-value');
    if (!numbers.length) return;
    if (reduce || !window.IntersectionObserver) {
      if (!reduce) each(numbers, animateCount);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { animateCount(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.55 });
    each(numbers, function (el) { io.observe(el); });
  }

  /* ============================================================
     09. ORBIT DOTS (25 оқушы)
     ============================================================ */
  function buildOrbit(container, radiusBase, radiusStep) {
    if (!container || container.dataset.orbitReady === 'true') return;
    container.dataset.orbitReady = 'true';
    for (var i = 0; i < 25; i++) {
      var angle = (i / 25) * Math.PI * 2;
      var radius = radiusBase + (i % 3) * radiusStep;
      var dot = doc.createElement('span');
      dot.className = 'orbit-dot';
      dot.style.left = (50 + Math.cos(angle) * radius).toFixed(2) + '%';
      dot.style.top = (50 + Math.sin(angle) * radius).toFixed(2) + '%';
      dot.style.animationDelay = (-(i * 0.17)).toFixed(2) + 's';
      container.appendChild(dot);
    }
  }

  function initOrbits() {
    buildOrbit(qs('[data-orbit]'), 42, 5);
    buildOrbit(qs('[data-orbit-map]'), 38, 8);
  }

  /* ============================================================
     10. GSAP SCROLL EFFECTS
     ============================================================ */
  function initScrollEffects() {
    var exploreFallback = qs('.explore');
    if (!hasGsap || reduce) {
      if (exploreFallback) exploreFallback.classList.add('no-pin');
      return;
    }
    var gsap = window.gsap;
    var ST = window.ScrollTrigger;

    // Параллакс суреттер
    each(qsa('[data-parallax]'), function (img) {
      gsap.to(img, {
        yPercent: -9,
        ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    // Манифест: сөздерді жарықтандыру
    var manifesto = qs('.manifesto-text');
    if (manifesto) {
      splitWords(manifesto);
      var words = qsa('.word', manifesto);
      if (words.length) {
        ST.create({
          trigger: '.manifesto',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.4,
          onUpdate: function (self) {
            var count = Math.round(self.progress * words.length);
            each(words, function (word, i) { word.classList.toggle('is-lit', i < count); });
          }
        });
      }
    }

    // Горизонтальді explore
    var explore = qs('.explore');
    var track = qs('.explore-track');
    if (explore && track && window.innerWidth > 980) {
      explore.classList.add('is-pinned');
      var getDistance = function () { return Math.max(0, track.scrollWidth - window.innerWidth + 40); };
      gsap.to(track, {
        x: function () { return -getDistance(); },
        ease: 'none',
        scrollTrigger: {
          trigger: explore,
          start: 'top top',
          end: function () { return '+=' + getDistance(); },
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: function (self) {
            var bar = qs('.explore-progress i');
            if (bar) bar.style.width = (self.progress * 100).toFixed(1) + '%';
          }
        }
      });
    } else if (explore) {
      explore.classList.add('no-pin');
    }

    // Timeline сызығы
    each(qsa('.timeline'), function (line) {
      var fill = qs('.timeline-line', line);
      if (!fill) return;
      gsap.to(fill, {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: { trigger: line, start: 'top 75%', end: 'bottom 60%', scrub: 0.5 }
      });
    });

    // Секция тақырыптарының параллаксы
    each(qsa('.page-index'), function (el) {
      gsap.to(el, {
        yPercent: -16,
        ease: 'none',
        scrollTrigger: { trigger: el.closest('.page-hero') || el, start: 'top top', end: 'bottom top', scrub: true }
      });
    });

    ST.refresh();
  }

  /* ============================================================
     11. ACHIEVEMENT TABS
     ============================================================ */
  var categoryLabels = { olympiad: 'Олимпиада', sport: 'Спорт', creative: 'Шығармашылық' };

  function initTabs() {
    var firstCard = qs('.card.achievement');
    var grid = firstCard ? firstCard.parentElement : null;
    if (!grid) return;
    var cards = Array.prototype.slice.call(grid.children);
    var categories = [];
    each(cards, function (card) {
      var cat = card.getAttribute('data-cat') || 'creative';
      card.setAttribute('data-cat', cat);
      if (categories.indexOf(cat) === -1) categories.push(cat);
    });
    var tabBar = doc.createElement('div');
    tabBar.className = 'tabs filter-chips';
    tabBar.setAttribute('role', 'tablist');
    tabBar.setAttribute('aria-label', 'Жетістік санаттары');
    var all = doc.createElement('button');
    all.type = 'button';
    all.className = 'chip tab is-active';
    all.textContent = 'Барлығы';
    all.setAttribute('data-filter', 'all');
    all.setAttribute('role', 'tab');
    all.setAttribute('aria-selected', 'true');
    tabBar.appendChild(all);
    categories.forEach(function (cat) {
      var button = doc.createElement('button');
      button.type = 'button';
      button.className = 'chip tab';
      button.textContent = categoryLabels[cat] || cat;
      button.setAttribute('data-filter', cat);
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', 'false');
      tabBar.appendChild(button);
    });
    grid.parentNode.insertBefore(tabBar, grid);

    function apply(filter) {
      each(tabBar.querySelectorAll('.tab'), function (tab) {
        var active = tab.getAttribute('data-filter') === filter;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      cards.forEach(function (card) {
        var show = filter === 'all' || card.getAttribute('data-cat') === filter;
        card.classList.toggle('is-filtered', !show);
        if (show) {
          card.classList.remove('is-entering');
          void card.offsetWidth;
          card.classList.add('is-entering');
        }
      });
    }

    on(tabBar, 'click', function (event) {
      var tab = event.target.closest('.tab');
      if (!tab) return;
      apply(tab.getAttribute('data-filter'));
    });
    on(tabBar, 'keydown', function (event) {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      var tabs = Array.prototype.slice.call(tabBar.querySelectorAll('.tab'));
      var index = tabs.indexOf(doc.activeElement);
      if (index === -1) return;
      event.preventDefault();
      var next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : (index - 1 + tabs.length) % tabs.length;
      tabs[next].focus();
      apply(tabs[next].getAttribute('data-filter'));
    });
  }

  /* ============================================================
     12. LIGHTBOX (фотоальбом)
     ============================================================ */
  function initLightbox() {
    var photos = Array.prototype.slice.call(qsa('.photo'));
    if (!photos.length) return;
    var box = doc.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Фотоальбом');
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML =
      '<div class="lightbox-shell">' +
        '<button class="lightbox-close" type="button" aria-label="Жабу">×</button>' +
        '<div class="lightbox-media"></div>' +
        '<div class="lightbox-meta">' +
          '<span class="lightbox-album"></span>' +
          '<h3></h3>' +
          '<p>Сынып өмірінен естелік. Суреттер — үлгі мазмұн.</p>' +
          '<span class="lightbox-count"></span>' +
        '</div>' +
        '<div class="lightbox-nav">' +
          '<button class="lightbox-btn lightbox-prev" type="button" aria-label="Алдыңғы фото">←</button>' +
          '<button class="lightbox-btn lightbox-next" type="button" aria-label="Келесі фото">→</button>' +
        '</div>' +
      '</div>';
    doc.body.appendChild(box);

    var media = qs('.lightbox-media', box);
    var album = qs('.lightbox-album', box);
    var title = qs('.lightbox-meta h3', box);
    var count = qs('.lightbox-count', box);
    var closeBtn = qs('.lightbox-close', box);
    var prevBtn = qs('.lightbox-prev', box);
    var nextBtn = qs('.lightbox-next', box);
    var current = 0;
    var lastFocus = null;

    function render(index) {
      current = (index + photos.length) % photos.length;
      var photo = photos[current];
      var src = safeUrl(photo.getAttribute('data-src'));
      var caption = photo.getAttribute('data-caption') || 'Сынып өмірі';
      var albumName = photo.getAttribute('data-album') || 'Фотоальбом';
      var emoji = photo.getAttribute('data-emoji') || '📸';
      media.innerHTML = '';
      if (src) {
        var img = doc.createElement('img');
        img.src = src;
        img.alt = caption;
        img.decoding = 'async';
        media.appendChild(img);
      } else {
        var art = doc.createElement('div');
        art.className = 'lightbox-art';
        art.textContent = emoji;
        media.appendChild(art);
      }
      album.textContent = albumName;
      title.textContent = caption;
      count.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(photos.length).padStart(2, '0');
    }

    function open(index) {
      lastFocus = doc.activeElement;
      render(index);
      box.classList.add('is-open');
      box.setAttribute('aria-hidden', 'false');
      doc.body.classList.add('lightbox-open');
      if (lenis) lenis.stop();
      closeBtn.focus();
    }

    function close() {
      box.classList.remove('is-open');
      box.setAttribute('aria-hidden', 'true');
      doc.body.classList.remove('lightbox-open');
      if (lenis) lenis.start();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    each(photos, function (photo, index) {
      photo.setAttribute('role', 'button');
      photo.setAttribute('tabindex', '0');
      on(photo, 'click', function () { open(index); });
      on(photo, 'keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(index); }
      });
    });

    on(closeBtn, 'click', close);
    on(prevBtn, 'click', function () { render(current - 1); });
    on(nextBtn, 'click', function () { render(current + 1); });
    on(box, 'click', function (event) { if (event.target === box) close(); });
    on(doc, 'keydown', function (event) {
      if (!box.classList.contains('is-open')) return;
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowLeft') render(current - 1);
      if (event.key === 'ArrowRight') render(current + 1);
      if (event.key === 'Tab') {
        var focusables = [closeBtn, prevBtn, nextBtn];
        var idx = focusables.indexOf(doc.activeElement);
        if (idx === -1) return;
        event.preventDefault();
        var next = event.shiftKey ? (idx - 1 + focusables.length) % focusables.length : (idx + 1) % focusables.length;
        focusables[next].focus();
      }
    });
  }

  /* ============================================================
     13. STUDENTS SEARCH
     ============================================================ */
  function initStudentSearch() {
    var input = qs('[data-student-search]');
    var table = qs('#studentsTable');
    if (!input || !table) return;
    var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr'));
    var count = qs('[data-student-count]');
    var empty = qs('[data-student-empty]');
    var field = input.closest('.search-field');
    var clear = qs('.search-clear', field);

    function update() {
      var term = input.value.trim().toLowerCase();
      var visible = 0;
      rows.forEach(function (row) {
        var show = !term || row.textContent.toLowerCase().indexOf(term) !== -1;
        row.hidden = !show;
        if (show) visible++;
      });
      if (count) count.textContent = visible + ' оқушы';
      if (empty) empty.classList.toggle('is-visible', visible === 0);
      if (field) field.classList.toggle('has-value', input.value.length > 0);
    }

    on(input, 'input', update);
    if (clear) on(clear, 'click', function () { input.value = ''; update(); input.focus(); });
    update();
  }

  /* ============================================================
     14. NEWS FILTER
     ============================================================ */
  function initNewsFilter() {
    var wrap = qs('[data-news-filter]');
    var grid = qs('[data-news-grid]');
    if (!wrap || !grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.news-card'));
    var chips = qs('[data-news-chips]', wrap);
    var count = qs('[data-news-count]', wrap);
    var empty = qs('[data-news-empty]');
    if (!chips) return;
    var categories = [];
    cards.forEach(function (card) {
      var cat = card.getAttribute('data-cat');
      if (cat && categories.indexOf(cat) === -1) categories.push(cat);
    });

    function apply(filter) {
      var visible = 0;
      cards.forEach(function (card) {
        var show = filter === 'all' || card.getAttribute('data-cat') === filter;
        card.classList.toggle('is-hidden', !show);
        if (show) visible++;
      });
      each(chips.querySelectorAll('.chip'), function (chip) {
        chip.classList.toggle('is-active', chip.getAttribute('data-filter') === filter);
      });
      if (count) count.textContent = visible + ' жаңалық';
      if (empty) empty.classList.toggle('is-visible', visible === 0);
    }

    on(chips, 'click', function (event) {
      var chip = event.target.closest('.chip');
      if (chip) apply(chip.getAttribute('data-filter'));
    });
    apply('all');
  }

  /* ============================================================
     15. SCHEDULE (mobile day view + today)
     ============================================================ */
  function initSchedule() {
    var table = qs('#scheduleTable');
    var mobile = qs('[data-schedule-mobile]');
    if (!table) return;
    var heads = Array.prototype.slice.call(table.querySelectorAll('thead th'));
    var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr'));
    var dayHeads = heads.slice(2);
    var today = new Date().getDay();
    var todayIndex = today >= 1 && today <= 5 ? today - 1 : -1;
    if (todayIndex >= 0) {
      if (dayHeads[todayIndex]) dayHeads[todayIndex].classList.add('is-today');
      rows.forEach(function (row) {
        var cell = row.children[2 + todayIndex];
        if (cell) cell.classList.add('is-today');
      });
    }

    if (!mobile) return;
    var tabs = doc.createElement('div');
    tabs.className = 'day-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Апта күндері');
    var panels = doc.createElement('div');
    var active = todayIndex >= 0 ? todayIndex : 0;

    dayHeads.forEach(function (head, dayIndex) {
      var button = doc.createElement('button');
      button.type = 'button';
      button.className = 'day-tab' + (dayIndex === active ? ' is-active' : '');
      button.textContent = head.textContent.trim();
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', dayIndex === active ? 'true' : 'false');
      button.setAttribute('data-day', String(dayIndex));
      tabs.appendChild(button);

      var panel = doc.createElement('div');
      panel.className = 'day-panel' + (dayIndex === active ? ' is-active' : '');
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('data-panel', String(dayIndex));
      rows.forEach(function (row) {
        var item = doc.createElement('div');
        item.className = 'day-row';
        var time = doc.createElement('span');
        time.textContent = row.children[1] ? row.children[1].textContent.trim() : '';
        var subject = doc.createElement('strong');
        subject.textContent = row.children[2 + dayIndex] ? row.children[2 + dayIndex].textContent.trim() : '';
        item.appendChild(time);
        item.appendChild(subject);
        panel.appendChild(item);
      });
      panels.appendChild(panel);
    });

    mobile.appendChild(tabs);
    mobile.appendChild(panels);

    function select(dayIndex) {
      each(tabs.querySelectorAll('.day-tab'), function (tab) {
        var on = tab.getAttribute('data-day') === String(dayIndex);
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      each(panels.querySelectorAll('.day-panel'), function (panel) {
        panel.classList.toggle('is-active', panel.getAttribute('data-panel') === String(dayIndex));
      });
    }

    on(tabs, 'click', function (event) {
      var tab = event.target.closest('.day-tab');
      if (tab) select(tab.getAttribute('data-day'));
    });
    on(tabs, 'keydown', function (event) {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      var list = Array.prototype.slice.call(tabs.querySelectorAll('.day-tab'));
      var idx = list.indexOf(doc.activeElement);
      if (idx === -1) return;
      event.preventDefault();
      var next = event.key === 'ArrowRight' ? (idx + 1) % list.length : (idx - 1 + list.length) % list.length;
      list[next].focus();
      select(list[next].getAttribute('data-day'));
    });
  }

  /* ============================================================
     16. TILT / MAGNETIC / SPOTLIGHT
     ============================================================ */
  function initPointerFx() {
    if (!fine || reduce) return;

    each(qsa('[data-tilt], .card, .person, .news-card, .explore-card, .hero-panel, .photo'), function (el) {
      on(el, 'pointermove', function (event) {
        var rect = el.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width;
        var y = (event.clientY - rect.top) / rect.height;
        el.style.setProperty('--rx', (-(y - 0.5) * 7).toFixed(2) + 'deg');
        el.style.setProperty('--ry', ((x - 0.5) * 7).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        el.style.setProperty('--px', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--py', (y * 100).toFixed(1) + '%');
      });
      on(el, 'pointerleave', function () {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });

    each(qsa('.magnetic, .footer-arrow'), function (el) {
      on(el, 'pointermove', function (event) {
        var rect = el.getBoundingClientRect();
        el.style.setProperty('--mag-x', (((event.clientX - rect.left) / rect.width - 0.5) * 8).toFixed(1) + 'px');
        el.style.setProperty('--mag-y', (((event.clientY - rect.top) / rect.height - 0.5) * 6).toFixed(1) + 'px');
      });
      on(el, 'pointerleave', function () {
        el.style.setProperty('--mag-x', '0px');
        el.style.setProperty('--mag-y', '0px');
      });
    });
  }

  /* ============================================================
     17. PREMIUM CURSOR TRAIL — бір canvas, Lusion деңгейіндегі із
     ============================================================ */
  function initCursorTrail() {
    var mq = window.matchMedia;
    var coarse = !!(mq && (mq('(hover: none)').matches || mq('(pointer: coarse)').matches));
    if (reduce || coarse || (navigator.maxTouchPoints > 0 && window.innerWidth <= 900)) return;
    var canvas = doc.createElement('canvas');
    canvas.className = 'cursor-trail';
    canvas.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(canvas);
    var ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) { canvas.parentNode.removeChild(canvas); return; }

    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = 0, h = 0;
    function resize() {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    on(window, 'resize', resize, { passive: true });

    var pts = [], parts = [];
    var mouse = { x: w / 2, y: h / 2, speed: 0 };
    var state = { glow: 1 };
    var last = { move: 0, spawn: 0, frame: 0, magnet: 0 };
    var magnet = null, magnetRect = null, hoverTarget = 0, visibleUntil = 0, running = true;
    var HUES = [212, 196, 42, 176, 226]; /* indigo / aqua / gold */

    function center(el) {
      var r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }

    function burst(x, y, dx, dy, speed, count) {
      for (var i = 0; i < count && parts.length < 80; i++) {
        var a = Math.atan2(dy, dx) + Math.PI + (Math.random() - .5) * 2.2;
        var v = .5 + Math.random() * (1.3 + speed * 3);
        parts.push({
          x: x + (Math.random() - .5) * 8, y: y + (Math.random() - .5) * 8,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          life: 1, decay: .001 + Math.random() * .0012,
          size: 1 + Math.random() * 2.4,
          hue: HUES[(Math.random() * HUES.length) | 0]
        });
      }
    }

    on(doc, 'pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      var now = performance.now();
      var dt = Math.max(8, now - (last.move || now - 16));
      var dx = event.clientX - mouse.x, dy = event.clientY - mouse.y;
      var instant = Math.min(1, Math.sqrt(dx * dx + dy * dy) / dt * .85);
      mouse.speed += (instant - mouse.speed) * .32;
      mouse.x = event.clientX; mouse.y = event.clientY;
      last.move = now;
      canvas.classList.add('is-active');

      var el = event.target && event.target.closest ? event.target.closest('.card,.person,.news-card,.explore-card,.hero-panel,.photo') : null;
      var want = el ? 1 : 0;
      if (want !== hoverTarget) {
        hoverTarget = want;
        if (window.gsap) window.gsap.to(state, { glow: want ? 1.9 : 1, duration: .5, ease: 'power2.out', overwrite: true });
        else state.glow = want ? 1.9 : 1;
      }

      var btn = event.target && event.target.closest ? event.target.closest('.btn,.magnetic,[data-cursor]') : null;
      if (btn !== magnet) {
        magnet = btn;
        magnetRect = btn ? center(btn) : null;
        if (btn) { burst(mouse.x, mouse.y, 0, 0, .4, 6); last.magnet = now; }
      } else if (btn) {
        magnetRect = center(btn);
      }

      pts.push({ x: mouse.x, y: mouse.y, t: now, s: mouse.speed, life: 1, phase: Math.random() * 6.283 });
      if (pts.length > 44) pts.shift();
      if (mouse.speed > .42 && now - last.spawn > 26) {
        burst(mouse.x, mouse.y, dx, dy, mouse.speed, 2 + ((mouse.speed * 4) | 0));
        last.spawn = now;
      }
    }, { passive: true });

    on(doc, 'pointerdown', function (event) {
      if (event.pointerType === 'touch') {
        mouse.x = event.clientX; mouse.y = event.clientY;
        pts.push({ x: mouse.x, y: mouse.y, t: performance.now(), s: .6, life: 1, phase: 0 });
        burst(mouse.x, mouse.y, 0, 0, .8, 14);
        visibleUntil = performance.now() + 1300;
        canvas.classList.add('is-active');
        return;
      }
      burst(mouse.x, mouse.y, 0, 0, .7, 14);
      state.glow = Math.min(2.4, state.glow + .4);
    });

    on(doc, 'pointerleave', function () { canvas.classList.remove('is-active'); });
    on(doc, 'pointerenter', function () { canvas.classList.add('is-active'); });
    on(doc, 'visibilitychange', function () {
      running = !doc.hidden;
      if (running) { last.frame = performance.now(); window.requestAnimationFrame(frame); }
    });

    function draw(now) {
      ctx.clearRect(0, 0, w, h);
      var glow = state.glow;
      var dt = Math.min(34, now - (last.frame || now));
      last.frame = now;

      for (var i = pts.length - 1; i >= 0; i--) {
        pts[i].life -= dt / (850 + pts[i].s * 700);
        if (pts[i].life <= 0) pts.splice(i, 1);
      }

      var tx = mouse.x, ty = mouse.y;
      if (magnetRect) {
        var mdx = magnetRect.x - tx, mdy = magnetRect.y - ty;
        var md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md < 110) { var pull = (1 - md / 110) * .32; tx += mdx * pull; ty += mdy * pull; }
        else if (now - last.magnet > 600) magnetRect = null;
      }

      if (pts.length > 1) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        /* 1 — біртұтас сыртқы bloom (бір ғана stroke) */
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (var q = 1; q < pts.length - 1; q++) {
          ctx.quadraticCurveTo(pts[q].x, pts[q].y, (pts[q].x + pts[q + 1].x) / 2, (pts[q].y + pts[q + 1].y) / 2);
        }
        ctx.lineTo(tx, ty);
        ctx.lineWidth = (12 + mouse.speed * 26) * glow;
        ctx.globalAlpha = .32;
        ctx.shadowBlur = 26 * glow;
        ctx.shadowColor = 'hsla(212,90%,66%,.75)';
        ctx.strokeStyle = 'hsla(212,90%,66%,.22)';
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;

        /* 2 — сұйық негіз, хроматикалық жиектер мен ақ өзек */
        for (var pass = 0; pass < 4; pass++) {
          for (var j = 1; j < pts.length; j++) {
            var a = pts[j - 1], b = pts[j];
            var life = (a.life + b.life) * .5;
            var sp = (a.s + b.s) * .5;
            var vx = b.x - a.x, vy = b.y - a.y;
            var len = Math.sqrt(vx * vx + vy * vy) || 1;
            var nx = -vy / len, ny = vx / len;
            var wob = Math.sin(now * .004 + b.phase + j * .32) * (1.2 + sp * 3.2) * life;
            var ax = a.x + nx * wob, ay = a.y + ny * wob;
            var bx = b.x + nx * wob, by = b.y + ny * wob;
            if (pass === 1 || pass === 2) {
              var off = (pass === 1 ? 1 : -1) * (1 + sp * 2.5);
              ax += nx * off; bx += nx * off; ay += ny * off; by += ny * off;
            }
            var width = (pass === 3 ? 1.3 : pass === 2 ? 3 : 5 + sp * 10) * life * glow;
            var alpha = (pass === 3 ? .5 : pass === 2 ? .12 : .26) * life;
            var hue = pass === 1 ? 8 : pass === 2 ? 192 : HUES[j % HUES.length];
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx + (j === pts.length - 1 ? (tx - bx) * .35 : 0), by + (j === pts.length - 1 ? (ty - by) * .35 : 0));
            ctx.lineWidth = Math.max(.4, width);
            ctx.strokeStyle = pass === 3 ? 'rgba(255,255,255,' + alpha + ')' : 'hsla(' + hue + ',88%,64%,' + alpha + ')';
            ctx.stroke();
          }
        }

        /* 3 — жылдам қозғалыста із ұзарып, ұшы тартылады */
        if (mouse.speed > .5 && pts.length > 2) {
          var tip = pts[pts.length - 1], prev = pts[pts.length - 2];
          ctx.beginPath();
          ctx.moveTo(tip.x, tip.y);
          ctx.lineTo(tx + (tip.x - prev.x) * 6, ty + (tip.y - prev.y) * 6);
          ctx.lineWidth = 2.4 * mouse.speed * glow;
          ctx.shadowBlur = 18 * glow;
          ctx.shadowColor = 'hsla(212,90%,66%,.8)';
          ctx.strokeStyle = 'rgba(210,235,255,' + (.22 * mouse.speed) + ')';
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }

      /* 4 — бөлшектер: тарайды, еріп жоғалады */
      for (var k = parts.length - 1; k >= 0; k--) {
        var p = parts[k];
        p.x += p.vx; p.y += p.vy;
        p.vx *= .965; p.vy *= .965;
        p.life -= p.decay * dt;
        if (p.life <= 0) { parts.splice(k, 1); continue; }
        ctx.fillStyle = 'hsla(' + p.hue + ',95%,70%,' + (.22 * p.life) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 3.2, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'hsla(' + p.hue + ',95%,86%,' + (.7 * p.life) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      if (!pts.length && !parts.length && now > visibleUntil && !hoverTarget) canvas.classList.remove('is-active');
    }

    function frame(now) {
      if (!running) return;
      draw(now);
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  /* ============================================================
     18. KEYBOARD SHORTCUT
     ============================================================ */
  function initShortcut() {
    on(doc, 'keydown', function (event) {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      var tag = (event.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target.isContentEditable) return;
      var search = qs('[data-student-search], [data-news-search]');
      if (!search) return;
      event.preventDefault();
      search.focus();
    });
  }

  /* ============================================================
     19. THREE.JS SCENES
     ============================================================ */
  function makeGlowTexture(THREE) {
    var canvas = doc.createElement('canvas');
    canvas.width = canvas.height = 128;
    var ctx = canvas.getContext('2d');
    var gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255,255,255,.95)');
    gradient.addColorStop(.22, 'rgba(140,152,255,.6)');
    gradient.addColorStop(.58, 'rgba(57,224,208,.16)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    var texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  function makeParticles(THREE, count, radius, color) {
    var positions = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      var r = radius * (0.28 + Math.random() * 0.72);
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    var material = new THREE.PointsMaterial({
      color: color,
      size: isSmall() ? 0.035 : 0.026,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });
    return new THREE.Points(geometry, material);
  }

  function addGlow(THREE, group, texture, color, scale, z) {
    var sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texture,
      color: color,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    sprite.scale.set(scale, scale, 1);
    sprite.position.z = z || -1.5;
    group.add(sprite);
    return sprite;
  }

  function buildHomeScene(THREE, scene, group, glow) {
    var core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.98, 2),
      new THREE.MeshStandardMaterial({ color: 0x070b18, emissive: 0x1b2460, emissiveIntensity: 0.8, metalness: 0.9, roughness: 0.28 })
    );
    group.add(core);

    var wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.72, 1),
      new THREE.MeshBasicMaterial({ color: 0x6c7cff, wireframe: true, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending })
    );
    group.add(wire);

    var ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.007, 8, 180),
      new THREE.MeshBasicMaterial({ color: 0x39e0d0, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending })
    );
    ring1.rotation.x = Math.PI / 2.25;
    ring1.rotation.y = 0.24;
    group.add(ring1);

    var ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.62, 0.005, 8, 180),
      new THREE.MeshBasicMaterial({ color: 0x6c7cff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending })
    );
    ring2.rotation.x = Math.PI / 1.7;
    ring2.rotation.z = 0.5;
    group.add(ring2);

    var ring3 = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.004, 8, 160),
      new THREE.MeshBasicMaterial({ color: 0xf6c667, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending })
    );
    ring3.rotation.x = Math.PI / 3;
    group.add(ring3);

    var particles = makeParticles(THREE, isSmall() ? 320 : 620, 5.2, 0x9aa5ff);
    group.add(particles);
    addGlow(THREE, group, glow, 0x6c7cff, 6.4, -1.6);

    scene.add(new THREE.AmbientLight(0x6c7cff, 0.55));
    var key = new THREE.PointLight(0x39e0d0, 2.2, 24);
    key.position.set(4, 3, 5);
    scene.add(key);
    var warm = new THREE.PointLight(0xf6c667, 1.1, 20);
    warm.position.set(-4, -2, 3);
    scene.add(warm);

    return {
      update: function (t) {
        core.rotation.y = t * 0.16;
        core.rotation.x = Math.sin(t * 0.32) * 0.12;
        wire.rotation.y = -t * 0.08;
        wire.rotation.x = t * 0.045;
        ring1.rotation.z = t * 0.18;
        ring2.rotation.y = -t * 0.12;
        ring3.rotation.z = -t * 0.22;
        particles.rotation.y = t * 0.022;
      }
    };
  }

  function buildAboutScene(THREE, scene, group, glow) {
    var geometry = new THREE.IcosahedronGeometry(1.65, 3);
    var material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0x3d4bdb) },
        uColorB: { value: new THREE.Color(0x1fa89e) }
      },
      vertexShader: [
        'uniform float uTime;',
        'varying float vDisp;',
        'varying vec3 vNormal;',
        'void main(){',
        '  vec3 p = position;',
        '  float d = sin(p.x * 2.0 + uTime) * 0.065 + sin(p.y * 2.7 + uTime * 1.2) * 0.05 + sin(p.z * 2.2 + uTime * 0.8) * 0.04;',
        '  p += normal * d;',
        '  vDisp = d;',
        '  vNormal = normalize(normalMatrix * normal);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying float vDisp;',
        'varying vec3 vNormal;',
        'uniform vec3 uColorA;',
        'uniform vec3 uColorB;',
        'void main(){',
        '  float f = smoothstep(-0.11, 0.11, vDisp);',
        '  vec3 col = mix(uColorA, uColorB, f);',
        '  float rim = pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0))), 2.0);',
        '  gl_FragColor = vec4(col + rim * 0.28, 0.34 + f * 0.2);',
        '}'
      ].join('\n'),
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var blob = new THREE.Mesh(geometry, material);
    group.add(blob);

    var wire = new THREE.Mesh(
      geometry.clone(),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.045 })
    );
    wire.scale.setScalar(1.02);
    group.add(wire);

    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.006, 8, 180),
      new THREE.MeshBasicMaterial({ color: 0x39e0d0, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending })
    );
    ring.rotation.x = Math.PI / 2.4;
    group.add(ring);

    var particles = makeParticles(THREE, isSmall() ? 220 : 420, 4.8, 0x39e0d0);
    group.add(particles);
    addGlow(THREE, group, glow, 0x6c7cff, 5.8, -1.8);

    return {
      update: function (t) {
        material.uniforms.uTime.value = t;
        blob.rotation.y = t * 0.12;
        blob.rotation.x = Math.sin(t * 0.22) * 0.16;
        wire.rotation.y = blob.rotation.y;
        wire.rotation.x = blob.rotation.x;
        ring.rotation.z = t * 0.16;
        particles.rotation.y = -t * 0.02;
      }
    };
  }

  function buildAchievementsScene(THREE, scene, group, glow) {
    var material = new THREE.MeshStandardMaterial({
      color: 0xf6c667,
      metalness: 1,
      roughness: 0.22,
      emissive: 0x3a2400,
      emissiveIntensity: 0.35
    });
    var knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.22, 0.34, 180, 28, 2, 3), material);
    group.add(knot);

    var wire = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.22, 0.34, 90, 12, 2, 3),
      new THREE.MeshBasicMaterial({ color: 0xffe3a3, wireframe: true, transparent: true, opacity: 0.1 })
    );
    group.add(wire);

    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.42, 0.006, 8, 180),
      new THREE.MeshBasicMaterial({ color: 0x6c7cff, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending })
    );
    ring.rotation.x = Math.PI / 2.2;
    group.add(ring);

    var particles = makeParticles(THREE, isSmall() ? 180 : 340, 4.4, 0xf6c667);
    group.add(particles);
    addGlow(THREE, group, glow, 0xf6c667, 5.2, -1.4);

    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    var key = new THREE.PointLight(0xffd27a, 3.2, 32);
    key.position.set(4, 4, 6);
    scene.add(key);
    var rim = new THREE.PointLight(0x6c7cff, 2.4, 32);
    rim.position.set(-5, -3, 4);
    scene.add(rim);

    return {
      update: function (t) {
        knot.rotation.y = t * 0.24;
        knot.rotation.x = 0.3 + Math.sin(t * 0.22) * 0.14;
        wire.rotation.copy(knot.rotation);
        ring.rotation.z = -t * 0.1;
        particles.rotation.y = t * 0.03;
        key.position.x = Math.cos(t * 0.35) * 4.5;
        key.position.z = Math.sin(t * 0.35) * 4.5;
      }
    };
  }

  function buildScheduleScene(THREE, scene, group, glow) {
    var colors = [0x6c7cff, 0x39e0d0, 0xf6c667];
    var rings = [];
    [1.15, 1.65, 2.15].forEach(function (radius, i) {
      var ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.006, 8, 180),
        new THREE.MeshBasicMaterial({ color: colors[i], transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending })
      );
      ring.rotation.x = Math.PI / 2 + i * 0.22;
      ring.rotation.y = i * 0.38;
      group.add(ring);
      rings.push(ring);
    });

    for (var i = 0; i < 12; i++) {
      var tick = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.11, 0.018),
        new THREE.MeshBasicMaterial({ color: 0x9aa4bf, transparent: true, opacity: 0.42 })
      );
      var angle = (i / 12) * Math.PI * 2;
      tick.position.set(Math.cos(angle) * 2.15, Math.sin(angle) * 2.15, 0);
      tick.rotation.z = angle;
      group.add(tick);
    }

    var core = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 32, 32),
      new THREE.MeshStandardMaterial({ color: 0x0a1024, emissive: 0x6c7cff, emissiveIntensity: 1.2, metalness: 0.7, roughness: 0.2 })
    );
    group.add(core);

    var orbiters = [];
    for (var j = 0; j < 6; j++) {
      var orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 12, 12),
        new THREE.MeshBasicMaterial({ color: j % 2 ? 0x39e0d0 : 0xf6c667 })
      );
      group.add(orb);
      orbiters.push(orb);
    }

    var particles = makeParticles(THREE, isSmall() ? 160 : 300, 4.6, 0x9aa5ff);
    group.add(particles);
    addGlow(THREE, group, glow, 0x39e0d0, 5.4, -1.6);

    scene.add(new THREE.AmbientLight(0x6c7cff, 0.8));
    var point = new THREE.PointLight(0x39e0d0, 2.2, 24);
    point.position.set(3, 3, 5);
    scene.add(point);

    return {
      update: function (t) {
        rings[0].rotation.z = t * 0.22;
        rings[1].rotation.z = -t * 0.16;
        rings[2].rotation.z = t * 0.1;
        core.rotation.y = t * 0.4;
        orbiters.forEach(function (orb, index) {
          var a = t * 0.45 + (index / orbiters.length) * Math.PI * 2;
          var r = index < 3 ? 1.65 : 2.15;
          orb.position.set(Math.cos(a) * r, Math.sin(a) * r, Math.sin(a * 2) * 0.24);
        });
        particles.rotation.y = -t * 0.025;
      }
    };
  }

  function buildStudentsScene(THREE, scene, group, glow) {
    var positions = [];
    var count = 25;
    for (var i = 0; i < count; i++) {
      var y = 1 - (i / (count - 1)) * 2;
      var radius = Math.sqrt(1 - y * y);
      var theta = Math.PI * (3 - Math.sqrt(5)) * i;
      positions.push(Math.cos(theta) * radius * 2.15, y * 2.15, Math.sin(theta) * radius * 2.15);
    }
    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    var points = new THREE.Points(geometry, new THREE.PointsMaterial({
      color: 0x39e0d0,
      size: isSmall() ? 0.1 : 0.085,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    group.add(points);

    var linePositions = [];
    for (var a = 0; a < count; a++) {
      for (var b = a + 1; b < count; b++) {
        var dx = positions[a * 3] - positions[b * 3];
        var dy = positions[a * 3 + 1] - positions[b * 3 + 1];
        var dz = positions[a * 3 + 2] - positions[b * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < 3.4) {
          linePositions.push(positions[a * 3], positions[a * 3 + 1], positions[a * 3 + 2]);
          linePositions.push(positions[b * 3], positions[b * 3 + 1], positions[b * 3 + 2]);
        }
      }
    }
    var lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    var lines = new THREE.LineSegments(lineGeometry, new THREE.LineBasicMaterial({
      color: 0x6c7cff,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending
    }));
    group.add(lines);

    var sphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.15, 2),
      new THREE.MeshBasicMaterial({ color: 0x6c7cff, wireframe: true, transparent: true, opacity: 0.055 })
    );
    group.add(sphere);
    addGlow(THREE, group, glow, 0x39e0d0, 5.6, -1.8);

    return {
      update: function (t) {
        group.rotation.y = t * 0.12;
        group.rotation.x = Math.sin(t * 0.2) * 0.08;
        points.rotation.y = 0;
        lines.rotation.y = 0;
        sphere.rotation.y = -t * 0.05;
      }
    };
  }

  function buildNewsScene(THREE, scene, group, glow) {
    var geometry = new THREE.PlaneGeometry(9, 4.6, 100, 50);
    var material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: [
        'uniform float uTime;',
        'varying vec2 vUv;',
        'varying float vWave;',
        'void main(){',
        '  vUv = uv;',
        '  vec3 p = position;',
        '  float w = sin(p.x * 1.1 + uTime * 0.8) * 0.16 + cos(p.y * 1.8 + uTime * 0.6) * 0.12;',
        '  p.z += w;',
        '  vWave = w;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying vec2 vUv;',
        'varying float vWave;',
        'void main(){',
        '  vec3 a = vec3(0.42, 0.48, 1.0);',
        '  vec3 b = vec3(0.22, 0.88, 0.82);',
        '  vec3 c = vec3(1.0, 0.42, 0.62);',
        '  vec3 col = mix(a, b, vUv.x);',
        '  col = mix(col, c, smoothstep(0.2, 0.9, vUv.y));',
        '  float grid = step(0.985, fract(vUv.x * 18.0)) + step(0.97, fract(vUv.y * 10.0));',
        '  col += grid * 0.18;',
        '  float alpha = 0.14 + smoothstep(-0.2, 0.2, vWave) * 0.18 + grid * 0.07;',
        '  gl_FragColor = vec4(col, alpha);',
        '}'
      ].join('\n'),
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var wave = new THREE.Mesh(geometry, material);
    wave.rotation.x = -0.62;
    wave.position.y = -0.25;
    group.add(wave);

    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.5, 0.006, 8, 180),
      new THREE.MeshBasicMaterial({ color: 0xff6b9d, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending })
    );
    ring.rotation.x = Math.PI / 2.5;
    group.add(ring);

    var particles = makeParticles(THREE, isSmall() ? 160 : 300, 4.8, 0xff8fb5);
    group.add(particles);
    addGlow(THREE, group, glow, 0xff6b9d, 5.2, -2);

    return {
      update: function (t) {
        material.uniforms.uTime.value = t;
        group.rotation.y = Math.sin(t * 0.18) * 0.12;
        ring.rotation.z = t * 0.12;
        particles.rotation.y = t * 0.02;
      }
    };
  }

  function buildGalleryScene(THREE, scene, group, glow) {
    var colors = [0x6c7cff, 0x39e0d0, 0xf6c667, 0xff6b9d, 0x9aa5ff];
    var frames = [];
    for (var i = 0; i < 7; i++) {
      var angle = (i / 7) * Math.PI * 2;
      var frame = new THREE.Group();
      var box = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.74, 0.035),
        new THREE.MeshBasicMaterial({ color: 0x0b1024, transparent: true, opacity: 0.78 })
      );
      frame.add(box);
      var edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(box.geometry),
        new THREE.LineBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 0.82 })
      );
      frame.add(edges);
      var baseY = Math.sin(angle * 2) * 0.5;
      frame.position.set(Math.cos(angle) * 2.45, baseY, Math.sin(angle) * 2.45);
      frame.rotation.y = -angle + Math.PI / 2;
      group.add(frame);
      frames.push({ mesh: frame, baseY: baseY, phase: i * 0.8 });
    }

    var core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.55, 1),
      new THREE.MeshBasicMaterial({ color: 0x6c7cff, wireframe: true, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending })
    );
    group.add(core);
    var particles = makeParticles(THREE, isSmall() ? 180 : 340, 4.6, 0x9aa5ff);
    group.add(particles);
    addGlow(THREE, group, glow, 0x6c7cff, 5.6, -1.6);

    return {
      update: function (t) {
        core.rotation.y = t * 0.3;
        core.rotation.x = t * 0.14;
        particles.rotation.y = -t * 0.025;
        frames.forEach(function (item) {
          item.mesh.position.y = item.baseY + Math.sin(t * 0.55 + item.phase) * 0.16;
          item.mesh.rotation.z = Math.sin(t * 0.35 + item.phase) * 0.08;
        });
      }
    };
  }

  function buildScene(THREE, scene, group, glow, type) {
    switch (type) {
      case 'about': return buildAboutScene(THREE, scene, group, glow);
      case 'achievements': return buildAchievementsScene(THREE, scene, group, glow);
      case 'schedule': return buildScheduleScene(THREE, scene, group, glow);
      case 'students': return buildStudentsScene(THREE, scene, group, glow);
      case 'news': return buildNewsScene(THREE, scene, group, glow);
      case 'gallery': return buildGalleryScene(THREE, scene, group, glow);
      default: return buildHomeScene(THREE, scene, group, glow);
    }
  }

  /* Ақ тақырып үшін 3D.material-дар: additive blend ақ фонда көрінбей қалады,
     сондықтарды қалыпты blend-ке, түстерді қоюрақ, мөлдірлікті жоғары етеміз. */
  function tuneSceneForLight(scene, THREE) {
    function darken(color) {
      var hsl = { h: 0, s: 0, l: 0 };
      color.getHSL(hsl);
      color.setHSL(hsl.h, Math.min(1, hsl.s * 1.1), Math.max(0.08, hsl.l * 0.42));
    }
    scene.traverse(function (obj) {
      var mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
      mats.forEach(function (m) {
        if (!m) return;
        if (m.blending === THREE.AdditiveBlending) m.blending = THREE.NormalBlending;
        if (m.color) darken(m.color);
        if (m.emissive) darken(m.emissive);
        if (m.emissiveIntensity) m.emissiveIntensity *= 0.35;
        if (typeof m.opacity === 'number') m.opacity = Math.min(1, Math.max(0.18, m.opacity * 2.2));
        if (m.uniforms) {
          Object.keys(m.uniforms).forEach(function (key) {
            var value = m.uniforms[key] && m.uniforms[key].value;
            if (value && value.isColor) darken(value);
          });
        }
        m.needsUpdate = true;
      });
    });
  }

  function createScene(container) {
    if (!window.THREE || reduce) return;
    var THREE = window.THREE;
    var type = container.getAttribute('data-scene') || 'home';
    var width = container.clientWidth;
    var height = container.clientHeight;
    if (!width || !height) return;

    var canvas = doc.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isSmall(), alpha: true, powerPreference: 'high-performance' });
    } catch (err) {
      container.removeChild(canvas);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall() ? 1.4 : 1.75));
    renderer.setSize(width, height, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.2);

    var pivot = new THREE.Group();
    var group = new THREE.Group();
    pivot.add(group);
    scene.add(pivot);
    if (!isSmall()) {
      pivot.position.x = type === 'home' ? 1.85 : 2.4;
      pivot.scale.setScalar(type === 'home' ? 0.86 : 0.62);
    } else {
      pivot.scale.setScalar(0.62);
    }

    var glow = makeGlowTexture(THREE);
    var built = buildScene(THREE, scene, group, glow, type);
    tuneSceneForLight(scene, THREE);
    var pointer = { x: 0, y: 0 };
    var smooth = { x: 0, y: 0 };
    var clock = new THREE.Clock();
    var raf = null;
    var active = true;

    if (!isSmall()) {
      on(window, 'pointermove', function (event) {
        pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
        pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    function frame() {
      var t = clock.getElapsedTime();
      smooth.x += (pointer.x - smooth.x) * 0.045;
      smooth.y += (pointer.y - smooth.y) * 0.045;
      pivot.rotation.y = smooth.x * 0.26 + sceneDrag.spinY;
      pivot.rotation.x = Math.max(-1.1, Math.min(1.1, smooth.y * 0.16 + sceneDrag.spinX));
      if (built.update) built.update(t, smooth);
      camera.position.x += (smooth.x * 0.32 - camera.position.x) * 0.03;
      camera.position.y += (-smooth.y * 0.22 - camera.position.y) * 0.03;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      if (!container.classList.contains('is-ready')) container.classList.add('is-ready');
      raf = window.requestAnimationFrame(frame);
    }

    function start() {
      if (raf) return;
      clock.start();
      frame();
    }
    function stop() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
    }

    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        active = entries[0].isIntersecting;
        if (active) start(); else stop();
      }, { threshold: 0 }).observe(container);
    } else {
      start();
    }

    on(doc, 'visibilitychange', function () {
      if (doc.hidden) stop();
      else if (active) start();
    });

    on(window, 'resize', function () {
      var w = container.clientWidth;
      var h = container.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }, { passive: true });
  }

  function initSceneDrag() {
    function interactive(el) {
      return !!(el && el.closest && el.closest('a,button,input,textarea,select,[role="button"]'));
    }
    on(doc, 'pointerdown', function (event) {
      if (event.button !== 0 && event.button !== 2) return;
      if (interactive(event.target)) return;
      sceneDrag.active = true;
      sceneDrag.button = event.button;
      sceneDrag.x = event.clientX;
      sceneDrag.y = event.clientY;
      sceneDrag.moved = false;
      doc.body.classList.add('is-dragging-scene');
    });
    on(doc, 'pointermove', function (event) {
      if (!sceneDrag.active) return;
      var dx = event.clientX - sceneDrag.x;
      var dy = event.clientY - sceneDrag.y;
      sceneDrag.x = event.clientX;
      sceneDrag.y = event.clientY;
      if (Math.abs(dx) + Math.abs(dy) > 2) sceneDrag.moved = true;
      sceneDrag.spinY += dx * 0.006;
      sceneDrag.spinX = Math.max(-1.1, Math.min(1.1, sceneDrag.spinX + dy * 0.004));
    }, { passive: true });
    function end(event) {
      if (!sceneDrag.active) return;
      if (!sceneDrag.moved && event && event.type === 'pointerup') {
        sceneDrag.spinY += sceneDrag.button === 2 ? -0.35 : 0.35;
      }
      sceneDrag.active = false;
      doc.body.classList.remove('is-dragging-scene');
    }
    on(doc, 'pointerup', end);
    on(doc, 'pointercancel', end);
    on(doc, 'contextmenu', function (event) {
      if (!interactive(event.target)) event.preventDefault();
    });
  }

  function initScenes() {
    initSceneDrag();
    each(qsa('.scene[data-scene]'), createScene);
  }

  /* ============================================================
     20. INIT
     ============================================================ */
  function init() {
    initScrollUi();
    initLenis();
    initAnchors();
    initPageTransition();
    initNav();
    initReveal();
    initSplitText();
    initHeroTimeline();
    initCounters();
    initOrbits();
    initTabs();
    initLightbox();
    initStudentSearch();
    initNewsFilter();
    initSchedule();
    initPointerFx();
    initCursorTrail();
    initShortcut();
    initScrollEffects();
    initScenes();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
