import './reveal.js';

const toggle = document.querySelector('#nav-toggle');
const menu = document.querySelector('#mobile-menu');
const disclosure = document.querySelector('#mobile-navigation');
const navigation = document.querySelector('#main-nav');
const menuMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let menuAnimation;
let menuOpen = Boolean(disclosure?.open);

function setMenuOpen(open, { restoreFocus = false, immediate = false, startTransform } = {}) {
  if (!toggle || !menu || !disclosure) return;
  const currentTransform = startTransform || (menuAnimation ? getComputedStyle(menu).transform : null);
  menuAnimation?.cancel();
  menuAnimation = undefined;
  menuOpen = open;
  toggle.setAttribute('aria-expanded', String(open));

  if (open) {
    delete disclosure.dataset.closing;
    disclosure.open = true;
    menu.inert = false;
    document.body.style.overflow = 'hidden';
  } else {
    disclosure.dataset.closing = '';
    menu.inert = true;
    if (restoreFocus) toggle.focus();
  }

  const finish = () => {
    if (!open) {
      disclosure.open = false;
      delete disclosure.dataset.closing;
      menu.inert = false;
      document.body.style.overflow = '';
    }
    menuAnimation?.cancel();
    menuAnimation = undefined;
  };

  if (immediate || menuMotion.matches || typeof menu.animate !== 'function') {
    finish();
    return;
  }

  menuAnimation = menu.animate([
    { transform: currentTransform || (open ? 'translateX(100%)' : 'translateX(0)') },
    { transform: open ? 'translateX(0)' : 'translateX(100%)' },
  ], {
    duration: open ? 420 : 280,
    easing: open ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'cubic-bezier(0.4, 0, 1, 1)',
    fill: 'both',
  });
  menuAnimation.onfinish = finish;
}

if (toggle && menu && disclosure && typeof menu.animate === 'function') {
  const fallbackAnimation = menu.getAnimations().find(animation => animation.animationName === 'mobile-menu-enter');
  const fallbackTransform = fallbackAnimation ? getComputedStyle(menu).transform : null;
  disclosure.dataset.motionControlled = '';
  toggle.setAttribute('aria-expanded', String(menuOpen));
  if (menuOpen) {
    document.body.style.overflow = 'hidden';
    if (fallbackTransform) setMenuOpen(true, { startTransform: fallbackTransform });
  }
  toggle.addEventListener('click', event => {
    event.preventDefault();
    setMenuOpen(!menuOpen);
  });
}
disclosure?.addEventListener('toggle', () => {
  if (!('motionControlled' in disclosure.dataset)) menuOpen = disclosure.open;
  document.body.style.overflow = disclosure.open ? 'hidden' : '';
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuOpen) setMenuOpen(false, { restoreFocus: true });
  if (event.key === 'Tab' && menuOpen) {
    const links = [...menu.querySelectorAll('a')];
    if (event.shiftKey && document.activeElement === toggle) {
      event.preventDefault();
      links.at(-1)?.focus();
    } else if (!event.shiftKey && document.activeElement === links.at(-1)) {
      event.preventDefault();
      toggle.focus();
    }
  }
});
menu?.addEventListener('click', event => { if (event.target.closest('a')) setMenuOpen(false, { immediate: true }); });
window.addEventListener('resize', () => { if (window.innerWidth > 1024 && disclosure?.open) setMenuOpen(false, { immediate: true }); }, { passive: true });
menuMotion.addEventListener('change', event => {
  if (event.matches && menuAnimation) setMenuOpen(menuOpen, { immediate: true });
});
window.addEventListener('scroll', () => navigation?.classList.toggle('scrolled', window.scrollY > 50), { passive: true });

document.querySelectorAll('form[data-type="contact"], form[data-type="consult"]').forEach(form => {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const message = form.dataset.type === 'contact'
      ? `Hello BLIS Network,\n\nI would like to make an inquiry.\nName: ${data.get('name')}\nEmail: ${data.get('email')}\nPrimary Growth Need: ${data.get('subject')}\n\nProject Requirements:\n${data.get('message')}`
      : `Hello Newton King,\n\nI would like to inquire about a strategy consultation.\nName: ${data.get('fullName')}\nCompany: ${data.get('company')}\nEmail: ${data.get('email')}\nPhone / WhatsApp: ${data.get('phone')}\nMonthly Revenue Range: ${data.get('revenue')}\n\nChallenge:\n${data.get('challenge')}`;
    window.open(`https://wa.me/2348054666622?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  });
});

const track = document.querySelector('.testi-track');
const controls = document.querySelector('.testi-controls');
if (track && controls) {
  const slides = [...track.querySelectorAll('.testi-slide')];
  controls.replaceChildren(...slides.map((slide, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'testi-dot';
    button.setAttribute('aria-label', `Show testimonial ${index + 1}`);
    button.addEventListener('click', () => showSlide(index));
    return button;
  }));
  function showSlide(index) {
    track.style.transform = `translateX(-${index * 100}%)`;
    [...controls.children].forEach((button, buttonIndex) => {
      button.classList.toggle('active', index === buttonIndex);
      button.setAttribute('aria-pressed', String(index === buttonIndex));
    });
    slides.forEach((slide, slideIndex) => { slide.inert = index !== slideIndex; });
  }
  showSlide(0);
}