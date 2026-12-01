// Part 3, Step 5: park riskier motion behind a flag rather than deleting
// it outright, while the rest of the rebuild stabilises.
export const FLAGS = {
  // WhatIDo's hover/click/auto-roll industry word reel.
  industryReel: false,
  // A section's label/title/body/card drifting out as it leaves the
  // viewport (the old ScrollTheme exit timeline) — this was also
  // MOTION_AUDIT.md conflict B (it fought the entrance tween for
  // ownership of the same y/opacity properties on the same elements).
  sectionExitDrift: false,
} as const;
