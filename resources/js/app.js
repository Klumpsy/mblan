import './bootstrap';
import { initEmbers } from './forge/embers';
import { imageUpload } from './image-upload';
import { timelineChase } from './timeline-chase';
import { timelineLightbox } from './timeline-lightbox';
import spaceClassic from './space-classic';
import barnGame from './maze/barn-game';
import { editionCountdown } from './edition-countdown';
import { initSpaceStars, initParallax } from './space-stars';
import { knockoutImage } from './logo-knockout';
import { pet } from './bark';

document.addEventListener('click', (e) => {
    const arti = e.target.closest('[data-arti]');
    if (arti) pet(arti);
});

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A single shared IntersectionObserver drives every scroll reveal on the page,
 * instead of one observer per element.
 */
const revealObserver = prefersReducedMotion
    ? null
    : new IntersectionObserver(
          (entries) => {
              for (const entry of entries) {
                  if (entry.isIntersecting) {
                      const delay = entry.target.dataset.revealDelay || 0;
                      entry.target.style.transitionDelay = `${delay}ms`;
                      entry.target.classList.add('is-visible');
                      revealObserver.unobserve(entry.target);
                  }
              }
          },
          { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
      );

/**
 * Register Alpine directives once Alpine (bundled by Livewire) boots.
 */
document.addEventListener('alpine:init', () => {
    const Alpine = window.Alpine;

    // imageUpload: convert (HEIC->JPEG) and downscale a chosen photo in the
    // browser, then hand it to Livewire. Shared by the profile photo field and
    // the photo timeline. See resources/js/image-upload.js.
    Alpine.data('imageUpload', imageUpload);

    // timelineChase: farmer + Arti run along the timeline rail on scroll; dots
    // pulse as Arti passes. See resources/js/timeline-chase.js.
    Alpine.data('timelineChase', timelineChase);

    // timelineLightbox: click a post to view the big image with title/text and
    // left/right (or swipe) navigation. See resources/js/timeline-lightbox.js.
    Alpine.data('timelineLightbox', timelineLightbox);

    // x-reveal: fade/slide a section in when it scrolls into view.
    // Optional modifier for stagger delay: x-reveal.150
    Alpine.directive('reveal', (el, { modifiers }) => {
        el.classList.add('reveal');
        if (!revealObserver) {
            el.classList.add('is-visible');
            return;
        }
        if (modifiers[0]) {
            el.dataset.revealDelay = parseInt(modifiers[0], 10) || 0;
        }
        revealObserver.observe(el);
    });

    // spaceClassic: de editie-klassieker op /spel (Arti in Space) — een
    // Galaxian-achtige oneindige shooter. Zie resources/js/space-classic.js.
    Alpine.data('spaceClassic', spaceClassic);

    // barnGame: het doolhof van MBLAN26 op /spel/mblan26.
    Alpine.data('barnGame', barnGame);

    // editionCountdown: de aftelklok op de themische landingspagina.
    Alpine.data('editionCountdown', editionCountdown);

    // x-tilt: subtle pointer-follow parallax on cards.
    Alpine.directive('tilt', (el) => {
        if (prefersReducedMotion) return;
        const strength = 8;
        const onMove = (e) => {
            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5;
            const py = (e.clientY - r.top) / r.height - 0.5;
            el.style.transform = `perspective(900px) rotateY(${px * strength}deg) rotateX(${-py * strength}deg) translateZ(0)`;
        };
        const reset = () => {
            el.style.transform = '';
        };
        el.style.transition = 'transform 0.25s ease';
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerleave', reset);
    });
});

/**
 * Boot canvas-based hero embers wherever a [data-embers] canvas exists.
 * Re-run after Livewire SPA navigations.
 */
function boot() {
    // The landing starfield still paints one static frame under reduced motion.
    document.querySelectorAll('canvas[data-space-stars]').forEach((c) => {
        if (c.dataset.booted) return;
        c.dataset.booted = '1';
        initSpaceStars(c, { reducedMotion: prefersReducedMotion });
    });

    document.querySelectorAll('img[data-knockout]').forEach((img) => {
        if (img.dataset.booted) return;
        img.dataset.booted = '1';
        knockoutImage(img);
    });

    if (prefersReducedMotion) return;
    document.querySelectorAll('canvas[data-embers]').forEach((c) => initEmbers(c));
    initParallax(document);
}

document.addEventListener('DOMContentLoaded', boot);
document.addEventListener('livewire:navigated', boot);
