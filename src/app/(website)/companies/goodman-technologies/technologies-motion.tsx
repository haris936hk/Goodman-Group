"use client";

import { useEffect } from "react";

function loadGsapModules() {
  return Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
}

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

      let showcaseRect: DOMRect | null = null;
      let sceneFrame = 0;
      let sceneRx = 0;
      let sceneRy = 0;

      const cardRects = new WeakMap<HTMLElement, DOMRect>();
      const cardFrames = new Map<HTMLElement, number>();
      const cardPending = new Map<HTMLElement, { x: number; y: number }>();

      const invalidateRects = () => {
        showcaseRect = null;
        cards.forEach((card) => cardRects.delete(card));
      };

      const enterScene = () => {
        if (showcase) showcaseRect = showcase.getBoundingClientRect();
      };

      const moveScene = (event: PointerEvent) => {
        if (!showcase || event.pointerType === "touch") return;
        const rect = showcaseRect ?? (showcaseRect = showcase.getBoundingClientRect());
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
        showcaseRect = null;
        if (sceneFrame) {
          cancelAnimationFrame(sceneFrame);
          sceneFrame = 0;
        }
        scene?.style.removeProperty("transform");
      };

      const enterCard = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        const card = event.currentTarget as HTMLElement;
        cardRects.set(card, card.getBoundingClientRect());
      };

      const moveCard = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        const card = event.currentTarget as HTMLElement;
        let rect = cardRects.get(card);
        if (!rect) {
          rect = card.getBoundingClientRect();
          cardRects.set(card, rect);
        }
        cardPending.set(card, {
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        });
        if (cardFrames.has(card)) return;
        const frame = requestAnimationFrame(() => {
          cardFrames.delete(card);
          const next = cardPending.get(card);
          if (!next) return;
          card.style.setProperty("--pointer-x", `${next.x}px`);
          card.style.setProperty("--pointer-y", `${next.y}px`);
        });
        cardFrames.set(card, frame);
      };

      const leaveCard = (event: PointerEvent) => {
        const card = event.currentTarget as HTMLElement;
        cardRects.delete(card);
        cardPending.delete(card);
        const frame = cardFrames.get(card);
        if (frame) {
          cancelAnimationFrame(frame);
          cardFrames.delete(card);
        }
      };

      showcase?.addEventListener("pointerenter", enterScene, { passive: true });
      showcase?.addEventListener("pointermove", moveScene, { passive: true });
      showcase?.addEventListener("pointerleave", resetScene, { passive: true });
      cards.forEach((card) => {
        card.addEventListener("pointerenter", enterCard, { passive: true });
        card.addEventListener("pointermove", moveCard, { passive: true });
        card.addEventListener("pointerleave", leaveCard, { passive: true });
      });
      window.addEventListener("resize", invalidateRects, { passive: true });
      window.addEventListener("scroll", invalidateRects, { passive: true });

      disposePointer = () => {
        showcase?.removeEventListener("pointerenter", enterScene);
        showcase?.removeEventListener("pointermove", moveScene);
        showcase?.removeEventListener("pointerleave", resetScene);
        resetScene();
        cards.forEach((card) => {
          card.removeEventListener("pointerenter", enterCard);
          card.removeEventListener("pointermove", moveCard);
          card.removeEventListener("pointerleave", leaveCard);
          const frame = cardFrames.get(card);
          if (frame) cancelAnimationFrame(frame);
          card.style.removeProperty("--pointer-x");
          card.style.removeProperty("--pointer-y");
        });
        cardFrames.clear();
        cardPending.clear();
        window.removeEventListener("resize", invalidateRects);
        window.removeEventListener("scroll", invalidateRects);
      };
    };

    const syncGsap = () => {
      generation += 1;
      const currentGen = generation;
      disposeGsap?.();
      disposeGsap = undefined;

      if (!motionQuery.matches) return;

      void loadGsapModules()
        .then(([{ gsap }, { ScrollTrigger }]) => {
          if (disposed || currentGen !== generation || !motionQuery.matches) return;
          gsap.registerPlugin(ScrollTrigger);

          const context = gsap.context(() => {
            const reveal = (elements: Element[], trigger: Element, stagger = 0) => {
              if (completed.has(trigger)) return;
              ScrollTrigger.create({
                trigger,
                start: "top 90%",
                once: true,
                onEnter: () => {
                  completed.add(trigger);
                  gsap.fromTo(
                    elements,
                    { y: 30, opacity: 0.4 },
                    { y: 0, opacity: 1, duration: 0.85, stagger, ease: "power3.out", clearProps: "transform,opacity" },
                  );
                },
              });
            };

            page.querySelectorAll("[data-technologies-reveal]").forEach((target) => {
              const children = target.matches(".technologies-heading, .technologies-contact-inner")
                ? [target]
                : Array.from(target.children);
              reveal(children, target, 0.09);
            });

            const handover = page.querySelector(".technologies-handover-art");
            if (handover && !completed.has(handover)) {
              ScrollTrigger.create({
                trigger: handover,
                start: "top 85%",
                once: true,
                onEnter: () => {
                  completed.add(handover);
                  gsap.fromTo(
                    handover.querySelectorAll("[data-handover-layer]"),
                    { y: 14, opacity: 0.5 },
                    { y: 0, opacity: 1, duration: 0.7, stagger: 0.12, ease: "power3.out", clearProps: "transform,opacity" },
                  );
                },
              });
            }

            if (!entered) {
              entered = true;
              gsap.fromTo(
                ".technologies-showcase",
                { y: 36, opacity: 0.4, rotationY: -8 },
                { y: 0, opacity: 1, rotationY: 0, duration: 1.2, ease: "power3.out", clearProps: "transform,opacity" },
              );
              gsap.fromTo(
                ".technologies-hero-copy > :not(h1)",
                { y: 14, opacity: 0.5 },
                { y: 0, opacity: 1, duration: 0.8, stagger: 0.06, clearProps: "transform,opacity" },
              );
            }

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

          disposeGsap = () => context.revert();
        })
        .catch((error: unknown) => {
          // Animation enhancement must never prevent the static page from rendering.
          console.error("Technologies motion could not load", error);
        });
    };

    const handleMotionChange = () => {
      setupPointer();
      syncGsap();
    };

    setupPointer();
    syncGsap();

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
