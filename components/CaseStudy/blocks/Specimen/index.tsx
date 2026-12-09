'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';

// code-split: SpecimenDashboard (and its three self-hosted brand fonts,
// see fonts.ts) live in their own chunk, fetched only once this gate
// below actually renders it — never as part of the shared case-study
// page bundle every other case study also loads.
const SpecimenDashboard = dynamic(() => import('./SpecimenDashboard'), { ssr: false });

export default function Specimen() {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '200px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return <div ref={ref}>{visible && <SpecimenDashboard />}</div>;
}
