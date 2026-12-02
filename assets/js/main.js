/* DSM (Pacific) Pty Limited - site scripts: mobile menu, smooth scroll, enquiry form, legal dialogs */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  /* ---------- Footer year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Mobile menu ---------- */
  var toggle = document.getElementById('menu-toggle');
  var menu = document.getElementById('mobile-menu');

  function setMenu(open) {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    var iconOpen = toggle.querySelector('[data-icon="open"]');
    var iconClose = toggle.querySelector('[data-icon="close"]');
    if (iconOpen) iconOpen.classList.toggle('hidden', open);
    if (iconClose) iconClose.classList.toggle('hidden', !open);
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 768) setMenu(false);
    });
  }

  /* ---------- Smooth scroll for in-page links ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var hash = link.getAttribute('href');
      if (!hash || hash.length < 2) return;
      var target = document.getElementById(hash.slice(1));
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      if (window.history && window.history.pushState) window.history.pushState(null, '', hash);
    });
  });

  /* ---------- Legal dialogs (Privacy, Terms) ---------- */
  var lastTrigger = null;

  document.querySelectorAll('[data-dialog-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var dialog = document.getElementById(btn.getAttribute('data-dialog-open'));
      if (!dialog) return;
      lastTrigger = btn;
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      var body = dialog.querySelector('.legal-body');
      if (body) body.scrollTop = 0;
    });
  });

  document.querySelectorAll('dialog').forEach(function (dialog) {
    function close() {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
    dialog.querySelectorAll('[data-dialog-close]').forEach(function (btn) {
      btn.addEventListener('click', close);
    });
    // Click on the backdrop (outside the content box) closes the dialog
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) close();
    });
    // Fallback Esc handling for browsers without native <dialog>
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && typeof dialog.showModal !== 'function') close();
    });
    dialog.addEventListener('close', function () {
      if (lastTrigger) lastTrigger.focus();
    });
  });

  /* ---------- Enquiry form (opens the visitor's email app) ---------- */
  var form = document.getElementById('enquiry-form');
  if (!form) return;

  var statusEl = document.getElementById('form-status');
  var offices = {
    sydney: { label: 'Sydney', email: 'sydney@dsmpacific.com' },
    melbourne: { label: 'Melbourne', email: 'melbourne@dsmpacific.com' }
  };
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var phonePattern = /^[+()\d\s.-]{6,20}$/;

  var fields = {
    name: form.querySelector('#f-name'),
    business: form.querySelector('#f-business'),
    email: form.querySelector('#f-email'),
    phone: form.querySelector('#f-phone'),
    office: form.querySelector('#f-office'),
    topic: form.querySelector('#f-topic'),
    message: form.querySelector('#f-message')
  };

  function check(key) {
    var el = fields[key];
    var value = (el.value || '').trim();
    switch (key) {
      case 'name':
        return value ? '' : 'Please enter your name.';
      case 'business':
        return value ? '' : 'Please enter your business name.';
      case 'email':
        if (!value) return 'Please enter your email address.';
        return emailPattern.test(value) ? '' : 'Please enter a valid email address, for example name@yourbusiness.com.au.';
      case 'phone':
        if (!value) return '';
        return phonePattern.test(value) ? '' : 'Please enter a valid phone number, or leave this field empty.';
      case 'office':
        return offices[value] ? '' : 'Please choose an office.';
      case 'topic':
        return value ? '' : 'Please choose what your enquiry is about.';
      case 'message':
        if (!value) return 'Please enter a message.';
        return value.length >= 10 ? '' : 'Please add a little more detail (at least 10 characters).';
      default:
        return '';
    }
  }

  function showError(key, message) {
    var el = fields[key];
    var err = document.getElementById(el.id + '-error');
    el.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (err) {
      err.textContent = message;
      err.hidden = !message;
    }
  }

  function setStatus(type, text) {
    if (!statusEl) return;
    statusEl.className = 'mt-5 text-sm ' + (type === 'ok' ? 'form-status-ok' : type === 'error' ? 'form-status-error' : '');
    statusEl.textContent = text;
  }

  Object.keys(fields).forEach(function (key) {
    var el = fields[key];
    if (!el) return;
    el.addEventListener('blur', function () {
      if (el.dataset.touched || el.value) {
        el.dataset.touched = '1';
        showError(key, check(key));
      }
    });
    el.addEventListener('input', function () {
      if (el.getAttribute('aria-invalid') === 'true') showError(key, check(key));
    });
    el.addEventListener('change', function () {
      if (el.getAttribute('aria-invalid') === 'true') showError(key, check(key));
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var firstInvalid = null;
    Object.keys(fields).forEach(function (key) {
      var message = check(key);
      showError(key, message);
      if (message && !firstInvalid) firstInvalid = fields[key];
    });

    if (firstInvalid) {
      setStatus('error', 'Please correct the highlighted fields and try again.');
      firstInvalid.focus();
      return;
    }

    var office = offices[fields.office.value];
    var v = function (key) { return fields[key].value.trim(); };

    var subject = 'Trade enquiry: ' + v('topic') + ' (' + v('business') + ')';
    var lines = [
      'Hello ' + office.label + ' office,',
      '',
      v('message'),
      '',
      '---',
      'Name: ' + v('name'),
      'Business: ' + v('business'),
      'Email: ' + v('email')
    ];
    if (v('phone')) lines.push('Phone: ' + v('phone'));
    lines.push('Enquiry about: ' + v('topic'));
    lines.push('Office: ' + office.label);

    var href = 'mailto:' + office.email +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(lines.join('\r\n'));

    window.location.href = href;

    setStatus('ok', 'Your email app has opened with your message. Press send to reach us. If no email app opened, please email ' +
      office.email + ' directly or call the ' + office.label + ' office.');
  });
})();
