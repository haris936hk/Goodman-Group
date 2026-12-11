"use client";

import { useEffect, useRef, type ReactNode } from "react";

type ScrollExperienceProps = {
  children?: ReactNode;
};

function loadLenis() {
  return import("lenis");
}

function supportsScrollTimeline(): boolean {
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("animation-timeline", "scroll()")
  );
}

export function ScrollExperience({ children }: ScrollExperienceProps = {}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<{
    resize: () => void;
    scrollTo: (target: number, options?: Record<string, unknown>) => void;
  } | null>(null);

  useEffect(() => {
    let frame = 0;

    const restoreHashTarget = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const currentHash = window.location.hash.slice(1);
        const target = currentHash
          ? document.getElementById(currentHash)
          : null;

        if (target) {
          const lenis = lenisRef.current;
          if (lenis) {
            lenis.resize();
            target.scrollIntoView({ block: "start" });
            lenis.scrollTo(window.scrollY, {
              immediate: true,
              force: true,
            });
          } else {
            target.scrollIntoView({ block: "start" });
          }
        }
      });
    };

    window.addEventListener("hashchange", restoreHashTarget);
    restoreHashTarget();

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", restoreHashTarget);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const root = rootRef.current || document.getElementById("top") || document.body;
    if (!root) {
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let cleanupExperience = () => {};
    let generation = 0;

    async function createExperience() {
      const currentGeneration = generation;
      const { default: Lenis } = await loadLenis();

      if (currentGeneration !== generation || reducedMotion.matches || !root) {
        return;
      }

      const lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        anchors: true,
      });

      // On-demand rAF loop: sleeps completely when Lenis is idle to avoid background CPU/battery drain.
      let rafId: number | null = null;
      let idleFrames = 0;

      const tick = (time: number) => {
        lenis.raf(time);
        const active =
          Boolean(lenis.isScrolling) ||
          Math.abs(lenis.targetScroll - lenis.animatedScroll) > 0.5;
        if (active) {
          idleFrames = 0;
          rafId = window.requestAnimationFrame(tick);
        } else if (idleFrames < 2) {
          idleFrames += 1;
          rafId = window.requestAnimationFrame(tick);
        } else {
          rafId = null;
        }
      };

      const wakeRaf = () => {
        idleFrames = 0;
        if (rafId === null) {
          // Reset Lenis's last timestamp so resuming after idle does not produce a large delta jump.
          lenis.time = 0;
          rafId = window.requestAnimationFrame(tick);
        }
      };

      const wakeOnAnchorClick = (event: MouseEvent) => {
        const target = event.target;
        if (target instanceof Element && target.closest('a[href*="#"]')) {
          wakeRaf();
        }
      };

      const offVirtualScroll = lenis.on("virtual-scroll", wakeRaf);
      window.addEventListener("scroll", wakeRaf, { passive: true });
      document.addEventListener("click", wakeOnAnchorClick, { passive: true });

      // Fallback scroll progress & desktop orbit rotation only for browsers without CSS Scroll-Driven Animations.
      let cleanupFallbackScroll = () => {};
      if (!supportsScrollTimeline()) {
        const progressBar = root.querySelector<HTMLElement>("[data-scroll-progress]");
        const hero = root.querySelector<HTMLElement>("[data-hero]");
        const outerRing = root.querySelector<HTMLElement>("[data-orbit-ring='outer']");
        const innerRing = root.querySelector<HTMLElement>("[data-orbit-ring='inner']");
        const desktopQuery = window.matchMedia("(min-width: 1081px)");
        let heroHeight = hero ? hero.offsetHeight : 0;

        const updateFallback = () => {
          if (progressBar) {
            const scrollable = document.documentElement.scrollHeight - window.innerHeight;
            const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
            progressBar.style.transform = `scaleX(${progress})`;
          }
          if (desktopQuery.matches && heroHeight > 0) {
            const ratio = Math.min(1, Math.max(0, window.scrollY / heroHeight));
            if (outerRing) outerRing.style.rotate = `${(ratio * 28).toFixed(2)}deg`;
            if (innerRing) innerRing.style.rotate = `${(ratio * -42).toFixed(2)}deg`;
          } else {
            if (outerRing) outerRing.style.removeProperty("rotate");
            if (innerRing) innerRing.style.removeProperty("rotate");
          }
        };

        const handleResize = () => {
          heroHeight = hero ? hero.offsetHeight : 0;
          updateFallback();
        };

        const offScroll = lenis.on("scroll", updateFallback);
        window.addEventListener("resize", handleResize, { passive: true });
        desktopQuery.addEventListener("change", handleResize);
        updateFallback();

        cleanupFallbackScroll = () => {
          offScroll();
          window.removeEventListener("resize", handleResize);
          desktopQuery.removeEventListener("change", handleResize);
          progressBar?.style.removeProperty("transform");
          outerRing?.style.removeProperty("rotate");
          innerRing?.style.removeProperty("rotate");
        };
      }

      // Reveal below-the-fold elements via CSS transitions + IntersectionObserver (batched reads before writes).
      let revealObserver: IntersectionObserver | null = null;
      const revealNodes = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
      if (typeof window.IntersectionObserver === "function" && revealNodes.length > 0) {
        const viewportHeight = window.innerHeight;
        const belowFold = revealNodes.filter(
          (element) => element.getBoundingClientRect().top > viewportHeight,
        );

        if (belowFold.length > 0) {
          revealObserver = new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  const element = entry.target as HTMLElement;
                  element.dataset.revealState = "visible";
                  revealObserver?.unobserve(element);
                }
              });
            },
            { rootMargin: "0px 0px -10% 0px" },
          );

          belowFold.forEach((element) => {
            element.dataset.revealState = "pending";
            revealObserver?.observe(element);
          });
        }
      }

      lenisRef.current = lenis;

      if (window.location.hash) {
        const target = document.getElementById(window.location.hash.slice(1));
        if (target) {
          lenis.resize();
          target.scrollIntoView({ block: "start" });
          lenis.scrollTo(window.scrollY, { immediate: true, force: true });
        }
      }

      cleanupExperience = () => {
        revealObserver?.disconnect();
        revealNodes.forEach((element) => {
          delete element.dataset.revealState;
        });
        cleanupFallbackScroll();
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        offVirtualScroll();
        window.removeEventListener("scroll", wakeRaf);
        document.removeEventListener("click", wakeOnAnchorClick);
        lenisRef.current = null;
        lenis.destroy();
      };
    }

    let frameId: number | null = null;

    const stopExperience = () => {
      generation += 1;
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
      cleanupExperience();
      cleanupExperience = () => {};
    };

    const syncMotionPreference = () => {
      stopExperience();

      if (!reducedMotion.matches) {
        frameId = window.requestAnimationFrame(() => {
          frameId = null;
          void createExperience();
        });
      }
    };

    reducedMotion.addEventListener("change", syncMotionPreference);
    syncMotionPreference();
    return () => {
      reducedMotion.removeEventListener("change", syncMotionPreference);
      stopExperience();
    };
  }, []);

  return children ? <div ref={rootRef}>{children}</div> : null;
}
