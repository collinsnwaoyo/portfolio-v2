import styles from './Everything.module.css';
import type { Project } from '../../content/content';
import { asset } from '../../lib/paths';

export default function DeviceCover({ project }: { project: Project }) {
  const { cover } = project;

  if (cover.variant === 'browser' && cover.image) {
    return (
      <div className={styles.coverBrowser}>
        <div className={styles.browserChrome}>
          <img
            src={asset(cover.image)}
            alt=""
            width={800}
            height={500}
            loading="lazy"
            decoding="async"
            className={styles.browserImg}
          />
        </div>
        <div className={styles.browserBase} />
      </div>
    );
  }

  if (cover.variant === 'image' && cover.image) {
    return (
      <img
        src={asset(cover.image)}
        alt=""
        width={200}
        height={200}
        loading="lazy"
        decoding="async"
        className={styles.coverImageTag}
      />
    );
  }

  if (cover.variant === 'disc') {
    return (
      <div className={styles.coverDisc}>
        <img
          src={asset('/images/objects/case.webp')}
          alt=""
          width={480}
          height={480}
          loading="lazy"
          decoding="async"
          className={styles.coverDiscCase}
        />
        <img
          src={asset('/images/discs/nestwell.webp')}
          alt=""
          width={480}
          height={480}
          loading="lazy"
          decoding="async"
          className={styles.coverDiscDisc}
        />
      </div>
    );
  }

  if (cover.variant === 'terminal') {
    return (
      <div className={styles.coverTerminal}>
        <span>$ build-log --tail</span>
        <br />
        <span className={styles.terminalLine}>{project.outcome}</span>
      </div>
    );
  }

  if (cover.variant === 'phone') {
    return (
      <div
        className={styles.coverPhoneOuter}
        style={cover.rotate ? { transform: 'rotate(-4deg)' } : undefined}
      >
        <div className={styles.coverPhoneScreen} style={{ background: cover.bg }} />
      </div>
    );
  }

  // Every tile with no real cover art ('tilted', 'text', or anything else)
  // shares one placeholder: the project name on the panel colour, never
  // bracket text — so a missing cover never reads as a debug stub.
  return (
    <div className={styles.coverPlaceholder}>
      <span className={styles.coverPlaceholderLabel}>{project.title}</span>
    </div>
  );
}
