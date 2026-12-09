'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import styles from './Signature.module.css';
import type { ImageRef, SignatureBlock } from '../../../content/caseStudies';
import FramedImage from './FramedImage';
import { prefersReducedMotion } from '../../../motion/engine';
import { asset } from '../../../lib/paths';
import ClayMonitor from '../../MyWork/clay/ClayMonitor';
import ClayPhone from '../../MyWork/clay/ClayPhone';
import ClayCard from '../../MyWork/clay/ClayCard';

const GLANCE_DURATION_MS = 5000;
const RING_CIRCUMFERENCE = (2 * Math.PI * 18).toFixed(3); // matches Signature.module.css's own hardcoded value

function FiveSecondGlance({ image, line }: { image: ImageRef; line?: string }) {
  const rootRef = useRef<HTMLButtonElement>(null);
  const timeoutRef = useRef<number | undefined>(undefined);
  const [reduced, setReduced] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'running' | 'ended'>('idle');

  useEffect(() => {
    setReduced(prefersReducedMotion());
  }, []);

  function start() {
    window.clearTimeout(timeoutRef.current);
    setPhase('running');
    timeoutRef.current = window.setTimeout(() => setPhase('ended'), GLANCE_DURATION_MS);
  }

  useEffect(() => {
    if (reduced) {
      setPhase('ended');
      return;
    }
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          io.disconnect();
          start();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  return (
    <button
      type="button"
      ref={rootRef}
      className={styles.glance}
      onClick={reduced ? undefined : start}
      aria-label={phase === 'ended' ? 'Replay the five-second glance' : 'The five-second glance, counting down'}
    >
      <FramedImage image={image} alt="" frame="phone" />
      {!reduced && (
        <svg className={styles.glanceRing} viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="18" className={styles.glanceRingTrack} />
          <circle
            cx="20"
            cy="20"
            r="18"
            className={styles.glanceRingFill}
            data-phase={phase}
            style={
              {
                strokeDasharray: RING_CIRCUMFERENCE,
                '--glance-duration': `${GLANCE_DURATION_MS}ms`,
              } as CSSProperties
            }
          />
        </svg>
      )}
      <div className={styles.glanceOverlay} data-visible={phase === 'ended'}>
        {line && <p className={styles.glanceLine}>{line}</p>}
        {!reduced && <span className={styles.glanceReplay}>Tap to replay</span>}
      </div>
    </button>
  );
}

function MockupScreen({ image }: { image: ImageRef }) {
  return (
    <picture>
      <source srcSet={asset(image.src.replace(/\.webp$/, '.avif'))} type="image/avif" />
      <img src={asset(image.src)} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}

function MockupSystem({ screens }: { screens?: ImageRef[] }) {
  const [forward, setForward] = useState<string | null>(null);

  function toggle(key: string) {
    setForward((cur) => (cur === key ? null : key));
  }

  const items: { key: string; label: string; node: ReactNode }[] = [
    {
      key: 'monitor',
      label: 'Laptop',
      node: <ClayMonitor>{screens?.[0] && <MockupScreen image={screens[0]} />}</ClayMonitor>,
    },
    {
      key: 'phone',
      label: 'Phone',
      node: (
        <div className={styles.mockupPhoneAnchor}>
          <ClayPhone>{screens?.[1] && <MockupScreen image={screens[1]} />}</ClayPhone>
        </div>
      ),
    },
    { key: 'card', label: 'Business card', node: <ClayCard /> },
  ];

  return (
    <div className={styles.mockupGrid}>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          className={styles.mockupItem}
          data-forward={forward === item.key || undefined}
          onClick={() => toggle(item.key)}
          aria-label={`Bring the ${item.label.toLowerCase()} mockup forward`}
        >
          <div className={styles.mockupStage}>{item.node}</div>
        </button>
      ))}
    </div>
  );
}

type SpecimenBrand = { key: string; name: string; vars: Record<string, string> };

const SPECIMEN_BRANDS: SpecimenBrand[] = [
  {
    key: 'harbour',
    name: 'Harbour',
    vars: { '--sp-primary': '#1D4E89', '--sp-accent': '#F2A541', '--sp-radius': '10px', '--sp-weight': '700' },
  },
  {
    key: 'meridian',
    name: 'Meridian',
    vars: { '--sp-primary': '#1B6E62', '--sp-accent': '#D94F4F', '--sp-radius': '4px', '--sp-weight': '800' },
  },
  {
    key: 'kestrel',
    name: 'Kestrel',
    vars: { '--sp-primary': '#5B3A8E', '--sp-accent': '#2BB5A0', '--sp-radius': '20px', '--sp-weight': '600' },
  },
];

const SPECIMEN_SIZES: { key: string; label: string; ratio: number }[] = [
  { key: 'desktop', label: 'Desktop', ratio: 16 / 10 },
  { key: 'tablet', label: 'Tablet', ratio: 3 / 4 },
  { key: 'mobile', label: 'Mobile', ratio: 9 / 19.5 },
];

