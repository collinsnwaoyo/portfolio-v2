'use client';

import { useEffect, useRef } from 'react';
import styles from './Contact.module.css';
import { site } from '../../content/content';
import { whenNear, prefersReducedMotion, useClipPathMasks } from '../../lib/motion';

export default function Contact() {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // "Let's build." rises letter by letter — distinct from every other
  // section's line-by-line title treatment, as the page's closing beat.
  useEffect(() => {
    const el = titleRef.current;
    if (!el || prefersReducedMotion()) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;
    whenNear(el).then(({ gsap, ScrollTrigger, SplitText }) => {
      if (cancelled) return;
      const split = new SplitText(el, { type: 'chars', mask: 'chars', charsClass: 'split-char' });
      useClipPathMasks(split.chars as HTMLElement[]);
      gsap.set(split.chars, { yPercent: 100 });
      const trigger = ScrollTrigger.create({
        trigger: el,
        start: 'top 85%',
        once: true,
        onEnter: () => {
          gsap.to(split.chars, {
            yPercent: 0,
            duration: 0.7,
            stagger: 0.02,
            ease: 'power3.out',
            onComplete: () => split.revert(),
          });
        },
      });
      cleanup = () => {
        trigger.kill();
        split.revert();
      };
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <section id="contact" className={styles.section} aria-labelledby="contact-heading" data-theme="light">
      <div className="page-container">
      <h2 id="contact-heading" className={styles.title} ref={titleRef}>
        Let&rsquo;s build.
      </h2>
      <div className={styles.links}>
        <div data-anim="card">
          <p className={styles.label}>EMAIL</p>
          <a className={styles.link} href={`mailto:${site.email}`}>
            {site.email}
          </a>
        </div>
        <div data-anim="card">
          <p className={styles.label}>LINKEDIN</p>
          <a className={styles.link} href={site.linkedin}>
            {site.linkedinLabel} <span aria-hidden="true">↗</span>
          </a>
        </div>
        {site.cvHref && (
          <div data-anim="card">
            <p className={styles.label}>CV</p>
            <a className={styles.link} href={site.cvHref}>
              Download PDF <span aria-hidden="true">↓</span>
            </a>
          </div>
        )}
        {site.bookingHref && (
          <div data-anim="card">
            <p className={styles.label}>CALL</p>
            <a className={styles.link} href={site.bookingHref}>
              Book 30 minutes <span aria-hidden="true">↗</span>
            </a>
          </div>
        )}
      </div>
      <div className={styles.footer}>
        <span>© 2026 {site.name.toUpperCase()}</span>
        <span>DESIGNED AND BUILT BY ME, IN LAGOS</span>
      </div>
      </div>
    </section>
  );
}
