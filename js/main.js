(() => {
  'use strict';
  const doc = document.documentElement;
  doc.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* Header state + back-to-top + parallax */
  const header = $('.site-header');
  const toTop = $('.back-to-top');
  const layers = $$('.hero-art .layer');
  const hero = $('.hero');
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 40);
    toTop.classList.toggle('is-visible', y > 900);
    if (!reduceMotion && hero && y < hero.offsetHeight) {
      layers.forEach(l => { l.style.transform = `translateY(${y * parseFloat(l.dataset.depth || 0)}px)`; });
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

  /* Mobile navigation */
  const toggle = $('.nav-toggle');
  const nav = $('#main-nav');
  const setNav = open => {
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('click', e => {
    if (document.body.classList.contains('nav-open') && !e.target.closest('.site-header')) setNav(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });

  /* Active nav link */
  const navLinks = $$('.main-nav a[href^="#"]:not(.btn)');
  const sections = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => spy.observe(s));
  }

  /* Reveal on scroll (staggered within groups) */
  const reveals = $$('.reveal');
  reveals.forEach(el => {
    const sibs = Array.from(el.parentElement.children).filter(c => c.classList.contains('reveal'));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', `${Math.min(i, 8) * 0.07}s`);
  });
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); obs.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-in'));
  }

  /* Animated counters */
  const counters = $$('[data-count]');
  const runCounter = el => {
    const target = +el.dataset.count;
    if (reduceMotion) { el.textContent = target; return; }
    const dur = 1600, start = performance.now();
    const step = now => {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    const co = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => { if (en.isIntersecting) { runCounter(en.target); obs.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach(c => co.observe(c));
  } else counters.forEach(c => (c.textContent = c.dataset.count));

  /* Programme filters */
  const filters = $$('.filter');
  const cards = $$('.prog-card');
  filters.forEach(btn => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    filters.forEach(b => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    cards.forEach(card => {
      const show = f === 'all' || card.dataset.cat === f;
      card.classList.toggle('is-hidden', !show);
      if (show) {
        card.classList.add('is-in');
        if (card.animate && !reduceMotion) {
          card.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.7,.2,1)' });
        }
      }
    });
  }));

  /* Programme dialog */
  const dlg = $('#prog-dialog');
  const interestSelect = $('#interest');
  let lastProgramme = '';
  const openProgramme = card => {
    dlg.style.setProperty('--accent', card.style.getPropertyValue('--accent'));
    $('.dlg-icon use', dlg).setAttribute('href', $('.prog-icon use', card).getAttribute('href'));
    $('.dlg-num', dlg).textContent = 'Programme ' + $('.prog-num', card).textContent;
    const title = $('h3', card).textContent;
    $('#dlg-title').textContent = title;
    $('.dlg-summary', dlg).textContent = $('p', card).textContent;
    $('.dlg-list', dlg).innerHTML = $('.prog-list', card).innerHTML;
    lastProgramme = title;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  };
  cards.forEach(card => $('.prog-more', card).addEventListener('click', () => openProgramme(card)));
  const closeDlg = () => (dlg.close ? dlg.close() : dlg.removeAttribute('open'));
  $('.dlg-close', dlg).addEventListener('click', closeDlg);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });
  $('.dlg-cta', dlg).addEventListener('click', () => {
    closeDlg();
    interestSelect.value = 'Programme enquiry';
    const msg = $('#contact-form textarea');
    if (!msg.value) msg.value = `I'd like to learn more about partnering on FCAN's "${lastProgramme}" programme.`;
  });

  /* "Get involved" links preselect interest */
  $$('[data-interest]').forEach(a => a.addEventListener('click', () => { interestSelect.value = a.dataset.interest; }));

  /* Objectives show more */
  const objList = $('#obj-list');
  const objToggle = $('#obj-toggle');
  objList.classList.add('is-collapsed');
  objToggle.addEventListener('click', () => {
    const collapsed = objList.classList.toggle('is-collapsed');
    objToggle.textContent = collapsed ? 'Show all 17 objectives' : 'Show fewer';
    objToggle.setAttribute('aria-expanded', String(!collapsed));
    if (collapsed) objList.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });

  /* Contact form -> mailto */
  const form = $('#contact-form');
  const errBox = $('.form-error', form);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = (fd.get('name') || '').trim();
    const email = (fd.get('email') || '').trim();
    const message = (fd.get('message') || '').trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    form.elements.name.classList.toggle('is-invalid', !name);
    form.elements.email.classList.toggle('is-invalid', !emailOk);
    form.elements.message.classList.toggle('is-invalid', !message);
    if (!name || !emailOk || !message) { errBox.hidden = false; return; }
    errBox.hidden = true;
    const org = (fd.get('org') || '').trim();
    const interest = fd.get('interest');
    const subject = `${interest} enquiry from ${name}${org ? ' (' + org + ')' : ''}`;
    const body = `${message}\n\n---\nName: ${name}\nEmail: ${email}${org ? '\nOrganization: ' + org : ''}\nInterest: ${interest}`;
    window.location.href = `mailto:communityfrontline8@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  /* Footer year */
  const yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();
})();
