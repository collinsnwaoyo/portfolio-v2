'use client';

import { ReactNode } from 'react';
import styles from './Contact.module.css';
import { site } from '../../content/content';
import { ThemeKey } from '../../motion/state';

// "Let's build." rises char by char — distinct from every other
// section's line-by-line title treatment, as the page's closing beat.
// Owned by motion/ (revealText in motion/reveal.ts), via data-split="chars".

export default function Contact({
  externalArrow,
  downloadArrow,
}: {
  externalArrow: ReactNode;
  downloadArrow: ReactNode;
}) {
  return (
    <section id="contact" className={styles.section} aria-labelledby="contact-heading" data-theme={ThemeKey.Light}>
      <div className="page-container">
      <h2 id="contact-heading" className={styles.title} data-anim="title" data-split="chars">
        Let&rsquo;s build.
      </h2>
      <div className={styles.links}>
        <div data-anim="card">
          <p className={styles.label}>EMAIL</p>
          <a className={`${styles.link} ${styles.emailLink}`} href={`mailto:${site.email}`}>
            {site.email}
          </a>
        </div>
        <div data-anim="card">
          <p className={styles.label}>LINKEDIN</p>
          <a className={styles.link} href={site.linkedin}>
            {site.linkedinLabel} {externalArrow}
          </a>
        </div>
        {site.cvHref && (
          <div data-anim="card">
            <p className={styles.label}>CV</p>
            <a className={styles.link} href={site.cvHref} download>
              Download PDF {downloadArrow}
            </a>
          </div>
        )}
        {site.bookingHref && (
          <div data-anim="card">
            <p className={styles.label}>CALL</p>
            <a className={styles.link} href={site.bookingHref}>
              Book 30 minutes {externalArrow}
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
