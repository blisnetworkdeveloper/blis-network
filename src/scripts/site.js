import './reveal.js';

const toggle = document.querySelector('#nav-toggle');
const menu = document.querySelector('#mobile-menu');
const disclosure = document.querySelector('#mobile-navigation');
const navigation = document.querySelector('#main-nav');

function closeMenu(restoreFocus = false) {
  if (!toggle || !disclosure) return;
  disclosure.open = false;
  document.body.style.overflow = '';
  if (restoreFocus) toggle.focus();
}

disclosure?.addEventListener('toggle', () => {
  document.body.style.overflow = disclosure.open ? 'hidden' : '';
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && disclosure?.open) closeMenu(true);
  if (event.key === 'Tab' && disclosure?.open) {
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
menu?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
window.addEventListener('resize', () => { if (window.innerWidth > 1024) closeMenu(); }, { passive: true });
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