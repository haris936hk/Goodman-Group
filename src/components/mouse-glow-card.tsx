"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

type MouseGlowCardProps = {
  accent: string;
  as?: "article" | "li";
  children: ReactNode;
  className: string;
};

type GlowCardStyle = CSSProperties & {
  "--company-accent": string;
};

type PointerPosition = {
  x: number;
  y: number;
};

function applyGlowPosition(
  card: HTMLElement,
  clientX: number,
  clientY: number,
): DOMRect {
  const bounds = card.getBoundingClientRect();
  const x = clientX - bounds.left - card.clientLeft;
  const y = clientY - bounds.top - card.clientTop;
  card.style.setProperty("--glow-x", `${x}px`);
  card.style.setProperty("--glow-y", `${y}px`);
  return bounds;
}

function isPointerInside(bounds: DOMRect, pointer: PointerPosition): boolean {
  return (
    pointer.x >= bounds.left &&
    pointer.x <= bounds.right &&
    pointer.y >= bounds.top &&
    pointer.y <= bounds.bottom
  );
}

export function MouseGlowCard({
  accent,
  as: Tag = "article",
  children,
  className,
}: MouseGlowCardProps) {
  const activeCardRef = useRef<HTMLElement | null>(null);
  const pointerRef = useRef<PointerPosition | null>(null);
  const syncFrameRef = useRef<number | null>(null);
  const transitionFrameRef = useRef<number | null>(null);
  const stopTrackingRef = useRef<(() => void) | null>(null);

  const cancelSyncFrame = useCallback(() => {
    if (syncFrameRef.current !== null) {
      window.cancelAnimationFrame(syncFrameRef.current);
      syncFrameRef.current = null;
    }
  }, []);

  const cancelTransitionFrame = useCallback(() => {
    if (transitionFrameRef.current !== null) {
      window.cancelAnimationFrame(transitionFrameRef.current);
      transitionFrameRef.current = null;
    }
  }, []);

  const stopTracking = useCallback(() => {
    stopTrackingRef.current?.();
    stopTrackingRef.current = null;
    activeCardRef.current = null;
    pointerRef.current = null;
    cancelSyncFrame();
    cancelTransitionFrame();
  }, [cancelSyncFrame, cancelTransitionFrame]);

  function startTracking(card: HTMLElement) {
    if (activeCardRef.current === card && stopTrackingRef.current) {
      return;
    }

    stopTrackingRef.current?.();
    activeCardRef.current = card;

    const syncNow = () => {
      const activeCard = activeCardRef.current;
      const pointer = pointerRef.current;
      if (!activeCard || !pointer) {
        return;
      }

      const bounds = applyGlowPosition(activeCard, pointer.x, pointer.y);
      if (!isPointerInside(bounds, pointer) && !activeCard.matches(":hover")) {
        stopTracking();
      }
    };

    const scheduleSync = () => {
      if (syncFrameRef.current !== null) {
        return;
      }
      syncFrameRef.current = window.requestAnimationFrame(() => {
        syncFrameRef.current = null;
        syncNow();
      });
    };

    const tickTransition = () => {
      transitionFrameRef.current = null;
      syncNow();
      if (activeCardRef.current === card) {
        transitionFrameRef.current = window.requestAnimationFrame(tickTransition);
      }
    };

    const handleTransitionStart = (event: TransitionEvent) => {
      if (event.target !== card || event.propertyName !== "transform") {
        return;
      }
      if (transitionFrameRef.current === null) {
        transitionFrameRef.current = window.requestAnimationFrame(tickTransition);
      }
    };

    const handleTransitionEnd = (event: TransitionEvent) => {
      if (event.target !== card || event.propertyName !== "transform") {
        return;
      }
      cancelTransitionFrame();
      syncNow();
    };

    window.addEventListener("scroll", scheduleSync, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", scheduleSync, { passive: true });
    card.addEventListener("transitionrun", handleTransitionStart);
    card.addEventListener("transitionstart", handleTransitionStart);
    card.addEventListener("transitionend", handleTransitionEnd);
    card.addEventListener("transitioncancel", handleTransitionEnd);

    stopTrackingRef.current = () => {
      window.removeEventListener("scroll", scheduleSync, { capture: true });
      window.removeEventListener("resize", scheduleSync);
      card.removeEventListener("transitionrun", handleTransitionStart);
      card.removeEventListener("transitionstart", handleTransitionStart);
      card.removeEventListener("transitionend", handleTransitionEnd);
      card.removeEventListener("transitioncancel", handleTransitionEnd);
    };
  }

  useEffect(() => {
    return () => {
      stopTracking();
    };
  }, [stopTracking]);

  function handlePointerUpdate(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") {
      return;
    }

    const card = event.currentTarget;
    pointerRef.current = { x: event.clientX, y: event.clientY };
    startTracking(card);
    cancelSyncFrame();
    applyGlowPosition(card, event.clientX, event.clientY);
  }

  function handlePointerLeave() {
    stopTracking();
  }

  return (
    <Tag
      className={className}
      onPointerCancel={handlePointerLeave}
      onPointerEnter={handlePointerUpdate}
      onPointerLeave={handlePointerLeave}
      onPointerMove={handlePointerUpdate}
      style={{ "--company-accent": accent } as GlowCardStyle}
    >
      {children}
    </Tag>
  );
}
