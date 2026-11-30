'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './Dock.module.css';
import { site } from '../../content/content';

const MENU_LINKS = [
  { href: '#work', label: 'Work' },
  { href: '#think', label: 'Think pieces' },
  ...(site.cvHref ? [{ href: site.cvHref, label: 'CV' }] : []),
  { href: '#contact', label: 'Contact' },
];

export default function Dock() {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Mobile only (see Dock.module.css): the dock starts hidden so it never
  // covers My work's heading peeking into the first screen, then slides
  // up once the visitor has actually scrolled past it. Done as a direct
  // inline style (not a class toggle) because the loader's own handover
  // (Loader.tsx finish()/handleSkip()) resets every [data-reveal]
  // element's inline transform once it's done — this effect re-asserts
  // the dock's own state right after that happens too, so whichever runs
  // last doesn't just win by accident.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    function applyState() {
      if (!nav) return;
      const isMobile = window.matchMedia('(max-width: 640px)').matches;
      if (!isMobile) {
        nav.style.transform = '';
        return;
      }
      const scrolled = window.scrollY > 120;
      nav.style.transform = scrolled ? 'translateY(0)' : 'translateY(160%)';
    }

    applyState();
    window.addEventListener('scroll', applyState, { passive: true });
    window.addEventListener('resize', applyState);
    const observer = new MutationObserver(applyState);
    observer.observe(document.documentElement, { attributeFilter: ['data-loader'] });

    return () => {
      window.removeEventListener('scroll', applyState);
      window.removeEventListener('resize', applyState);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const menu = menuRef.current;
    if (!menu) return;

    const focusable = menu.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
    focusable[0]?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab' || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      {open && (
        <div className={styles.overlay} onClick={() => setOpen(false)} aria-hidden="true" />
      )}
      <nav ref={navRef} className={styles.dock} aria-label="Site" data-reveal="dock">
        <span className={styles.identity}>
          <span className={styles.name}>{site.name}</span>
          <span className={styles.role}>{site.role.toUpperCase()}</span>
        </span>
        <button
          ref={toggleRef}
          type="button"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="site-menu"
          className={styles.toggle}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? '✕' : '☰'}
        </button>
      </nav>
      {open && (
        <div id="site-menu" ref={menuRef} role="dialog" aria-modal="true" aria-label="Site menu" className={styles.menu}>
          <ul className={styles.menuList}>
            {MENU_LINKS.map((link) => (
              <li key={link.label}>
                <a href={link.href} className={styles.menuLink} onClick={() => setOpen(false)}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
