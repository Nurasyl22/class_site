// Карточкаларды тінтуірге қарай 3D-көлбеуту (tilt) әсері.
// Ұялы құрылғыларда және prefers-reduced-motion қосулы болғанда өшіріледі.
(function () {
  'use strict';

  if (!window.matchMedia) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover)').matches) return;

  var items = document.querySelectorAll('.card, .hero-card, .person, .news-item, .photo');

  Array.prototype.forEach.call(items, function (el) {
    el.addEventListener('mousemove', function (event) {
      var rect = el.getBoundingClientRect();
      var x = (event.clientX - rect.left) / rect.width - 0.5;
      var y = (event.clientY - rect.top) / rect.height - 0.5;
      el.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
    });

    el.addEventListener('mouseleave', function () {
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--rx', '0deg');
    });
  });
})();
