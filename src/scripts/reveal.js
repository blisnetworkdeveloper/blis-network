import { animate, inView } from 'motion';
import { animate as animateElement } from 'motion/mini';

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const activeAnimations = new Set();
const activeReveals = new WeakMap();
const revealedTargets = new WeakSet();
const countedTargets = new WeakSet();
const pendingTargets = new Set();
const counters = [...document.querySelectorAll('.stats-bar .stat-num[data-count]')];
const easing = [0.16, 1, 0.3, 1];
let stopReveals;
let stopCounters;
let pageRevealed = false;

function track(animation, onComplete) {
  activeAnimations.add(animation);
  animation.then(() => {
    activeAnimations.delete(animation);
    onComplete?.();
  });
}

function reveal(element, { delay = 0, distance = 24, duration = 0.8 } = {}) {
  const originalOpacity = element.style.opacity;
  const originalTransform = element.style.transform;
  const animation = animateElement(element, {
    opacity: [0.25, 1],
    transform: [`translate3d(0, ${distance}px, 0)`, 'translate3d(0, 0, 0)'],
  }, { duration, delay, ease: easing });
  activeReveals.set(element, animation);
  track(animation, () => {
    activeReveals.delete(element);
    element.classList.remove('motion-pending');
    pendingTargets.delete(element);
    element.style.opacity = originalOpacity;
    element.style.transform = originalTransform;
  });
}

function showCounter(counter, value) {
  const visual = counter.querySelector('[aria-hidden="true"]');
  if (visual) visual.textContent = `${Math.round(value)}${counter.dataset.suffix || ''}`;
}

function showFinalCounters() {
  counters.forEach(counter => showCounter(counter, Number(counter.dataset.count)));
}

function startReveals() {
  if (motionPreference.matches || typeof Element.prototype.animate !== 'function') return;

  const heading = document.querySelector('#main-content h1');
  if (!pageRevealed) {
    if (heading) reveal(heading, { distance: 18, duration: 0.85 });
    const heroCopy = document.querySelector('.hero-sub, .page-header p, .blog-article-hero p, .consult-hero > .container > p');
    if (heroCopy) reveal(heroCopy, { delay: 0.08, distance: 14, duration: 0.8 });
    const heroActions = document.querySelector('.hero-actions');
    if (heroActions) reveal(heroActions, { delay: 0.14, distance: 12, duration: 0.75 });
    const heroVisual = document.querySelector('.hero-photo-frame');
    if (heroVisual) reveal(heroVisual, { delay: 0.12, distance: 20, duration: 0.95 });
    pageRevealed = true;
  }

  if (typeof window.IntersectionObserver !== 'function') return;
  stopReveals?.();
  stopCounters?.();

  const targets = [...document.querySelectorAll(
    '#main-content .fade-up, #main-content .fade-left, #main-content .fade-right, ' +
    '#main-content .fade-in, #main-content .scale-in, #main-content .stagger-children > *',
  )].filter(target => target !== heading && !target.closest('.hero, .page-header, .blog-article-hero, .consult-hero') && !revealedTargets.has(target));

  const offscreenTargets = targets.filter(target => target.getBoundingClientRect().top >= window.innerHeight);
  offscreenTargets.forEach(target => {
    target.classList.add('motion-pending');
    pendingTargets.add(target);
  });
  if (offscreenTargets.length) {
    stopReveals = inView(offscreenTargets, target => {
      if (revealedTargets.has(target)) return;
      revealedTargets.add(target);
      const siblings = target.parentElement?.classList.contains('stagger-children') ? [...target.parentElement.children] : [];
      const delay = siblings.length ? Math.min(siblings.indexOf(target) % 4 * 0.06, 0.18) : 0;
      reveal(target, { delay });
    }, { margin: '0px 0px -8% 0px' });
  }

  const pendingCounters = counters.filter(counter => !countedTargets.has(counter));
  pendingCounters.forEach(counter => showCounter(counter, 0));
  if (pendingCounters.length) {
    stopCounters = inView(pendingCounters, counter => {
      countedTargets.add(counter);
      const target = Number(counter.dataset.count);
      const animation = animate(0, target, {
        duration: 1.5,
        ease: 'easeOut',
        onUpdate: value => showCounter(counter, value),
      });
      track(animation, () => showCounter(counter, target));
    }, { amount: 0.4 });
  }
}

document.addEventListener('focusin', event => {
  const target = event.target.closest('.motion-pending');
  if (!target) return;
  revealedTargets.add(target);
  activeReveals.get(target)?.complete();
  target.classList.remove('motion-pending');
  pendingTargets.delete(target);
});

motionPreference.addEventListener('change', event => {
  if (event.matches) {
    stopReveals?.();
    stopCounters?.();
    activeAnimations.forEach(animation => animation.complete());
    activeAnimations.clear();
    pendingTargets.forEach(target => target.classList.remove('motion-pending'));
    pendingTargets.clear();
    showFinalCounters();
  } else {
    startReveals();
  }
});

startReveals();