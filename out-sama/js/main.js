/* مركز سما لتنجيد السيارات — small enhancements, no dependencies. */
(function () {
  'use strict';

  /* ---------- Footer year ---------- */
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Before / after slider ---------- */
  var ba = document.querySelector('[data-ba]');
  if (ba) initSlider(ba);

  function initSlider(root) {
    var handle = root.querySelector('.ba__handle');
    var pos = 50;          // % of the frame (from the left) showing "before"
    var pending = null;
    var dragging = false;

    function render() {          // visual update, at most once per frame
      pending = null;
      root.style.setProperty('--pos', pos + '%');
    }
    function set(v) {
      pos = Math.max(0, Math.min(100, v));
      var p = Math.round(pos);     // screen readers get the new value right away
      if (handle.getAttribute('aria-valuenow') !== String(p)) {
        handle.setAttribute('aria-valuenow', String(p));
        handle.setAttribute('aria-valuetext', 'قبل ' + p + '٪، بعد ' + (100 - p) + '٪');
      }
      if (pending === null) pending = requestAnimationFrame(render);
    }
    function fromPointer(e) {
      var r = root.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    }

    root.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true;
      root.classList.add('is-dragging');
      try { root.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
      fromPointer(e);
    });
    root.addEventListener('pointermove', function (e) {
      if (dragging) fromPointer(e);
    });
    function stop() {
      dragging = false;
      root.classList.remove('is-dragging');
    }
    root.addEventListener('pointerup', stop);
    root.addEventListener('pointercancel', stop);   // e.g. the phone decided it's a vertical scroll
    root.addEventListener('lostpointercapture', stop);

    handle.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 5;
      var next = null;
      switch (e.key) {
        case 'ArrowLeft': case 'ArrowDown': next = pos - step; break;
        case 'ArrowRight': case 'ArrowUp': next = pos + step; break;
        case 'PageDown': next = pos - 20; break;
        case 'PageUp': next = pos + 20; break;
        case 'Home': next = 0; break;
        case 'End': next = 100; break;
      }
      if (next !== null) {
        e.preventDefault();
        set(next);
      }
    });
  }

  /* ---------- Gallery lightbox ---------- */
  var dialog = document.querySelector('[data-lightbox]');
  var shots = Array.prototype.slice.call(document.querySelectorAll('[data-gallery] .shot'));
  if (dialog && shots.length && typeof dialog.showModal === 'function') initLightbox();

  function initLightbox() {
    var img = dialog.querySelector('[data-lb-img]');
    var source = dialog.querySelector('[data-lb-source]');
    var cap = dialog.querySelector('[data-lb-cap]');
    var stage = dialog.querySelector('[data-lb-stage]');
    var index = 0;
    var opener = null;

    var items = shots.map(function (btn) {
      var thumb = btn.querySelector('img');
      var caption = btn.parentNode.querySelector('.shot__cap');
      return {
        base: btn.getAttribute('data-full'),
        w: btn.getAttribute('data-w'),
        h: btn.getAttribute('data-h'),
        alt: thumb ? thumb.alt : '',
        cap: caption ? caption.textContent : ''
      };
    });

    function show(i) {
      index = (i + items.length) % items.length;
      var it = items[index];
      source.srcset = it.base + '.webp';
      img.src = it.base + '.jpg';
      img.width = it.w;
      img.height = it.h;
      img.alt = it.alt;
      cap.textContent = it.cap + '  (' + (index + 1) + ' من ' + items.length + ')';
      img.classList.remove('is-in');
      void img.offsetWidth;          // restart the small fade
      img.classList.add('is-in');
    }

    shots.forEach(function (btn, i) {
      btn.addEventListener('click', function () {
        opener = btn;
        show(i);
        dialog.showModal();
      });
    });

    dialog.querySelector('[data-lb-close]').addEventListener('click', function () { dialog.close(); });
    dialog.querySelector('[data-lb-next]').addEventListener('click', function () { show(index + 1); });
    dialog.querySelector('[data-lb-prev]').addEventListener('click', function () { show(index - 1); });

    dialog.addEventListener('close', function () {
      if (opener) opener.focus();
    });

    // click on the dark area (not the photo or a button) closes
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog || e.target === stage) dialog.close();
    });

    // RTL: the next photo sits to the left
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(index + 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(index - 1); }
    });

    // swipe on phones: finger to the right = next (RTL), to the left = previous
    var startX = null, startY = 0;
    stage.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') return;
      startX = e.clientX; startY = e.clientY;
    });
    stage.addEventListener('pointerup', function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      startX = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) show(index + (dx > 0 ? 1 : -1));
    });
    stage.addEventListener('pointercancel', function () { startX = null; });
  }
})();
