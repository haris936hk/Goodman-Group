import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MouseGlowCard } from "./mouse-glow-card";

function createRect(left: number, top: number, width = 300, height = 200): DOMRect {
  return {
    bottom: top + height,
    height,
    left,
    right: left + width,
    top,
    width,
    x: left,
    y: top,
    toJSON: () => ({}),
  };
}

describe("MouseGlowCard", () => {
  it("positions the glow immediately on pointerenter and tracks live bounds on pointermove", () => {
    render(
      <MouseGlowCard accent="#50d4f2" className="company-card">
        <span>View company</span>
      </MouseGlowCard>,
    );

    const card = screen.getByRole("article");
    let rect = createRect(25, 30);
    vi.spyOn(card, "getBoundingClientRect").mockImplementation(() => rect);

    fireEvent.pointerEnter(card, {
      clientX: 145,
      clientY: 110,
      pointerType: "mouse",
    });

    expect(card.style.getPropertyValue("--glow-x")).toBe("120px");
    expect(card.style.getPropertyValue("--glow-y")).toBe("80px");

    // Simulate the card shifting upward during scroll or reveal transition
    rect = createRect(25, 10);

    fireEvent.pointerMove(card, {
      clientX: 155,
      clientY: 120,
      pointerType: "mouse",
    });

    expect(card.style.getPropertyValue("--glow-x")).toBe("130px");
    expect(card.style.getPropertyValue("--glow-y")).toBe("110px");
  });

  it("accounts for card borders via clientLeft and clientTop", () => {
    render(
      <MouseGlowCard accent="#50d4f2" className="company-card">
        <span>Bordered card</span>
      </MouseGlowCard>,
    );

    const card = screen.getByRole("article");
    vi.spyOn(card, "getBoundingClientRect").mockReturnValue(createRect(20, 40));
    Object.defineProperty(card, "clientLeft", { configurable: true, value: 1 });
    Object.defineProperty(card, "clientTop", { configurable: true, value: 1 });

    fireEvent.pointerMove(card, {
      clientX: 121,
      clientY: 141,
      pointerType: "mouse",
    });

    expect(card.style.getPropertyValue("--glow-x")).toBe("100px");
    expect(card.style.getPropertyValue("--glow-y")).toBe("100px");
  });

  it("keeps the glow aligned during scroll and resize while the pointer is stationary", () => {
    const queuedFrames = new Map<number, FrameRequestCallback>();
    let nextFrameId = 1;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextFrameId++;
      queuedFrames.set(id, cb);
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      queuedFrames.delete(id);
    });

    const flushFrame = () => {
      const callbacks = Array.from(queuedFrames.entries());
      queuedFrames.clear();
      callbacks.forEach(([, cb]) => cb(performance.now()));
    };

    render(
      <MouseGlowCard accent="#50d4f2" className="company-card">
        <span>Scrollable card</span>
      </MouseGlowCard>,
    );

    const card = screen.getByRole("article");
    let rect = createRect(25, 100);
    vi.spyOn(card, "getBoundingClientRect").mockImplementation(() => rect);

    fireEvent.pointerEnter(card, {
      clientX: 125,
      clientY: 200,
      pointerType: "mouse",
    });

    expect(card.style.getPropertyValue("--glow-x")).toBe("100px");
    expect(card.style.getPropertyValue("--glow-y")).toBe("100px");

    // Scroll moves the card upward beneath the stationary cursor
    rect = createRect(25, 50);
    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("scroll"));
    flushFrame();

    expect(card.style.getPropertyValue("--glow-x")).toBe("100px");
    expect(card.style.getPropertyValue("--glow-y")).toBe("150px");

    // Resize shifts the card horizontally beneath the stationary cursor
    rect = createRect(45, 50);
    window.dispatchEvent(new Event("resize"));
    flushFrame();

    expect(card.style.getPropertyValue("--glow-x")).toBe("80px");
    expect(card.style.getPropertyValue("--glow-y")).toBe("150px");

    // Card scrolls completely out from under the pointer -> auto-detaches
    rect = createRect(45, -300);
    window.dispatchEvent(new Event("scroll"));
    flushFrame();

    rect = createRect(45, -400);
    window.dispatchEvent(new Event("scroll"));
    expect(queuedFrames.size).toBe(0);
  });

  it("tracks transform transitions on the card and stops on transitionend or unmount", () => {
    const queuedFrames = new Map<number, FrameRequestCallback>();
    let nextFrameId = 1;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextFrameId++;
      queuedFrames.set(id, cb);
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      queuedFrames.delete(id);
    });

    const flushFrame = () => {
      const callbacks = Array.from(queuedFrames.entries());
      queuedFrames.clear();
      callbacks.forEach(([, cb]) => cb(performance.now()));
    };

    const { unmount } = render(
      <MouseGlowCard accent="#50d4f2" className="company-card">
        <span>Animated card</span>
      </MouseGlowCard>,
    );

    const card = screen.getByRole("article");
    let rect = createRect(20, 100);
    vi.spyOn(card, "getBoundingClientRect").mockImplementation(() => rect);

    fireEvent.pointerEnter(card, {
      clientX: 120,
      clientY: 200,
      pointerType: "mouse",
    });

    // Non-transform transitions are ignored
    const borderEvent = new Event("transitionstart");
    Object.defineProperty(borderEvent, "propertyName", { value: "border-color" });
    card.dispatchEvent(borderEvent);
    expect(queuedFrames.size).toBe(0);

    // Transform transition lifts the card 5px upward
    const transformStart = new Event("transitionstart");
    Object.defineProperty(transformStart, "propertyName", { value: "transform" });
    card.dispatchEvent(transformStart);

    rect = createRect(20, 95);
    flushFrame();
    expect(card.style.getPropertyValue("--glow-y")).toBe("105px");

    const transformEnd = new Event("transitionend");
    Object.defineProperty(transformEnd, "propertyName", { value: "transform" });
    card.dispatchEvent(transformEnd);
    expect(queuedFrames.size).toBe(0);

    // Leaving or unmounting cleans up pending scroll frames
    window.dispatchEvent(new Event("scroll"));
    expect(queuedFrames.size).toBe(1);
    fireEvent.pointerLeave(card);
    expect(queuedFrames.size).toBe(0);

    fireEvent.pointerEnter(card, {
      clientX: 120,
      clientY: 200,
      pointerType: "mouse",
    });
    window.dispatchEvent(new Event("scroll"));
    expect(queuedFrames.size).toBe(1);
    unmount();
    expect(queuedFrames.size).toBe(0);
  });

  it("ignores touch entry and movement", () => {
    render(
      <MouseGlowCard accent="#50d4f2" className="company-card">
        Card content
      </MouseGlowCard>,
    );

    const card = screen.getByRole("article");

    fireEvent.pointerEnter(card, {
      clientX: 100,
      clientY: 100,
      pointerType: "touch",
    });
    fireEvent.pointerMove(card, {
      clientX: 100,
      clientY: 100,
      pointerType: "touch",
    });

    expect(card.style.getPropertyValue("--glow-x")).toBe("");
    expect(card.style.getPropertyValue("--glow-y")).toBe("");
  });
});
