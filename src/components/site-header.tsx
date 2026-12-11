"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { goodmanGroup } from "@/data/goodman-group";
import { ThemeToggle } from "@/components/theme-toggle";

const navigation = [
  { label: "About the Group", href: "/#about" },
  { label: "Our Companies", href: "/companies" },
  { label: "Our Presence", href: "/#presence" },
  { label: "Blog", href: "/blog" },
] as const;

export function SiteHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname() ?? "/";
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuDialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const focusRestoreRef = useRef<HTMLElement | null>(null);

  const closeMenu = useCallback((restoreFocus = true) => {
    focusRestoreRef.current = restoreFocus ? menuButtonRef.current : null;
    setIsOpen(false);
  }, []);

  const isCurrentDestination = (href: string) => {
    if (href === "/companies") {
      return pathname.startsWith("/companies");
    }
    if (href === "/blog") {
      return pathname === "/blog" || pathname.startsWith("/blog/");
    }

    return pathname === "/" && href === "/#about";
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    const backgroundElements = [
      document.querySelector(".skip-link"),
      headerRef.current,
      document.querySelector("main"),
      document.querySelector("footer"),
    ].filter((element): element is HTMLElement => element instanceof HTMLElement);
    const previousInert = new Map<HTMLElement, boolean>();
    const closeOnKeyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu(true);
        return;
      }

      if (event.key !== "Tab" || !menuDialogRef.current) {
        return;
      }

      const focusableElements = Array.from(
        menuDialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const firstElement = focusableElements.at(0);
      const lastElement = focusableElements.at(-1);

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement?.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement?.focus();
      }
    };
    const closeWhenMenuToggleIsHidden = () => {
      const menuButton = menuButtonRef.current;

      if (menuButton && window.getComputedStyle(menuButton).display === "none") {
        menuButton.blur();
        closeMenu(false);
      }
    };

    if (menuDialogRef.current) {
      const shell = headerRef.current?.closest<HTMLElement>(".site-shell, .company-group-frame");
      menuDialogRef.current.dataset.theme = shell?.dataset.theme === "light" ? "light" : "dark";
      if (shell?.classList.contains("company-group-frame")) {
        menuDialogRef.current.dataset.companyTheme = "";
        menuDialogRef.current.style.setProperty(
          "--company-header-accent",
          window.getComputedStyle(shell).getPropertyValue("--frame-badge-fg"),
        );
      }
    }
    document.body.style.overflow = "hidden";
    backgroundElements.forEach((element) => {
      previousInert.set(element, element.inert);
      element.inert = true;
    });
    window.addEventListener("keydown", closeOnKeyboard);
    window.addEventListener("resize", closeWhenMenuToggleIsHidden);
    window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    return () => {
      document.body.style.overflow = previousOverflow;
      backgroundElements.forEach((element) => {
        element.inert = previousInert.get(element) ?? false;
      });
      window.removeEventListener("keydown", closeOnKeyboard);
      window.removeEventListener("resize", closeWhenMenuToggleIsHidden);
      const focusTarget = focusRestoreRef.current;
      focusRestoreRef.current = null;
      if (focusTarget?.isConnected) {
        focusTarget.focus();
        window.requestAnimationFrame(() => {
          if (focusTarget.isConnected) {
            focusTarget.focus();
          }
        });
        window.setTimeout(() => {
          if (focusTarget.isConnected) {
            focusTarget.focus();
          }
        }, 0);
      }
    };
  }, [closeMenu, isOpen]);

  return (
    <header ref={headerRef} className="site-header glass-nav">
      <Link
        className="brand-link"
        href="/"
        prefetch={pathname === "/" ? false : undefined}
        aria-label="Goodman Group home"
      >
        <Image
          src="/assets/logos/GG-white.png"
          alt="Goodman Group"
          width={280}
          height={119}
          sizes="(max-width: 640px) 150px, 200px"
          loading="eager"
        />
      </Link>

      <nav className="desktop-nav" aria-label="Primary navigation">
        {navigation.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            prefetch={item.href === "/companies" ? undefined : false}
            aria-current={isCurrentDestination(item.href) ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <span className="header-status">{goodmanGroup.message}</span>
      <ThemeToggle />

      <button
        ref={menuButtonRef}
        className="menu-toggle"
        type="button"
        aria-label={isOpen ? "Navigation menu (open)" : "Open navigation"}
        aria-expanded={isOpen}
        aria-controls="mobile-navigation"
        onClick={() => {
          if (isOpen) {
            closeMenu(true);
            return;
          }

          focusRestoreRef.current = menuButtonRef.current;
          setIsOpen(true);
        }}
      >
        {isOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>

      {typeof document !== "undefined" && isOpen
        ? createPortal(
            <dialog
              ref={menuDialogRef}
              className="mobile-nav-backdrop"
              aria-label="Site navigation"
              open
              onCancel={(event) => {
                event.preventDefault();
                closeMenu(true);
              }}
              onPointerDown={(event) => {
                if (event.target === event.currentTarget) {
                  closeMenu(true);
                }
              }}
            >
              <nav
                id="mobile-navigation"
                className="mobile-nav glass-overlay"
                aria-label="Mobile navigation"
              >
                <div className="mobile-nav-header">
                  <span>Navigate</span>
                  <button
                    ref={closeButtonRef}
                    className="mobile-nav-close"
                    type="button"
                    aria-label="Close navigation"
                    onClick={() => closeMenu(true)}
                  >
                    <X aria-hidden="true" />
                  </button>
                </div>
                <div className="mobile-nav-links">
                  {navigation.map((item, index) => (
                    <div key={item.label}>
                      <Link
                        href={item.href}
                        prefetch={item.href === "/companies" ? undefined : false}
                        aria-current={
                          isCurrentDestination(item.href)
                            ? "page"
                            : undefined
                        }
                        onClick={() => closeMenu(false)}
                      >
                        <span>0{index + 1}</span>
                        {item.label}
                      </Link>
                    </div>
                  ))}
                </div>
                <p className="mobile-contact-status">
                  Inquiries, partnerships and careers
                </p>
              </nav>
            </dialog>,
            document.body,
          )
        : null}

      <noscript>
        <style>{`.menu-toggle { display: none !important; }`}</style>
        <nav className="noscript-nav" aria-label="Navigation without JavaScript">
          {navigation.map((item) => (
            <Link key={item.label} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
      </noscript>
    </header>
  );
}
