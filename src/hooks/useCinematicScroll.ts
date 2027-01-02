import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { computeMagneticOffset, mapScrollToMarqueeBoost } from '../utils/silkChoreography';

gsap.registerPlugin(ScrollTrigger);

/**
 * Orchestrates GSAP + ScrollTrigger cinematic silk saree motion across the
 * existing storefront DOM without modifying any layout, text, font, or colors.
 * Strictly gated by `prefers-reduced-motion: no-preference`.
 */
export function useCinematicScroll(rootRef: React.RefObject<HTMLElement | null>, activeKey: string) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof window === 'undefined') return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const cleanupFns: Array<() => void> = [];

      const ctx = gsap.context(() => {
        // 1. Layered scrubbed parallax on hero copy & visual column
        const heroVisual = root.querySelector('[data-cinema-hero-visual]');
        const heroCopy = root.querySelector('[data-cinema-hero-copy]');
        const heroSection = root.querySelector('[data-cinema-hero]');

        if (heroSection && heroVisual) {
          gsap.to(heroVisual, {
            y: 42,
            scale: 1.018,
            ease: 'none',
            scrollTrigger: {
              trigger: heroSection,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.72,
            },
          });
        }

        if (heroSection && heroCopy) {
          gsap.to(heroCopy, {
            y: -26,
            ease: 'none',
            scrollTrigger: {
              trigger: heroSection,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.72,
            },
          });
        }

        // 2. Decorative floral line-art SVG stroke draw-on
        const floralSvgs = root.querySelectorAll('svg');
        floralSvgs.forEach((svg) => {
          const strokes = svg.querySelectorAll<SVGGeometryElement>('[data-floral-stroke]');
          if (strokes.length === 0) return;

          strokes.forEach((el) => {
            try {
              const len = el.getTotalLength();
              gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
            } catch {
              // ignore non-measurable SVG nodes
            }
          });

          gsap.to(strokes, {
            strokeDashoffset: 0,
            duration: 1.55,
            stagger: 0.12,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: svg,
              start: 'top 92%',
              once: true,
            },
          });
        });

        // 3. Smooth scroll-triggered slide-up + fade-in for sections & headers
        const reveals = root.querySelectorAll<HTMLElement>('[data-cinema-reveal]');
        reveals.forEach((el) => {
          gsap.fromTo(
            el,
            { opacity: 0.01, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.76,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: el,
                start: 'top 92%',
                once: true,
              },
            }
          );
        });

        // 4. Dynamic editorial headline mask reveal (preserves DOM text & i18n)
        const headlines = root.querySelectorAll<HTMLElement>('[data-cinema-headline]');
        headlines.forEach((el) => {
          gsap.fromTo(
            el,
            { clipPath: 'inset(0% 0% 100% 0%)', y: 18, opacity: 0.25 },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              y: 0,
              opacity: 1,
              duration: 0.88,
              ease: 'power3.out',
              clearProps: 'clipPath,transform,opacity',
              scrollTrigger: {
                trigger: el,
                start: 'top 93%',
                once: true,
              },
            }
          );
        });

        // 5. Silk cloth-lift masking reveal on saree & portfolio imagery
        const silkMasks = root.querySelectorAll<HTMLElement>('[data-cinema-silk-mask]');
        silkMasks.forEach((el, idx) => {
          gsap.fromTo(
            el,
            { clipPath: 'inset(10% 0% 14% 0% round 12px)', scale: 1.045 },
            {
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              scale: 1,
              duration: 0.82,
              delay: Math.min((idx % 4) * 0.055, 0.2),
              ease: 'power3.out',
              clearProps: 'clipPath,transform',
              scrollTrigger: {
                trigger: el,
                start: 'top 94%',
                once: true,
              },
            }
          );
        });

        // 6. Subtle vertical silk parallax on portfolio lookbook images
        const parallaxImgs = root.querySelectorAll<HTMLElement>('[data-cinema-parallax-img]');
        parallaxImgs.forEach((img) => {
          const card = img.closest('button') || img.parentElement;
          if (!card) return;
          gsap.fromTo(
            img,
            { yPercent: -4.2 },
            {
              yPercent: 4.2,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.65,
              },
            }
          );
        });

        // 7. Delicate scroll-linked zari sheen across featured offer & banner surfaces
        const sheenStrips = root.querySelectorAll<HTMLElement>('[data-cinema-pallu-sheen]');
        sheenStrips.forEach((el) => {
          gsap.fromTo(
            el,
            { backgroundPositionX: '0%' },
            {
              backgroundPositionX: '100%',
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.9,
              },
            }
          );
        });

        // 8. Scroll-velocity modulation for the silk ribbon marquee
        const marqueeTrack = root.querySelector<HTMLElement>('.atelier-marquee-track');
        if (marqueeTrack) {
          let lastScrollY = window.scrollY;
          let lastTs = performance.now();
          let targetRate = 1;
          let currentRate = 1;
          let rafId = 0;
          let running = true;

          const getAnim = () =>
            marqueeTrack.getAnimations().find((a) => a instanceof CSSAnimation);

          const tick = () => {
            if (!running) return;
            targetRate += (1 - targetRate) * 0.08;
            currentRate += (targetRate - currentRate) * 0.14;
            const anim = getAnim();
            if (Math.abs(targetRate - 1) <= 0.01 && Math.abs(currentRate - 1) <= 0.01) {
              targetRate = 1;
              currentRate = 1;
              if (anim && anim.playbackRate !== 1) anim.playbackRate = 1;
              rafId = 0;
              return;
            }
            if (anim && Math.abs(anim.playbackRate - currentRate) > 0.02) {
              anim.playbackRate = currentRate;
            }
            rafId = window.requestAnimationFrame(tick);
          };

          const onScroll = () => {
            const now = performance.now();
            const dt = Math.max(0.016, (now - lastTs) / 1000);
            const dy = window.scrollY - lastScrollY;
            lastScrollY = window.scrollY;
            lastTs = now;
            targetRate = Math.max(targetRate, mapScrollToMarqueeBoost(dy / dt));
            if (rafId === 0 && targetRate > 1.01) {
              rafId = window.requestAnimationFrame(tick);
            }
          };

          window.addEventListener('scroll', onScroll, { passive: true });

          cleanupFns.push(() => {
            running = false;
            window.removeEventListener('scroll', onScroll);
            if (rafId !== 0) {
              window.cancelAnimationFrame(rafId);
              rafId = 0;
            }
            const anim = getAnim();
            if (anim) anim.playbackRate = 1;
          });
        }

        // 9. Refined magnetic cursor response for primary CTAs on fine pointer devices
        if (window.matchMedia('(pointer: fine)').matches) {
          const magnetics = root.querySelectorAll<HTMLElement>('[data-cinema-magnetic]');
          magnetics.forEach((el) => {
            const onMove = (e: MouseEvent) => {
              const rect = el.getBoundingClientRect();
              const off = computeMagneticOffset(
                e.clientX,
                e.clientY,
                rect.left + rect.width * 0.5,
                rect.top + rect.height * 0.5,
                rect.width,
                rect.height,
                5
              );
              gsap.to(el, {
                x: off.x,
                y: off.y,
                duration: 0.28,
                ease: 'power2.out',
                overwrite: 'auto',
              });
            };
            const onLeave = () => {
              gsap.to(el, {
                x: 0,
                y: 0,
                duration: 0.55,
                ease: 'elastic.out(1, 0.45)',
                overwrite: 'auto',
              });
            };
            el.addEventListener('mousemove', onMove);
            el.addEventListener('mouseleave', onLeave);
            cleanupFns.push(() => {
              el.removeEventListener('mousemove', onMove);
              el.removeEventListener('mouseleave', onLeave);
            });
          });
        }

        // Refresh measurements once fonts/images finish settling
        const refreshId = window.setTimeout(() => {
          ScrollTrigger.refresh();
        }, 420);
        cleanupFns.push(() => window.clearTimeout(refreshId));
      }, root);

      return () => {
        cleanupFns.forEach((fn) => fn());
        ctx.revert();
      };
    });

    return () => {
      mm.revert();
    };
  }, [rootRef, activeKey]);
}