type SpecimenStatus = 'Active' | 'Pending' | 'Churned';
type SpecimenRow = { id: string; name: string; status: SpecimenStatus; revenue: number };

const SPECIMEN_ROWS: SpecimenRow[] = [
  { id: 'r1', name: 'Harrow & Co', status: 'Active', revenue: 18400 },
  { id: 'r2', name: 'Bellcrest', status: 'Pending', revenue: 9200 },
  { id: 'r3', name: 'Oakfield Partners', status: 'Active', revenue: 24100 },
  { id: 'r4', name: 'Driftwood Retail', status: 'Churned', revenue: 4300 },
  { id: 'r5', name: 'Northgate Supply', status: 'Active', revenue: 15600 },
];

const SPECIMEN_STATUSES: ('All' | SpecimenStatus)[] = ['All', 'Active', 'Pending', 'Churned'];

const currency = (n: number) => `£${n.toLocaleString('en-GB')}`;

type SortKey = 'name' | 'status' | 'revenue';
type SortDir = 'asc' | 'desc';

function Specimen() {
  const [brand, setBrand] = useState(0);
  const [size, setSize] = useState(0);
  const [statusFilter, setStatusFilter] = useState<'All' | SpecimenStatus>('All');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'revenue', dir: 'desc' });
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(max-width: 640px)').matches) {
      setSize(SPECIMEN_SIZES.findIndex((s) => s.key === 'mobile'));
    }
  }, []);

  const brandConf = SPECIMEN_BRANDS[brand];
  const sizeConf = SPECIMEN_SIZES[size];

  const rows = SPECIMEN_ROWS.filter((r) => statusFilter === 'All' || r.status === statusFilter);
  const sorted = [...rows].sort((a, b) => {
    const mul = sort.dir === 'asc' ? 1 : -1;
    if (sort.key === 'revenue') return (a.revenue - b.revenue) * mul;
    return a[sort.key].localeCompare(b[sort.key]) * mul;
  });

  const totalRevenue = rows.reduce((sum, r) => sum + r.revenue, 0);
  const activeCount = rows.filter((r) => r.status === 'Active').length;
  const avgDeal = rows.length ? Math.round(totalRevenue / rows.length) : 0;
  const maxRevenue = Math.max(...SPECIMEN_ROWS.map((r) => r.revenue));

  function toggleSort(key: SortKey) {
    setSort((cur) => (cur.key === key ? { key, dir: cur.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  }

  function toggleRow(id: string) {
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((cur) => (cur.size === sorted.length ? new Set() : new Set(sorted.map((r) => r.id))));
  }

  const ariaSort = (key: SortKey): 'ascending' | 'descending' | 'none' =>
    sort.key !== key ? 'none' : sort.dir === 'asc' ? 'ascending' : 'descending';

  return (
    <div className={styles.specimenWrap}>
      <div className={styles.switches} role="group" aria-label="Brand">
        {SPECIMEN_BRANDS.map((b, i) => (
          <button
            key={b.key}
            type="button"
            className={brand === i ? `${styles.switchBtn} ${styles.switchBtnActive}` : styles.switchBtn}
            aria-pressed={brand === i}
            style={brand === i ? undefined : { borderColor: b.vars['--sp-primary'], color: b.vars['--sp-primary'] }}
            onClick={() => setBrand(i)}
          >
            {b.name}
          </button>
        ))}
      </div>
      <div className={styles.switches} role="group" aria-label="Screen size">
        {SPECIMEN_SIZES.map((s, i) => (
          <button
            key={s.key}
            type="button"
            className={size === i ? `${styles.switchBtn} ${styles.switchBtnActive}` : styles.switchBtn}
            aria-pressed={size === i}
            onClick={() => setSize(i)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <ul className={styles.tokenReadout} aria-label={`${brandConf.name}'s live token values`}>
        {Object.entries(brandConf.vars).map(([token, value]) => (
          <li key={token}>
            <code>{token}</code>: <code>{value}</code>
          </li>
        ))}
      </ul>

      <div className={styles.specimenStage}>
        <div
          className={styles.specimenFrame}
          data-size={sizeConf.key}
          style={{ ...brandConf.vars, aspectRatio: sizeConf.ratio } as CSSProperties}
        >
          <div className={styles.specimenScreen}>
            <span className={styles.sampleDataTag}>Sample data</span>

            <div className={styles.specHeader}>
              <span className={styles.specHeaderTitle}>Accounts</span>
              <button type="button" className={styles.specHeaderBtn}>
                New report
              </button>
            </div>

            <div className={styles.kpiRow}>
              <div className={styles.kpiTile}>
                <span className={styles.kpiLabel}>Total revenue</span>
                <span className={styles.kpiValue}>{currency(totalRevenue)}</span>
              </div>
              <div className={styles.kpiTile}>
                <span className={styles.kpiLabel}>Active accounts</span>
                <span className={styles.kpiValue}>{activeCount}</span>
              </div>
              <div className={styles.kpiTile}>
                <span className={styles.kpiLabel}>Avg. deal size</span>
                <span className={styles.kpiValue}>{currency(avgDeal)}</span>
              </div>
            </div>

            <div className={styles.barChart} role="img" aria-label="Revenue by account">
              {rows.map((r) => (
                <div key={r.id} className={styles.barChartCol}>
                  <div className={styles.barChartBar} style={{ height: `${(r.revenue / maxRevenue) * 100}%` }} />
                  <span className={styles.barChartLabel}>{r.name.split(' ')[0]}</span>
                </div>
              ))}
            </div>

            <div className={styles.filterChips} role="group" aria-label="Filter by status">
              {SPECIMEN_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={styles.chip}
                  aria-pressed={statusFilter === s}
                  onClick={() => setStatusFilter(s)}
                >
                  {s}
                </button>
              ))}
            </div>

            <table className={styles.specTable} data-size={sizeConf.key}>
              <thead>
                <tr>
                  <th scope="col">
                    <input
                      type="checkbox"
                      aria-label="Select all rows"
                      checked={selected.size > 0 && selected.size === sorted.length}
                      onChange={toggleAll}
                    />
                  </th>
                  {(['name', 'status', 'revenue'] as SortKey[]).map((key) => (
                    <th scope="col" key={key} aria-sort={ariaSort(key)}>
                      <button type="button" className={styles.sortBtn} onClick={() => toggleSort(key)}>
                        {key === 'name' ? 'Account' : key === 'status' ? 'Status' : 'Revenue'}
                        {sort.key === key && <span aria-hidden="true">{sort.dir === 'asc' ? ' ▲' : ' ▼'}</span>}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.id} data-selected={selected.has(r.id) || undefined}>
                    <td data-label="">
                      <input
                        type="checkbox"
                        aria-label={`Select ${r.name}`}
                        checked={selected.has(r.id)}
                        onChange={() => toggleRow(r.id)}
                      />
                    </td>
                    <td data-label="Account">{r.name}</td>
                    <td data-label="Status">
                      <span className={styles.statusPill} data-status={r.status}>
                        {r.status}
                      </span>
                    </td>
                    <td data-label="Revenue">{currency(r.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {selected.size > 0 && (
              <div className={styles.exportBar}>
                <span>{selected.size} selected</span>
                <button type="button" className={styles.specHeaderBtn} onClick={() => setSelected(new Set())}>
                  Export selected
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StructureDiagram({ steps }: { steps: { heading: string; body: string }[] }) {
  const [active, setActive] = useState(0);
  return (
    <div className={styles.layers} role="group" aria-label="Design system layers">
      {steps.map((step, i) => (
        <button
          key={step.heading}
          type="button"
          className={active === i ? `${styles.layer} ${styles.layerActive}` : styles.layer}
          onClick={() => setActive(i)}
        >
          <span className={styles.layerHeading}>{step.heading}</span>
          <span className={styles.layerBody}>{step.body}</span>
        </button>
      ))}
    </div>
  );
}

export default function Signature({ block }: { block: SignatureBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      {block.heading && <h2 className={styles.heading}>{block.heading}</h2>}
      {block.body && <p className={styles.body}>{block.body}</p>}

      {block.kind === 'questionReveal' && block.items && (
        <div className={styles.answerList} data-anim="row">
          {block.items.map((item, i) => (
            <p key={i} className={styles.answer}>
              {item}
            </p>
          ))}
        </div>
      )}

      {block.kind === 'threeAudience' && block.items && (
        <div className={styles.answerList} data-anim="row">
          {block.items.map((item, i) => (
            <p key={i} className={styles.answer}>
              {item}
            </p>
          ))}
        </div>
      )}

      {block.kind === 'fiveSecondGlance' && block.image && <FiveSecondGlance image={block.image} line={block.caption} />}

      {block.kind === 'mockupSystem' && <MockupSystem screens={block.screens} />}

      {block.kind === 'voiceSequence' && block.steps && (
        <div className={styles.voiceSequence}>
          {block.steps.map((step) => (
            <div key={step.heading} className={styles.voiceStep}>
              {step.screenImage && (
                <div className={styles.voiceScreen} data-anim="row">
                  <FramedImage image={step.screenImage} alt={step.heading} frame={block.frame} />
                </div>
              )}
              <p className={styles.answer}>
                <strong>{step.heading}</strong> {step.body}
              </p>
            </div>
          ))}
        </div>
      )}

      {block.kind === 'structureDiagram' && block.steps && <StructureDiagram steps={block.steps} />}

      {block.kind === 'specimen' && <Specimen />}

      {block.kind !== 'fiveSecondGlance' && block.caption && <p className={styles.caption}>{block.caption}</p>}
    </div>
  );
}
