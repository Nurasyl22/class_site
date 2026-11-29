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
      if (!href || /^(#|https?:|mailto:|tel:|data:|javascript:)/i.test(href)) return;
      /* .html бар да, жоқ та ішкі адрестерге ауысу анимациясы істейді.
         Сурет/CSS/JS сияқты ресурс сілтемелері өткізілмейді. */
      if (/\.(?:css|js|json|xml|txt|pdf|jpe?g|png|gif|svg|webp|ico|woff2?|ttf|mp4)($|[?#])/i.test(href)) return;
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
     09. ORBIT DOTS (23 оқушы)
     ============================================================ */
  function buildOrbit(container, radiusBase, radiusStep) {
    if (!container || container.dataset.orbitReady === 'true') return;
    container.dataset.orbitReady = 'true';
    for (var i = 0; i < 23; i++) {
      var angle = (i / 23) * Math.PI * 2;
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
     11b. ЖЕТІСТІК ТУРАЛЫ ТОЛЫҚ АҚПАРАТ ТЕРЕЗЕСІ
     ============================================================ */
  function initAchievementModal() {
    var cards = qsa('.card.achievement');
    if (!cards.length) return;
    var box = doc.createElement('div');
    box.className = 'achievement-modal';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-hidden', 'true');
    box.setAttribute('aria-label', 'Жетістік туралы ақпарат');
    box.innerHTML =
      '<div class="am-backdrop"></div>' +
      '<div class="am-panel">' +
        '<button class="am-close" type="button" aria-label="Жабу">×</button>' +
        '<div class="am-icon"></div>' +
        '<span class="am-kicker"></span>' +
        '<h3></h3>' +
        '<p class="am-sub"></p>' +
        '<div class="am-grid">' +
          '<div class="am-item"><span>Күні</span><strong data-field="date"></strong></div>' +
          '<div class="am-item"><span>Деңгейі</span><strong data-field="level"></strong></div>' +
          '<div class="am-item"><span>Бағыты</span><strong data-field="category"></strong></div>' +
          '<div class="am-item"><span>Қатысқандар</span><strong data-field="team"></strong></div>' +
          '<div class="am-item"><span>Нәтиже</span><strong data-field="result"></strong></div>' +
          '<div class="am-item"><span>Санат</span><strong data-field="cat"></strong></div>' +
        '</div>' +
        '<p class="am-text"></p>' +
      '</div>';
    doc.body.appendChild(box);

    var panel = qs('.am-panel', box);
    var closeBtn = qs('.am-close', box);
    var icon = qs('.am-icon', box);
    var kicker = qs('.am-kicker', box);
    var heading = qs('h3', panel);
    var sub = qs('.am-sub', panel);
    var text = qs('.am-text', panel);
    var fields = {};
    each(qsa('[data-field]', panel), function (el) { fields[el.getAttribute('data-field')] = el; });
    var lastFocus = null;

    function setField(name, value) {
      if (fields[name]) fields[name].textContent = value || '—';
    }

    function fill(card) {
      var cardTitle = qs('h3', card);
      var cardText = qs('p', card);
      var place = qs('.place', card);
      var emoji = qs('.card-icon', card);
      icon.textContent = emoji ? emoji.textContent : '✦';
      heading.textContent = cardTitle ? cardTitle.textContent : '';
      sub.textContent = cardText ? cardText.textContent : '';
      kicker.textContent = place ? place.textContent : 'Жетістік';
      text.textContent = card.getAttribute('data-details') || '';
      setField('date', card.getAttribute('data-date'));
      setField('level', card.getAttribute('data-level'));
      setField('category', card.getAttribute('data-category'));
      setField('team', card.getAttribute('data-team'));
      setField('result', card.getAttribute('data-result'));
      var labels = { olympiad: 'Пәндік олимпиада', sport: 'Спорт', creative: 'Шығармашылық' };
      setField('cat', labels[card.getAttribute('data-cat')] || 'Жетістік');
    }

    function open(card) {
      lastFocus = doc.activeElement;
      fill(card);
      box.classList.add('is-open');
      box.setAttribute('aria-hidden', 'false');
      doc.body.classList.add('modal-open');
      if (lenis) lenis.stop();
      window.setTimeout(function () { closeBtn.focus({ preventScroll: true }); }, 80);
    }
    function close() {
      if (!box.classList.contains('is-open')) return;
      box.classList.remove('is-open');
      box.setAttribute('aria-hidden', 'true');
      doc.body.classList.remove('modal-open');
      if (lenis) lenis.start();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    each(cards, function (card) {
      var label = qs('h3', card) ? qs('h3', card).textContent : 'Жетістік';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', label + ' — толық ақпарат');
      on(card, 'click', function () { open(card); });
      on(card, 'keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        open(card);
      });
    });
    on(closeBtn, 'click', close);
    on(qs('.am-backdrop', box), 'click', close);
    on(doc, 'keydown', function (event) { if (event.key === 'Escape') close(); });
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
          '<p>Сынып өмірінен естелік.</p>' +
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
     13b. ОҚУШЫ МІНЕЗДЕМЕСІ (профиль + шаршы сурет)
     ============================================================ */
  /* Тізім students.html кестесіндегі есімдерге сәйкеседі. */
  var STUDENT_PROFILES = [
    { name: 'Абдраким Диля Қамбарқызы', role: 'Сынып старостасы', traits: 'Ұйымшыл, жауапты, тиянақты', hobby: 'Кітап оқу, пікірталас', motto: 'Кішкене қадам — үлкен өзгеріс', bio: 'Сыныптың күнделікті ісін ұйымдастырып жүреді. Сабақтан кейін кітап клубына барады, тарихқа қызығады.' },
    { name: 'Жарылғасова Ақтоты', role: 'Спортшы', traits: 'Жігерлі, батыл, командашыл', hobby: 'Волейбол, жүгіру', motto: 'Шаршасаң да, тоқтама', bio: 'Мектептің волейбол командасында ойнайды. Таңертең жүгіріп, күнін сергек бастайды.' },
    { name: 'Махмудгереева Эльмира Маратовна', role: 'Суретші', traits: 'Шығармашыл, байқампаз, ұстамды', hobby: 'Сурет салу, графика', motto: 'Түстер сөзден де көп айтады', bio: 'Мектеп газетіне иллюстрация салады. Бос уақытында қала көріністерінің эскизін жасағанды ұнатады.' },
    { name: 'Нұргелді Бақдәулет Бауржанұлы', role: 'Математик', traits: 'Логикалық, салмақты, көмекке дайын', hobby: 'Шахмат, күрделі есептер', motto: 'Есептің шешімі әрқашан бар', bio: 'Облыстық олимпиадаға дайындалып жүр. Достарына күрделі есептерді түсіндіреді.' },
    { name: 'Пилтан Исмаил Рашидұлы', role: 'Робототехник', traits: 'Техникаға құмар, ұқыпты, табанды', hobby: 'Робот құрастыру, код жазу', motto: 'Бәрін өз қолыңмен жаса', bio: 'Мектептің робототехника үйірмесінде Arduino-мен жұмыс істейді. Кіші сыныптарға бағдарламалауды үйретеді.' },
    { name: 'Темірхан Ақниет Мухтарқызы', role: 'Әнші', traits: 'Әуезді, ашық, сезімтал', hobby: 'Ән айту, домбыра', motto: 'Ән — жүректің тілі', bio: 'Мектеп хорының солисті. Аудандық ән байқауында жүлделі орын алған.' },
    { name: 'Тойлыбай Інкар Сундетқызы', role: 'Биші', traits: 'Серпінді, белсенді, көңілді', hobby: 'Би, заманауи хореография', motto: 'Қозғалыс — өмір', bio: 'Сынып кештерінің сценарийін жазып, би қояды. Мектеп би ансамблінің мүшесі.' },
    { name: 'Ускин Нұрсәт Ерболұлы', role: 'Футболшы', traits: 'Жылдам, батыл, әділ', hobby: 'Футбол, велосипед', motto: 'Команда жеңсе — бәрі жеңеді', bio: 'Мектеп құрамасының қорғаушысы. Жаттығудан кейін кіші сынып оқушыларымен доп ойнайды.' },
    { name: 'Фахреддинқызы Сымбат', role: 'Ақын', traits: 'Ойшыл, байқампаз, нәзік', hobby: 'Поэзия, эссе жазу', motto: 'Сөз — ең мықты қару', bio: 'Мектеп әдеби клубына қатысады. Бірнеше өлеңі қабырға газетінде жарияланған.' },
    { name: 'Шамурат Абдумади Әділбайұлы', role: 'Дебат клубының мүшесі', traits: 'Шешен, сенімді, ұйымшыл', hobby: 'Дебат, тарих', motto: 'Дәлелсіз сөз — желге ұшқан сөз', bio: 'Пікірталас турнирінде сынып намысын қорғайды. Сынып жиналысында шешім қабылдауға көмектеседі.' },
    { name: 'Әмин Кәусәр Ерболқызы', role: 'Биолог', traits: 'Мейірімді, мұқият, сабырлы', hobby: 'Биология, алғашқы көмек', motto: 'Білім — ең жақсы дәрі', bio: 'Биологиядан қосымша оқиды. Сыныпта біреу жарақат алса, бірінші болып көмектеседі.' },
    { name: 'Сәрсенбай Талшын Абатқызы', role: 'Эко-жоба жетекшісі', traits: 'Жауапты, табиғатсүйгіш, практик', hobby: 'Өсімдіктер, тазалық акциялары', motto: 'Табиғатқа қамқор бол', bio: 'Мектеп ауласын көгалдандыру жобасын бастаған. Сыныппен бірге ағаш отырғызуға қатысқан.' },
    { name: 'Бүркіталықызы Ақбаян', role: 'Домбырашы', traits: 'Шынайы, ұстамды, ізденімпаз', hobby: 'Домбыра, халық әні', motto: 'Күй — тарихтың үні', bio: 'Домбыра үйірмесінде ойнайды. Халық әндерін жинап, сынып кештерінде орындайды.' },
    { name: 'Оңдасын Сырым Ғалымжанұлы', role: 'Баскетбол капитаны', traits: 'Командашыл, табанды, жауапты', hobby: 'Баскетбол, жүзу', motto: 'Бірге күштіміз', bio: 'Баскетбол командасының капитаны. Жаттығу кестесін құрып, жаңа ойыншыларды үйретеді.' },
    { name: 'Даурен Мансұр Дауренұлы', role: 'Фотограф', traits: 'Байқампаз, шығармашыл, ұқыпты', hobby: 'Фотосурет, бейне монтаж', motto: 'Сәтті сәтті өткізіп алма', bio: 'Сынып іс-шараларын түсіріп, шағын бейнебаян жасайды. Мектеп фотоальбомына суреттер берген.' },
    { name: 'Құлжабай Әділет Қайсарұлы', role: 'Кәсіпкерлік клубы', traits: 'Практик, есепшіл, бастамашыл', hobby: 'Стартап идеялары, экономика', motto: 'Идея — іске асса ғана құнды', bio: 'Мектеп жәрмеңкесінде сыныбының дүкенін басқарған. Экономикаға қызығып, кіші жобалар жасайды.' },
    { name: 'Жарылқасын Көркем Асылбекқызы', role: 'Дизайнер', traits: 'Эстет, ұқыпты, батыл', hobby: 'Сән дизайны, тігу', motto: 'Қарапайымдылық — сұлулық', bio: 'Мектеп театрына костюмдер жасайды. Өз эскиздерінен шағын коллекция жинақтаған.' },
    { name: 'Ақбөбек Нұрасыл Қуанышбекұлы', role: 'Веб-әзірлеуші', traits: 'Логикалық, өз бетімен үйренетін, көмекші', hobby: 'Веб-әзірлеу, жаңа технологиялар', motto: 'Код — заманауи қалам', bio: 'Осы сынып сайтын жасауға қатысқан. Python мен JavaScript үйреніп жүр, қызыққандарына көмектеседі.' },
    { name: 'Жантілеу Назерке Айтқалиқызы', role: 'Волонтер', traits: 'Мейірімді, белсенді, жауапты', hobby: 'Волонтерлік, қайырымдылық', motto: 'Жақсылық көбейсе — әлем жылынады', bio: 'Қарттар үйіне барып, кітап оқып береді. Мектептегі қайырымдылық акцияларын ұйымдастырады.' },
    { name: 'Наурызбай Інжу Анарбекқызы', role: 'Аспаз', traits: 'Жылы, еңбекқор, креативті', hobby: 'Кондитерлік, аспаздық', motto: 'Дәм — көңілдің кілті', bio: 'Мектеп жәрмеңкесінде торттарымен танымал. Аспаздық курсына қатысып, жаңа рецепттер сынап көреді.' },
    { name: 'Утеген Сандуғаш Куватқызы', role: 'Тілші', traits: 'Ашық, еңбекқор, ізденімпаз', hobby: 'Ағылшын тілі, қазақ әдебиеті', motto: 'Тіл — дос табудың кілті', bio: 'Ағылшын тілінен пікірталас клубына қатысады. Қазақ әдебиетінен қосымша оқиды.' },
    { name: 'Джумишан Айзере Бауыржанқызы', role: 'Актриса', traits: 'Артистик, батыл, көңілді', hobby: 'Театр, импровизация', motto: 'Сахна — менің әлемім', bio: 'Мектеп театрының жетекші актрисасы. Кейіпкерге киінуді өзі ойлап табады.' },
    { name: 'Қарасай Аяннұр Жақсыбекқызы', role: 'Медиа-жүргізуші', traits: 'Ізденімпаз, шешен, ұқыпты', hobby: 'Блог, подкаст', motto: 'Жаңалықты бірінші болып айт', bio: 'Мектеп радиосында жаңалықтар жүргізеді. Сынып іс-шараларының хабарландыруын дайындайды.' }
  ];

  var AVATAR_COLORS = [
    ['#6c7cff', '#39e0d0'], ['#ff6b9d', '#f6c667'], ['#39e0d0', '#6c7cff'],
    ['#f6c667', '#ff6b9d'], ['#7d8cff', '#9aa5ff'], ['#2bb3a3', '#6c7cff']
  ];

  /* Шаршы сурет: градиент + силуэт + бас әріптер. */
  function studentAvatar(name, index) {
    var parts = name.split(' ');
    var initials = (parts[0] || '').charAt(0) + (parts[1] || '').charAt(0);
    var pair = AVATAR_COLORS[index % AVATAR_COLORS.length];
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + pair[0] + '"/><stop offset="1" stop-color="' + pair[1] + '"/>' +
      '</linearGradient></defs>' +
      '<rect width="240" height="240" fill="url(#g)"/>' +
      '<circle cx="120" cy="92" r="42" fill="#fff" opacity=".3"/>' +
      '<path d="M38 240c0-45 37-74 82-74s82 29 82 74z" fill="#fff" opacity=".3"/>' +
      '<text x="120" y="222" text-anchor="middle" font-family="Manrope,Arial,sans-serif" font-size="24" font-weight="700" fill="#fff" opacity=".92">' + initials + '</text>' +
      '</svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  /* Кесте мен терезе тек осы JSON-нан алынады; файл жоқ болса ішкі тізім сақтандыру. */
  function loadStudentProfiles(done) {
    if (!window.fetch || window.location.protocol === 'file:') { done(); return; }
    window.fetch('../students.json', { cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error('json'); return res.json(); })
      .then(function (data) {
        if (data && Array.isArray(data.students) && data.students.length) STUDENT_PROFILES = data.students;
        done();
      })
      .catch(done);
  }

  function initStudentProfiles() {
    loadStudentProfiles(setupStudentProfiles);
  }

  function setupStudentProfiles() {
    var table = qs('#studentsTable');
    if (!table) return;
    var rows = Array.prototype.slice.call(qsa('tbody tr', table));
    if (!rows.length || !STUDENT_PROFILES.length) return;

    var box = doc.createElement('div');
    box.className = 'achievement-modal student-modal';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-hidden', 'true');
    box.setAttribute('aria-label', 'Оқушы мінездемесі');
    box.innerHTML =
      '<div class="am-backdrop"></div>' +
      '<div class="am-panel">' +
        '<button class="am-close" type="button" aria-label="Жабу">×</button>' +
        '<div class="sm-head">' +
          '<img class="sm-avatar" alt="">' +
          '<div><span class="am-kicker"></span><h3></h3><p class="am-sub">Ұраны: «<span data-field="motto"></span>»</p></div>' +
        '</div>' +
        '<div class="am-grid">' +
          '<div class="am-item"><span>Рөлі</span><strong data-field="role"></strong></div>' +
          '<div class="am-item"><span>Күшті жақтары</span><strong data-field="traits"></strong></div>' +
          '<div class="am-item"><span>Қызығушылығы</span><strong data-field="hobby"></strong></div>' +
          '<div class="am-item"><span>Сынып</span><strong data-field="class"></strong></div>' +
        '</div>' +
        '<p class="am-text"></p>' +
      '</div>';
    doc.body.appendChild(box);

    var panel = qs('.am-panel', box);
    var closeBtn = qs('.am-close', box);
    var avatar = qs('.sm-avatar', box);
    var kicker = qs('.am-kicker', box);
    var heading = qs('h3', panel);
    var text = qs('.am-text', panel);
    var fields = {};
    each(qsa('[data-field]', panel), function (el) { fields[el.getAttribute('data-field')] = el; });
    var lastFocus = null;
    var byName = {};
    STUDENT_PROFILES.forEach(function (profile) { byName[profile.name] = profile; });
    function fill(profile, index) {
      avatar.src = studentAvatar(profile.name, index);
      avatar.alt = profile.name + ' суреті';
      kicker.textContent = profile.role;
      heading.textContent = profile.name;
      fields.motto.textContent = profile.motto;
      text.textContent = profile.bio;
      fields.role.textContent = profile.role;
      fields.traits.textContent = profile.traits;
      fields.hobby.textContent = profile.hobby;
      fields['class'].textContent = '9Е';
    }

    function open(profile, index) {
      lastFocus = doc.activeElement;
      fill(profile, index);
      box.classList.add('is-open');
      box.setAttribute('aria-hidden', 'false');
      doc.body.classList.add('modal-open');
      if (lenis) lenis.stop();
      window.setTimeout(function () { closeBtn.focus({ preventScroll: true }); }, 80);
    }
    function close() {
      if (!box.classList.contains('is-open')) return;
      box.classList.remove('is-open');
      box.setAttribute('aria-hidden', 'true');
      doc.body.classList.remove('modal-open');
      if (lenis) lenis.start();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    rows.forEach(function (row, index) {
      var nameCell = row.cells[1];
      var roleCell = row.cells[2];
      var name = nameCell.textContent.trim();
      var profile = STUDENT_PROFILES[index] || byName[name];
      if (!profile) return;
      name = profile.name;
      nameCell.textContent = '';
      var wrap = doc.createElement('div');
      wrap.className = 'student-name';
      var img = doc.createElement('img');
      img.className = 'student-avatar';
      img.src = studentAvatar(name, index);
      img.alt = '';
      img.width = 38;
      img.height = 38;
      var label = doc.createElement('span');
      label.textContent = name;
      wrap.appendChild(img);
      wrap.appendChild(label);
      nameCell.appendChild(wrap);
      if (roleCell) roleCell.textContent = profile.role;
      row.classList.add('is-student');
      row.setAttribute('role', 'button');
      row.setAttribute('tabindex', '0');
      row.setAttribute('aria-label', name + ' — мінездемені ашу');
      on(row, 'click', function () { open(profile, index); });
      on(row, 'keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        open(profile, index);
      });
    });

    on(closeBtn, 'click', close);
    on(qs('.am-backdrop', box), 'click', close);
    on(doc, 'keydown', function (event) { if (event.key === 'Escape') close(); });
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
     15. SCHEDULE (деректен қатарлар жасау + мобильді күн + бүгін)
     ============================================================ */
  /* 7 сабақ × 5 күн. Өзгерту үшін осы тізімді ғана редакторлаңыз. */
  var SCHEDULE_DATA = [
    { time: '8:00-8:40',   days: ['Сын сағ', 'Хим',     'ДЖТ',   'Шт',      'Физ'] },
    { time: '8:45-9:25',   days: ['Шт',      'Қаз/т',   'Хим',   'Био',     'Инф'] },
    { time: '9:35-10:15',  days: ['Геог',    'Геог',    'Алг',   'ДШ',      'Қаз/әд'] },
    { time: '10:25-11:05', days: ['Қаз/әд',  'Физ',     'Шт',    'К/еңб',   'От'] },
    { time: '11:15-11:55', days: ['Алг',     'Геом',    'Заң',   'Геом',    'Алг'] },
    { time: '12:00-12:40', days: ['От',      'Био',     'Қаз/әд','Қаз/т',   'Қ/тар'] },
    { time: '12:45-13:25', days: ['ДШ',      'Қ/тар',   'Құқ',   'От',      'ДШ'] }
  ];

  function buildScheduleRows(table) {
    var body = qs('[data-schedule-body]', table);
    if (!body || !SCHEDULE_DATA.length) return;
    /* HTML-дегі жолдар — кэштегі ескі JS үшін сақтандыру.
       Жаңа JS оларды деректен қайта жасайды (дерек өзгерсе, кесте де өзгереді). */
    body.textContent = '';
    SCHEDULE_DATA.forEach(function (lesson, index) {
      var row = doc.createElement('tr');
      var number = doc.createElement('td');
      number.textContent = String(index + 1);
      var time = doc.createElement('td');
      time.className = 'time';
      time.textContent = lesson.time;
      row.appendChild(number);
      row.appendChild(time);
      lesson.days.forEach(function (subject) {
        var cell = doc.createElement('td');
        cell.textContent = subject;
        row.appendChild(cell);
      });
      body.appendChild(row);
    });
  }

  function initSchedule() {
    var table = qs('#scheduleTable');
    var mobile = qs('[data-schedule-mobile]');
    if (!table) return;
    buildScheduleRows(table);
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

  /* ===== ЖАҢА 3D САХНАЛАР — түпнұсқа, Lusion стиліндегі абстрактілі геометрия ===== */
  function mat(THREE, color, emissive, rough) {
    return new THREE.MeshStandardMaterial({
      color: color, metalness: .6, roughness: rough == null ? .22 : rough,
      emissive: emissive || 0x000000, emissiveIntensity: .5
    });
  }
  function wire(THREE, geometry, color, opacity) {
    return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      color: color, wireframe: true, transparent: true,
      opacity: opacity == null ? .2 : opacity
    }));
  }
  function lights(THREE, scene, a, b, c) {
    scene.add(new THREE.AmbientLight(0xffffff, .55));
    var key = new THREE.PointLight(a, 2.5, 28); key.position.set(3, 4, 5); scene.add(key);
    var rim = new THREE.PointLight(b, 2, 26); rim.position.set(-4, -2, 4); scene.add(rim);
    if (c) { var warm = new THREE.PointLight(c, 1.4, 24); warm.position.set(0, 4, -4); scene.add(warm); }
  }

  /* 01 — хром торы мен орбиталары */
  function buildHomeScene(THREE, scene, group, glow) {
    var core = new THREE.Group(); group.add(core);
    var knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.15, .3, 170, 24, 2, 3), mat(THREE, 0x6c7cff, 0x141d5e));
    core.add(knot);
    var shell = wire(THREE, new THREE.IcosahedronGeometry(1.85, 1), 0x39e0d0, .17); core.add(shell);
    var rings = [];
    [2.15, 2.65].forEach(function (r, i) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(r, .014, 6, 140),
        new THREE.MeshBasicMaterial({ color: i ? 0xf6c667 : 0x39e0d0, transparent: true, opacity: .55 }));
      ring.rotation.x = i ? .7 : 1.15; ring.rotation.y = i ? -.5 : .4;
      core.add(ring); rings.push(ring);
    });
    var dots = [];
    for (var i = 0; i < 7; i++) {
      var d = new THREE.Mesh(new THREE.SphereGeometry(.075, 12, 12), mat(THREE, i % 2 ? 0xf6c667 : 0x39e0d0));
      core.add(d); dots.push(d);
    }
    var particles = makeParticles(THREE, 460, 4.7, 0x9aa5ff); group.add(particles);
    addGlow(THREE, group, glow, 0x6c7cff, 6.2, -1.8);
    lights(THREE, scene, 0x8fa2ff, 0x39e0d0, 0xf6c667);
    return { update: function (t, s) {
      core.rotation.y = t * .16 + s.x * .3; core.rotation.x = t * .06 + s.y * .12;
      shell.rotation.y = -t * .12; shell.rotation.z = t * .05;
      rings[0].rotation.z = t * .32; rings[1].rotation.z = -t * .22;
      dots.forEach(function (d, i) {
        var ang = t * .5 + i / 7 * Math.PI * 2;
        d.position.set(Math.cos(ang) * 2.15, Math.sin(ang * 1.4) * .7, Math.sin(ang) * 2.15);
      });
      particles.rotation.y = -t * .05;
    } };
  }

  /* 02 — сұйық ядро мен оны қоршаған сынықтар */
  function buildAboutScene(THREE, scene, group, glow) {
    var core = new THREE.Group(); group.add(core);
    var blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 3), mat(THREE, 0x3d4bdb, 0x121a55, .14));
    core.add(blob);
    var cage = wire(THREE, new THREE.IcosahedronGeometry(1.9, 1), 0x6c7cff, .2); core.add(cage);
    var shards = [];
    for (var i = 0; i < 9; i++) {
      var sh = new THREE.Mesh(new THREE.TetrahedronGeometry(.2 + Math.random() * .22),
        mat(THREE, i % 3 ? 0x6c7cff : 0x39e0d0, 0, .18));
      core.add(sh);
      shards.push({ m: sh, a: Math.random() * 6.28, r: 2.1 + Math.random() * .9, y: (Math.random() - .5) * 1.7 });
    }
    var particles = makeParticles(THREE, 380, 4.5, 0x39e0d0); group.add(particles);
    addGlow(THREE, group, glow, 0x6c7cff, 5.6, -1.7);
    lights(THREE, scene, 0x7b8cff, 0x39e0d0);
    return { update: function (t, s) {
      blob.rotation.y = t * .22; blob.rotation.x = t * .1;
      var pulse = 1 + Math.sin(t * .8) * .035; blob.scale.setScalar(pulse);
      cage.rotation.y = -t * .16; cage.rotation.z = t * .07;
      shards.forEach(function (o, i) {
        var ang = o.a + t * (.25 + i * .012);
        o.m.position.set(Math.cos(ang) * o.r, o.y + Math.sin(t + i) * .12, Math.sin(ang) * o.r);
        o.m.rotation.x = t * .4 + i; o.m.rotation.y = t * .3;
      });
      particles.rotation.y = t * .04;
    } };
  }

  /* 03 — алтын монолит пен оның сақиналары */
  function buildAchievementsScene(THREE, scene, group, glow) {
    var core = new THREE.Group(); group.add(core);
    var mono = new THREE.Mesh(new THREE.BoxGeometry(.95, 2.65, .95), mat(THREE, 0xf6c667, 0x4a3200, .16));
    core.add(mono);
    var halo = new THREE.Mesh(new THREE.TorusGeometry(1.85, .02, 8, 140),
      new THREE.MeshBasicMaterial({ color: 0xf6c667, transparent: true, opacity: .55 }));
    halo.rotation.x = 1.2; core.add(halo);
    var cubes = [];
    for (var i = 0; i < 8; i++) {
      var c = new THREE.Mesh(new THREE.BoxGeometry(.22, .22, .22), mat(THREE, i % 2 ? 0xf6c667 : 0x6c7cff));
      core.add(c); cubes.push({ m: c, i: i });
    }
    group.add(makeParticles(THREE, 340, 4.4, 0xf6c667));
    addGlow(THREE, group, glow, 0xf6c667, 5.4, -1.5);
    lights(THREE, scene, 0xffd27a, 0x6c7cff, 0xf6c667);
    return { update: function (t, s) {
      mono.rotation.y = t * .3 + s.x * .2; mono.rotation.z = Math.sin(t * .4) * .05;
      halo.rotation.z = -t * .4; halo.rotation.x = 1.2 + Math.sin(t * .3) * .12;
      cubes.forEach(function (o) {
        var ang = t * .45 + o.i / 8 * Math.PI * 2;
        o.m.position.set(Math.cos(ang) * 2.3, Math.sin(ang * 2) * .8, Math.sin(ang) * 2.3);
        o.m.rotation.set(t * .5 + o.i, t * .4, 0);
      });
    } };
  }

  /* 04 — хроно сақиналары мен белгілері */
  function buildScheduleScene(THREE, scene, group, glow) {
    var core = new THREE.Group(); group.add(core);
    var rings = [];
    [1.1, 1.55, 2.0, 2.45].forEach(function (r, i) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(r, .018 + i * .004, 8, 150),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0x39e0d0 : 0x6c7cff, transparent: true, opacity: .62 }));
      ring.rotation.x = .35 + i * .16; ring.rotation.y = .2 + i * .1;
      core.add(ring); rings.push(ring);
    });
    var ticks = [];
    for (var i = 0; i < 24; i++) {
      var tick = new THREE.Mesh(new THREE.BoxGeometry(.035, i % 6 ? .14 : .28, .035),
        mat(THREE, i % 6 ? 0x6c7cff : 0xf6c667));
      core.add(tick); ticks.push(tick);
    }
    var particles = makeParticles(THREE, 300, 4.3, 0x6c7cff); group.add(particles);
    addGlow(THREE, group, glow, 0x39e0d0, 5.5, -1.8);
    lights(THREE, scene, 0x6c7cff, 0x39e0d0);
    return { update: function (t, s) {
      rings.forEach(function (r, i) { r.rotation.z = t * (i % 2 ? -.24 : .18) * (1 + i * .2); });
      ticks.forEach(function (tick, i) {
        var ang = i / 24 * Math.PI * 2 - t * .08;
        tick.position.set(Math.cos(ang) * 2.72, 0, Math.sin(ang) * 2.72);
        tick.rotation.y = -ang;
      });
      core.rotation.y = s.x * .18; particles.rotation.y = -t * .04;
    } };
  }

  /* 05 — оқушылар: 23 түйіннен тұратын тор */
  function buildStudentsScene(THREE, scene, group, glow) {
    var core = new THREE.Group(); group.add(core);
    var nodes = [], pos = [];
    for (var i = 0; i < 23; i++) {
      var y = 1 - (i / 24) * 2;
      var r = Math.sqrt(Math.max(0, 1 - y * y));
      var th = i * Math.PI * (3 - Math.sqrt(5));
      var p = new THREE.Vector3(Math.cos(th) * r * 2, y * 2, Math.sin(th) * r * 2);
      pos.push(p);
      var node = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 12),
        mat(THREE, i % 5 === 0 ? 0xf6c667 : i % 3 === 0 ? 0x39e0d0 : 0x6c7cff));
      node.position.copy(p); core.add(node); nodes.push(node);
    }
    var links = [];
    for (var a = 0; a < pos.length; a++) {
      for (var b2 = a + 1; b2 < pos.length; b2++) {
        if (pos[a].distanceTo(pos[b2]) < 1.25) { links.push(pos[a], pos[b2]); }
      }
    }
    var lineGeo = new THREE.BufferGeometry().setFromPoints(links);
    core.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({
      color: 0x6c7cff, transparent: true, opacity: .55
    })));
    group.add(makeParticles(THREE, 300, 4.4, 0x9aa5ff));
    addGlow(THREE, group, glow, 0x6c7cff, 5.6, -1.7);
    lights(THREE, scene, 0x8fa2ff, 0x39e0d0);
    return { update: function (t, s) {
      core.rotation.y = t * .12 + s.x * .22; core.rotation.x = s.y * .1;
      nodes.forEach(function (n, i) { n.scale.setScalar(1 + Math.sin(t * 1.6 + i * .5) * .22); });
    } };
  }

  /* 06 — жаңалықтар: толқынды нүктелер өрісі */
  function buildNewsScene(THREE, scene, group, glow) {
    var cols = 22, rows = 14, count = cols * rows;
    var positions = new Float32Array(count * 3);
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var idx = (r * cols + c) * 3;
        positions[idx] = (c - cols / 2) * .21;
        positions[idx + 1] = 0;
        positions[idx + 2] = (r - rows / 2) * .21;
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    var field = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0x39e0d0, size: .055, transparent: true, opacity: .85,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    field.rotation.x = -.35; group.add(field);
    var bars = [];
    for (var i = 0; i < 6; i++) {
      var bar = new THREE.Mesh(new THREE.BoxGeometry(.06, .8 + Math.random() * .8, .06),
        mat(THREE, i % 2 ? 0x6c7cff : 0xf6c667));
      bar.position.set((i - 2.5) * .55, 0, -.9); group.add(bar); bars.push(bar);
    }
    addGlow(THREE, group, glow, 0x39e0d0, 5.6, -1.9);
    lights(THREE, scene, 0x6c7cff, 0x39e0d0);
    return { update: function (t, s) {
      var arr = geo.attributes.position.array;
      for (var i = 0; i < count; i++) {
        var x = arr[i * 3], z = arr[i * 3 + 2];
        arr[i * 3 + 1] = Math.sin(x * 1.3 + t * 1.1) * Math.cos(z * 1.1 - t * .7) * .42;
      }
      geo.attributes.position.needsUpdate = true;
      field.rotation.y = t * .08 + s.x * .1;
      bars.forEach(function (bar, i) { bar.scale.y = .7 + Math.abs(Math.sin(t * 1.4 + i * .6)) * .7; });
    } };
  }

  /* 07 — галерея: қалқымалы етікші рамкалар */
  function buildGalleryScene(THREE, scene, group, glow) {
    var frames = [];
    for (var i = 0; i < 7; i++) {
      var frame = new THREE.Group();
      var border = wire(THREE, new THREE.BoxGeometry(1.25, .85, .05), i % 2 ? 0x6c7cff : 0x39e0d0, .7);
      frame.add(border);
      var plate = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .75),
        new THREE.MeshBasicMaterial({ color: i % 3 ? 0x6c7cff : 0xf6c667, transparent: true, opacity: .16, side: THREE.DoubleSide }));
      plate.position.z = -.02; frame.add(plate);
      frame.position.set((i % 3 - 1) * 1.35, (Math.floor(i / 3) - 1) * 1.15, (i % 2) * .5 - .25);
      frame.rotation.z = (i - 3) * .05;
      group.add(frame);
      frames.push({ m: frame, y: frame.position.y, a: i * .9 });
    }
    var particles = makeParticles(THREE, 320, 4.5, 0x9aa5ff); group.add(particles);
    addGlow(THREE, group, glow, 0x6c7cff, 5.8, -1.8);
    lights(THREE, scene, 0x8fa2ff, 0x39e0d0, 0xf6c667);
    return { update: function (t, s) {
      frames.forEach(function (o, i) {
        o.m.position.y = o.y + Math.sin(t * .7 + o.a) * .16;
        o.m.rotation.y = Math.sin(t * .35 + i) * .38 + s.x * .1;
        o.m.rotation.x = Math.cos(t * .3 + i) * .12;
      });
      particles.rotation.y = -t * .04;
    } };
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
    initAchievementModal();
    initLightbox();
    initStudentSearch();
    initStudentProfiles();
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
