'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './ArrivalTimeline.module.css';
import type { ArrivalTimelineBlock } from '../../../../content/caseStudies';
import { prefersReducedMotion } from '../../../../motion/engine';

// The evening runs 7:15 to 8:30 and the slider counts minutes from 7:15.
// Every time and every line of copy below is the approved prototype's
// (scratch-recording/round2/round2-prototype.html); the logic is the same,
// moved from DOM writes into render.
const START = 7 * 60 + 15;
const END = 8 * 60 + 30;
const SPAN = END - START;
const PLAY_STEP_MS = 110;

const clock = (m: number) => {
  const t = START + m;
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
const at = (s: string) => {
  const [h, mm] = s.split(':').map(Number);
  return h * 60 + mm - START;
};
const SEAT = at('7:48');

type Event = [time: string, label: string];
type Screen = { state: string; sub: string };
type Kitchen = Screen & { tone: '' | 'hot' | 'ready' };

const eventsA = (peak: boolean): Event[] => [
  ['7:30', 'Table booked'],
  ['7:48', 'Guest walks in'],
  ['7:49', 'The kitchen starts guessing'],
  [peak ? '8:28' : '8:13', 'Food reaches the table'],
];

const eventsB: Event[] = [
  ['7:18', 'Order placed by voice, 30 min ahead'],
  ['7:38', 'Restaurant told the guest is 10 min away'],
  ['7:38', 'Kitchen starts cooking'],
  ['7:48', 'Guest walks in'],
  ['7:53', 'Food reaches the table'],
];

function stateA(m: number, peak: boolean): { phone: Screen; kitchen: Kitchen } {
  const served = at(peak ? '8:28' : '8:13');
  const phone: Screen =
    m < at('7:30')
      ? { state: 'Deciding where to eat', sub: '' }
      : m < SEAT
        ? { state: 'Table booked', sub: 'Nothing more to do' }
        : m < served
          ? { state: 'At the table', sub: 'Ordered once seated, now waiting' }
          : { state: 'Eating', sub: `Served at ${clock(served)}` };
  const kitchen: Kitchen =
    m < at('7:49')
      ? { state: 'No ticket for table 6', sub: 'Nothing known yet', tone: '' }
      : m < served
        ? { state: 'Table 6 just sat down', sub: 'Order comes in at the table', tone: 'hot' }
        : { state: 'Table 6 served', sub: '', tone: 'ready' };
  return { phone, kitchen };
}

function stateB(m: number): { phone: Screen; kitchen: Kitchen } {
  const phone: Screen =
    m < at('7:18')
      ? { state: 'Deciding where to eat', sub: '' }
      : m < at('7:38')
        ? { state: 'Ordered and booked', sub: 'Green curry, no nuts' }
        : m < SEAT
          ? { state: 'On the way', sub: 'Restaurant knows: 10 min out' }
          : m < at('7:53')
            ? { state: 'At the table', sub: 'Food on its way' }
            : { state: 'Eating', sub: 'Served at 7:53' };
  const kitchen: Kitchen =
    m < at('7:18')
      ? { state: 'No ticket for table 6', sub: 'Nothing known yet', tone: '' }
      : m < at('7:38')
        ? { state: 'Table 6, arriving 7:48', sub: 'Order and allergy already in', tone: '' }
        : m < at('7:53')
          ? { state: 'Table 6 cooking', sub: 'Started 10 min before arrival', tone: 'hot' }
          : { state: 'Table 6 served', sub: '', tone: 'ready' };
  return { phone, kitchen };
}

function Lane({
  id,
  title,
  sub,
  events,
  view,
  m,
  barClass,
}: {
  id: string;
  title: string;
  sub: string;
  events: Event[];
  view: { phone: Screen; kitchen: Kitchen };
  m: number;
  barClass: string;
}) {
  const served = at(events[events.length - 1][0]);
  const waited = m < SEAT ? 0 : Math.min(m, served) - SEAT;
  const status =
    m < SEAT ? (
      'Guest not seated yet'
    ) : m < served ? (
      <>
        Seated and waiting <b>{waited} min</b>
      </>
    ) : (
      <>
        Waited <b>{served - SEAT} min</b> from sitting down to eating
      </>
    );
  const kitchenClass = view.kitchen.tone
    ? `${styles.screen} ${styles.kitchen} ${styles[view.kitchen.tone]}`
    : `${styles.screen} ${styles.kitchen}`;

  return (
    <div className={styles.lane} data-lane={id}>
      <h3 className={styles.laneTitle}>
        {title} <em>{sub}</em>
      </h3>
      <div className={styles.screens}>
        <div className={`${styles.screen} ${styles.phone}`}>
          <small>Guest phone</small>
          <div className={styles.state}>{view.phone.state}</div>
          <div className={styles.sub}>{view.phone.sub}</div>
        </div>
        <div className={kitchenClass}>
          <small>Kitchen screen</small>
          <div className={styles.state}>{view.kitchen.state}</div>
          <div className={styles.sub}>{view.kitchen.sub}</div>
        </div>
      </div>
      <ul className={styles.log}>
        {events.map((e) => (
          <li key={`${e[0]}-${e[1]}`} className={at(e[0]) <= m ? styles.done : undefined}>
            <span className={styles.t}>{e[0]}</span>
            <span>{e[1]}</span>
          </li>
        ))}
      </ul>
      <div className={styles.wait}>
        {status}
        <div className={`${styles.meter} ${barClass}`} aria-hidden="true">
          <i style={{ width: `${(waited / 40) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}

export default function ArrivalTimeline({ block }: { block: ArrivalTimelineBlock }) {
  const [minute, setMinute] = useState(0);
  const [peak, setPeak] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [played, setPlayed] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setReduced(prefersReducedMotion());
  }, []);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const eA = eventsA(peak);
  const hit = [...eA, ...eventsB].find((e) => at(e[0]) === minute);
  const a = stateA(minute, peak);
  const b = stateB(minute);

  const nextMoment = [...new Set([...eA, ...eventsB].map((e) => at(e[0])))]
    .sort((x, y) => x - y)
    .find((t) => t > minute);

  function stop() {
    window.clearInterval(timer.current);
    setPlaying(false);
  }

  function onSlide(value: number) {
    stop();
    setMinute(value);
  }

  // With motion on, Play runs the evening forward a minute at a time. With
  // reduced motion it never animates: each press steps straight to the next
  // key moment, and the press after the last one starts the evening over.
  function play() {
    window.clearInterval(timer.current);
    if (reduced) {
      setMinute(nextMoment ?? 0);
      return;
    }
    setMinute(0);
    setPlaying(true);
    setPlayed(true);
    let m = 0;
    timer.current = window.setInterval(() => {
      m += 1;
      setMinute(m);
      if (m >= SPAN) stop();
    }, PLAY_STEP_MS);
  }

  const atEnd = minute >= SPAN;
  const playLabel = reduced
    ? nextMoment === undefined
      ? 'Play again'
      : 'Play the evening'
    : playing
      ? 'Playing'
      : played && atEnd
        ? 'Play again'
        : 'Play the evening';

  return (
    <div className={`page-container cg ${styles.section}`} data-cg-full={block.full || undefined}>
      {block.heading && (
        <h2 className={styles.heading} data-cg="rail">
          {block.heading}
        </h2>
      )}
      {block.body && (
        <p className={styles.body} data-cg="text">
          {block.body}
        </p>
      )}

      <div className={styles.stage} data-anim="row">
        <div className={styles.tl}>
          <div className={styles.top}>
            <div className={styles.clock}>
              <b>{clock(minute)}</b>
              <span aria-live="off">{hit ? hit[1] : ''}</span>
            </div>
            <div className={styles.seg} role="group" aria-label="How busy the night is">
              <button type="button" aria-pressed={!peak} onClick={() => setPeak(false)}>
                Quiet night
              </button>
              <button type="button" aria-pressed={peak} onClick={() => setPeak(true)}>
                Peak night
              </button>
            </div>
          </div>
          <input
            type="range"
            className={styles.range}
            min={0}
            max={SPAN}
            step={1}
            value={minute}
            onChange={(e) => onSlide(Number(e.target.value))}
            aria-label="Time of evening"
            aria-valuetext={`${clock(minute)}${hit ? `, ${hit[1]}` : ''}`}
          />
          <div className={styles.ticks} aria-hidden="true">
            <span>7:15</span>
            <span>7:30</span>
            <span>7:45</span>
            <span>8:00</span>
            <span>8:15</span>
            <span>8:30</span>
          </div>
          <div className={styles.lanes}>
            <Lane
              id="a"
              title="Booking only"
              sub="order taken at the table"
              events={eA}
              view={a}
              m={minute}
              barClass={styles.barA}
            />
            <Lane
              id="b"
              title="With Stradha"
              sub="order placed 30 min ahead"
              events={eventsB}
              view={b}
              m={minute}
              barClass={styles.barB}
            />
          </div>
          <div className={styles.controls}>
            <button type="button" className={styles.play} onClick={play} disabled={playing}>
              {playLabel}
            </button>
          </div>
        </div>
      </div>

      {block.note && <p className={styles.note}>{block.note}</p>}
    </div>
  );
}
