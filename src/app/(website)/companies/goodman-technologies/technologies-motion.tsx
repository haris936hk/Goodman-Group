"use client";

import { useEffect } from "react";

function loadGsapModules() {
  return Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
}

function supportsViewTimeline(): boolean {
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("animation-timeline", "view()")
  );
}

const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

export function TechnologiesMotion(): null {
  useEffect(() => {
    const page = document.querySelector<HTMLElement>(".technologies-page");
    if (!page || typeof window.matchMedia !== "function") return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

    let disposed = false;
    let generation = 0;
    let entered = false;
    const completed = new WeakSet<Element>();
    let disposeGsap: (() => void) | undefined;
    let disposePointer: (() => void) | undefined;

    const setupPointer = () => {
      disposePointer?.();
      disposePointer = undefined;
      if (!motionQuery.matches || !pointerQuery.matches) return;

      const showcase = page.querySelector<HTMLElement>(".technologies-showcase");
      const scene = showcase?.querySelector<HTMLElement>(".technologies-scene") ?? null;
      const cards = Array.from(page.querySelectorAll<HTMLElement>(".technologies-service-featured"));

      let sceneFrame = 0;
      let sceneRx = 0;
      let sceneRy = 0;

      let activeCard: HTMLElement | null = null;
      let activePointer: { x: number; y: number } | null = null;
      let cardScrollFrame = 0;

      const updateCardGlow = (card: HTMLElement, clientX: number, clientY: number) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--pointer-x", `${clientX - rect.left - card.clientLeft}px`);
        card.style.setProperty("--pointer-y", `${clientY - rect.top - card.clientTop}px`);
        return rect;
      };

      const syncActiveCard = () => {
        if (!activeCard || !activePointer || cardScrollFrame) return;
        cardScrollFrame = requestAnimationFrame(() => {
          cardScrollFrame = 0;
          if (!activeCard || !activePointer) return;
          const rect = updateCardGlow(activeCard, activePointer.x, activePointer.y);
          const inside =
            activePointer.x >= rect.left &&
            activePointer.x <= rect.right &&
            activePointer.y >= rect.top &&
            activePointer.y <= rect.bottom;
          if (!inside && !activeCard.matches(":hover")) {
            activeCard = null;
            activePointer = null;
          }
        });
      };

      const moveScene = (event: PointerEvent) => {
        if (!showcase || event.pointerType === "touch") return;
        const rect = showcase.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        sceneRx = (-(event.clientY - rect.top - rect.height / 2) / rect.height) * 12;
        sceneRy = ((event.clientX - rect.left - rect.width / 2) / rect.width) * 16;
        if (sceneFrame) return;
        sceneFrame = requestAnimationFrame(() => {
          sceneFrame = 0;
          scene?.style.setProperty("transform", `rotateX(${sceneRx.toFixed(3)}deg) rotateY(${sceneRy.toFixed(3)}deg)`);
        });
      };

      const resetScene = () => {
        if (sceneFrame) {
          cancelAnimationFrame(sceneFrame);
          sceneFrame = 0;
        }
        scene?.style.removeProperty("transform");
      };

      const trackCard = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        const card = event.currentTarget as HTMLElement;
        activeCard = card;
        activePointer = { x: event.clientX, y: event.clientY };
        if (cardScrollFrame) {
          cancelAnimationFrame(cardScrollFrame);
          cardScrollFrame = 0;
        }
        updateCardGlow(card, event.clientX, event.clientY);
      };

      const leaveCard = (event: PointerEvent) => {
        const card = event.currentTarget as HTMLElement;
        if (activeCard === card) {
          activeCard = null;
          activePointer = null;
          if (cardScrollFrame) {
            cancelAnimationFrame(cardScrollFrame);
            cardScrollFrame = 0;
          }
        }
      };

      showcase?.addEventListener("pointermove", moveScene, { passive: true });
      showcase?.addEventListener("pointerleave", resetScene, { passive: true });
      cards.forEach((card) => {
        card.addEventListener("pointerenter", trackCard, { passive: true });
        card.addEventListener("pointermove", trackCard, { passive: true });
        card.addEventListener("pointerleave", leaveCard, { passive: true });
        card.addEventListener("pointercancel", leaveCard, { passive: true });
      });
      window.addEventListener("resize", syncActiveCard, { passive: true });
      window.addEventListener("scroll", syncActiveCard, { capture: true, passive: true });

      disposePointer = () => {
        showcase?.removeEventListener("pointermove", moveScene);
        showcase?.removeEventListener("pointerleave", resetScene);
        resetScene();
        if (cardScrollFrame) {
          cancelAnimationFrame(cardScrollFrame);
          cardScrollFrame = 0;
        }
        activeCard = null;
        activePointer = null;
        cards.forEach((card) => {
          card.removeEventListener("pointerenter", trackCard);
          card.removeEventListener("pointermove", trackCard);
          card.removeEventListener("pointerleave", leaveCard);
          card.removeEventListener("pointercancel", leaveCard);
          card.style.removeProperty("--pointer-x");
          card.style.removeProperty("--pointer-y");
        });
        window.removeEventListener("resize", syncActiveCard);
        window.removeEventListener("scroll", syncActiveCard, { capture: true });
      };
    };

    const syncScrollMotion = () => {
      generation += 1;
      const currentGen = generation;
      disposeGsap?.();
      disposeGsap = undefined;

      if (!motionQuery.matches) return;

      const activeAnimations = new Set<Animation>();
      const trackAnimation = (
        element: Element,
        keyframes: Keyframe[],
        options: KeyframeAnimationOptions,
      ) => {
        if (typeof (element as HTMLElement).animate !== "function") return;
        const anim = (element as HTMLElement).animate(keyframes, options);
        activeAnimations.add(anim);
        const clear = () => {
          activeAnimations.delete(anim);
        };
        anim.onfinish = clear;
        anim.oncancel = clear;
      };

      let observer: IntersectionObserver | null = null;
      if (typeof window.IntersectionObserver === "function") {
        const triggerMap = new Map<Element, () => void>();
        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              const target = entry.target;
              observer?.unobserve(target);
              const run = triggerMap.get(target);
              triggerMap.delete(target);
              run?.();
            });
          },
          { rootMargin: "0px 0px -10% 0px" },
        );

        page.querySelectorAll("[data-technologies-reveal]").forEach((target) => {
          if (completed.has(target)) return;
          const elements = target.matches(".technologies-heading, .technologies-contact-inner")
            ? [target]
            : Array.from(target.children);
          triggerMap.set(target, () => {
            if (completed.has(target) || !motionQuery.matches) return;
            completed.add(target);
            elements.forEach((el, index) => {
              trackAnimation(
                el,
                [
                  { transform: "translateY(30px)", opacity: 0.4 },
                  { transform: "translateY(0)", opacity: 1 },
                ],
                { duration: 850, delay: index * 90, easing: EASE_OUT, fill: "backwards" },
              );
            });
          });
          observer?.observe(target);
        });

        const handover = page.querySelector(".technologies-handover-art");
        if (handover && !completed.has(handover)) {
          triggerMap.set(handover, () => {
            if (completed.has(handover) || !motionQuery.matches) return;
            completed.add(handover);
            handover.querySelectorAll("[data-handover-layer]").forEach((layer, index) => {
              trackAnimation(
                layer,
                [
                  { transform: "translateY(14px)", opacity: 0.5 },
                  { transform: "translateY(0)", opacity: 1 },
                ],
                { duration: 700, delay: index * 120, easing: EASE_OUT, fill: "backwards" },
              );
            });
          });
          observer.observe(handover);
        }
      }

      if (!entered) {
        entered = true;
        const showcaseEl = page.querySelector(".technologies-showcase");
        if (showcaseEl) {
          trackAnimation(
            showcaseEl,
            [
              { transform: "translateY(36px) rotateY(-8deg)", opacity: 0.4 },
              { transform: "translateY(0) rotateY(0deg)", opacity: 1 },
            ],
            { duration: 1200, easing: EASE_OUT, fill: "backwards" },
          );
        }
        page.querySelectorAll(".technologies-hero-copy > :not(h1)").forEach((el, index) => {
          trackAnimation(
            el,
            [
              { transform: "translateY(14px)", opacity: 0.5 },
              { transform: "translateY(0)", opacity: 1 },
            ],
            { duration: 800, delay: index * 60, easing: EASE_OUT, fill: "backwards" },
          );
        });
      }

      let revertGsapFallback: (() => void) | undefined;
      if (!supportsViewTimeline()) {
        void loadGsapModules()
          .then(([{ gsap }, { ScrollTrigger }]) => {
            if (disposed || currentGen !== generation || !motionQuery.matches) return;
            gsap.registerPlugin(ScrollTrigger);
            const context = gsap.context(() => {
              gsap.to(".technologies-scene-motion", {
                y: 65,
                rotation: 6,
                ease: "none",
                scrollTrigger: {
                  trigger: ".technologies-hero",
                  start: "top top",
                  end: "bottom top",
                  scrub: 0.7,
                },
              });
            }, page);
            revertGsapFallback = () => context.revert();
          })
          .catch((error: unknown) => {
            // Animation enhancement must never prevent the static page from rendering.
            console.error("Technologies motion could not load", error);
          });
      }

      disposeGsap = () => {
        observer?.disconnect();
        activeAnimations.forEach((anim) => anim.cancel());
        activeAnimations.clear();
        revertGsapFallback?.();
      };
    };

    const handleMotionChange = () => {
      setupPointer();
      syncScrollMotion();
    };

    setupPointer();
    syncScrollMotion();

    motionQuery.addEventListener("change", handleMotionChange);
    pointerQuery.addEventListener("change", setupPointer);

    return () => {
      disposed = true;
      generation += 1;
      motionQuery.removeEventListener("change", handleMotionChange);
      pointerQuery.removeEventListener("change", setupPointer);
      disposePointer?.();
      disposeGsap?.();
    };
  }, []);

  return null;
}
