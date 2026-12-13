'use client';

import { Fragment, useEffect, useMemo, useState, type CSSProperties } from 'react';
import styles from './Specimen.module.css';
import ArrowGlyph from '../../../Icons/ArrowGlyph';
import { harbourFont, meridianHeadingFont, kestrelFont } from './fonts';
import {
  BRANDS,
  DENSITIES,
  PRIMITIVES,
  COMPONENT_TOKENS,
  chainFor,
  contrastRatio,
  describeAA,
  resolveBrand,
  type BrandMode,
  type Density,
  type Mode,
} from './tokens';

const SCREENS: { key: 'desktop' | 'tablet' | 'phone'; label: string; ratio: number }[] = [
  { key: 'desktop', label: 'Desktop', ratio: 16 / 10 },
  { key: 'tablet', label: 'Tablet', ratio: 3 / 4 },
  { key: 'phone', label: 'Phone', ratio: 9 / 19.5 },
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

type SortKey = 'name' | 'status' | 'revenue';
type SortDir = 'asc' | 'desc';

const currency = (n: number) => `£${n.toLocaleString('en-GB')}`;

type InspectTarget = { component: string; role: keyof BrandMode };

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  fillColor,
}: {
  label: string;
  options: { key: T; label: string; swatch?: string }[];
  value: T;
  onChange: (key: T) => void;
  fillColor?: (key: T) => string | undefined;
}) {
  return (
    <div className={styles.deckGroup}>
      <span className={styles.deckGroupLabel}>{label}</span>
      <div className={styles.segmented} role="radiogroup" aria-label={label}>
        {options.map((opt) => {
          const active = opt.key === value;
          const fill = fillColor?.(opt.key);
          return (
            <button
              key={opt.key}
              type="button"
              role="radio"
              aria-checked={active}
              className={active ? `${styles.segment} ${styles.segmentActive}` : styles.segment}
              style={
                fill
                  ? active
                    ? { background: fill, borderColor: fill, color: '#fff' }
                    : { color: fill, borderColor: fill }
                  : undefined
              }
              onClick={() => onChange(opt.key)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Swatch({ label, value }: { label: string; value: string }) {
  const isColor = value.startsWith('#');
  return (
    <li className={styles.readoutItem}>
      {isColor && <span className={styles.readoutSwatch} style={{ background: value }} aria-hidden="true" />}
      <span className={styles.readoutLabel}>{label}</span>
      <code className={styles.readoutValue}>{value}</code>
    </li>
  );
}

export default function SpecimenDashboard() {
  const [brandIndex, setBrandIndex] = useState(0);
  const [mode, setMode] = useState<Mode>('light');
  const [density, setDensity] = useState<Density>('comfortable');
  const [screen, setScreen] = useState<'desktop' | 'tablet' | 'phone'>('desktop');
  const [statusFilter, setStatusFilter] = useState<'All' | SpecimenStatus>('All');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'revenue', dir: 'desc' });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [inspect, setInspect] = useState<InspectTarget | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(max-width: 640px)').matches) setScreen('phone');
  }, []);

  useEffect(() => {
    if (!inspect) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setInspect(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspect]);

  const brand = BRANDS[brandIndex];
  const resolved = useMemo(() => resolveBrand(brand, mode), [brand, mode]);
  const d = DENSITIES[density];

  const textRatio = contrastRatio(resolved.primary, resolved.surface);
  const buttonRatio = contrastRatio('#FFFFFF', resolved.primaryButton);

  const brandFontFamily =
    brand.key === 'harbour' ? harbourFont.style.fontFamily : brand.key === 'kestrel' ? kestrelFont.style.fontFamily : undefined;
  const headingFontFamily = brand.key === 'meridian' ? meridianHeadingFont.style.fontFamily : brandFontFamily;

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
    setInspect({ component: 'Selected table row background', role: 'surfaceAlt' });
  }

  function toggleAll() {
    setSelected((cur) => (cur.size === sorted.length ? new Set() : new Set(sorted.map((r) => r.id))));
  }

  const ariaSort = (key: SortKey): 'ascending' | 'descending' | 'none' =>
    sort.key !== key ? 'none' : sort.dir === 'asc' ? 'ascending' : 'descending';

  const screenConf = SCREENS.find((s) => s.key === screen) ?? SCREENS[0];

  const frameVars = {
    '--sp-primary': resolved.primary,
    '--sp-primary-button': resolved.primaryButton,
    '--sp-accent': resolved.accent,
    '--sp-surface': resolved.surface,
    '--sp-surface-alt': resolved.surfaceAlt,
    '--sp-text': resolved.text,
    '--sp-neutral-text': resolved.neutralText,
    '--sp-radius': resolved.radius,
    '--sp-weight': resolved.weight,
    '--sp-space-xs': d.spaceXs,
    '--sp-space-sm': d.spaceSm,
    '--sp-space-md': d.spaceMd,
    '--sp-space-lg': d.spaceLg,
    '--sp-font-sm': d.fontSm,
    '--sp-font-md': d.fontMd,
    '--sp-font-lg': d.fontLg,
    '--sp-font-xl': d.fontXl,
    aspectRatio: screenConf.ratio,
    fontFamily: brandFontFamily,
  } as CSSProperties;

  // For a non-button element only (the header title span) — a real
  // <button> is already keyboard-activatable on Enter/Space natively,
  // so adding this too would fire setInspect twice for the same press.
  function inspectable(component: string, role: keyof BrandMode) {
    return {
      role: 'button' as const,
      tabIndex: 0,
      onClick: () => setInspect({ component, role }),
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setInspect({ component, role });
        }
      },
    };
  }

  const activeChain = inspect ? chainFor(resolved, inspect.component, inspect.role) : null;

  return (
    <div className={styles.wrap}>
      <div className={styles.deck}>
        <Segmented
          label="Brand"
          value={brand.key}
          onChange={(key) => setBrandIndex(BRANDS.findIndex((b) => b.key === key))}
          options={BRANDS.map((b) => ({ key: b.key, label: b.name }))}
          fillColor={(key) => {
            const b = BRANDS.find((x) => x.key === key)!;
            return PRIMITIVES[b.light.primary];
          }}
        />
        <Segmented
          label="Mode"
          value={mode}
          onChange={setMode}
          options={[
            { key: 'light', label: 'Light' },
            { key: 'dark', label: 'Dark' },
          ]}
        />
        <Segmented
          label="Density"
          value={density}
          onChange={setDensity}
          options={[
            { key: 'comfortable', label: 'Comfortable' },
            { key: 'compact', label: 'Compact' },
          ]}
        />
        <Segmented
          label="Screen"
          value={screen}
          onChange={setScreen}
          options={SCREENS.map((s) => ({ key: s.key, label: s.label }))}
        />
      </div>

      <ul className={styles.readoutRow} aria-label={`${brand.name}'s current semantic tokens`}>
        {COMPONENT_TOKENS.map((t, i) => {
          const c = chainFor(resolved, t.component, t.role);
          return <Swatch key={i} label={t.component} value={c.value} />;
        })}
      </ul>

      <div className={styles.badges}>
        <span className={styles.badge} data-pass={textRatio >= 4.5}>
          Text {describeAA(textRatio)}
        </span>
        <span className={styles.badge} data-pass={buttonRatio >= 4.5}>
          Button {describeAA(buttonRatio)}
        </span>
      </div>

      <div className={styles.stage}>
        <div className={styles.frame} data-screen={screen} style={frameVars}>
          <div className={styles.screen}>
            <span className={styles.sampleDataTag}>Sample data</span>

            <div className={styles.specHeader}>
              <span
                className={styles.specHeaderTitle}
                style={{ fontFamily: headingFontFamily }}
                {...inspectable('Header title text', 'primary')}
              >
                Accounts
              </span>
              <button type="button" className={styles.specHeaderBtn} onClick={() => setInspect({ component: 'Button background', role: 'primaryButton' })}>
                New report
              </button>
            </div>

            <div className={`${styles.kpiRow} ${styles.hideScrollbar}`}>
              {[
                { label: 'Total revenue', value: currency(totalRevenue) },
                { label: 'Active accounts', value: String(activeCount) },
                { label: 'Avg. deal size', value: currency(avgDeal) },
              ].map((tile) => (
                <button
                  type="button"
                  key={tile.label}
                  className={styles.kpiTile}
                  onClick={() => setInspect({ component: 'KPI tile background', role: 'surfaceAlt' })}
                >
                  <span className={styles.kpiLabel}>{tile.label}</span>
                  <span className={styles.kpiValue} style={{ fontFamily: headingFontFamily }}>
                    {tile.value}
                  </span>
                </button>
              ))}
            </div>

            <div className={`${styles.barChart} ${styles.hideScrollbar}`} role="img" aria-label="Revenue by account">
              {rows.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  className={styles.barChartCol}
                  onClick={() => setInspect({ component: 'Bar chart fill', role: 'primaryButton' })}
                >
                  <div className={styles.barChartBar} style={{ height: `${(r.revenue / maxRevenue) * 100}%` }} />
                  <span className={styles.barChartLabel}>{r.name.split(' ')[0]}</span>
                </button>
              ))}
            </div>

            <div className={styles.filterChips} role="group" aria-label="Filter by status">
              {SPECIMEN_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={styles.chip}
                  aria-pressed={statusFilter === s}
                  onClick={() => {
                    setStatusFilter(s);
                    setInspect({ component: 'Active filter chip background', role: 'primaryButton' });
                  }}
                >
                  {s}
                </button>
              ))}
            </div>

            <table className={styles.specTable} data-screen={screen}>
              <thead>
                <tr className={styles.hideScrollbar}>
                  <th scope="col">
                    <input type="checkbox" aria-label="Select all rows" checked={selected.size > 0 && selected.size === sorted.length} onChange={toggleAll} />
                  </th>
                  {(['name', 'status', 'revenue'] as SortKey[]).map((key) => (
                    <th scope="col" key={key} aria-sort={ariaSort(key)}>
                      <button
                        type="button"
                        className={styles.sortBtn}
                        onClick={() => {
                          toggleSort(key);
                          setInspect({ component: 'Table header text', role: 'neutralText' });
                        }}
                      >
                        {key === 'name' ? 'Account' : key === 'status' ? 'Status' : 'Revenue'}
                        {sort.key === key && <span aria-hidden="true">{sort.dir === 'asc' ? ' ▲' : ' ▼'}</span>}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.id} data-selected={selected.has(r.id) || undefined} onClick={() => setInspect({ component: 'Selected table row background', role: 'surfaceAlt' })}>
                    <td data-label="">
                      <input type="checkbox" aria-label={`Select ${r.name}`} checked={selected.has(r.id)} onChange={() => toggleRow(r.id)} />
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
                  Export {selected.size} rows
                </button>
              </div>
            )}
          </div>
          <div className={styles.screenFade} aria-hidden="true" />
        </div>
      </div>

      {activeChain && (
        <div className={styles.inspector} role="region" aria-label="Token inspector">
          <button type="button" className={styles.inspectorClose} onClick={() => setInspect(null)} aria-label="Close inspector">
            ×
          </button>
          <ol className={styles.inspectorChain}>
            {[
              <li key="component">{activeChain.component}</li>,
              <li key="cssVar">
                <code>{activeChain.cssVar}</code>
              </li>,
              <li key="primitiveName">
                <code>{activeChain.primitiveName}</code>
              </li>,
              <li key="value">
                <span className={styles.inspectorSwatch} style={{ background: activeChain.value }} aria-hidden="true" />
                <code>{activeChain.value}</code>
              </li>,
            ].map((link, i) => (
              <Fragment key={link.key}>
                {i > 0 && (
                  <li aria-hidden="true" className={styles.inspectorChainSep}>
                    <ArrowGlyph direction="right" />
                  </li>
                )}
                {link}
              </Fragment>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
