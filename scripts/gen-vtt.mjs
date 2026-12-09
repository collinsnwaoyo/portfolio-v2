// One-off generator: emits public/clips/<slug>/captions.vtt from
// content/clipCaptions.ts, so every clip's <track kind="captions"> has a
// real WebVTT file backing it. Re-run after editing clipCaptions.ts.
import { writeFileSync } from 'node:fs';
import { clips } from '../content/clipCaptions.ts';

function toVttTime(seconds) {
  const ms = Math.round(seconds * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const msRem = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(msRem).padStart(3, '0')}`;
}

for (const clip of Object.values(clips)) {
  const lines = ['WEBVTT', ''];
  clip.captions.forEach((cue, i) => {
    lines.push(String(i + 1));
    lines.push(`${toVttTime(cue.a)} --> ${toVttTime(cue.b)}`);
    lines.push(cue.text);
    lines.push('');
  });
  const path = `public/clips/${clip.slug}/captions.vtt`;
  writeFileSync(path, lines.join('\n'));
  console.log(`wrote ${path} (${clip.captions.length} cues)`);
}
