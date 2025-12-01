// We use U[Update]p[patch]f[fix][notes like 'SneakPeak']
import Welcome, { meta as welcomeMeta } from './welcome.mdx';
import U1p0, { meta as U1p0Meta } from './1.0.mdx';
import P1p1, { meta as P1p1Meta } from './1.1.mdx';
import F1p0p1, { meta as F1p0p1Meta } from './1.0.1.mdx';
import F1p0p2, { meta as F1p0p2Meta } from './1.0.2.mdx';
import P1p1Release, { meta as P1p1ReleaseMeta } from './1.1-release.mdx';
import U1p1f1, { meta as U1p1f1Meta } from './1.1.1.mdx'
import U1p2Peak, { meta as U1p2PeakMeta } from './1.2-peak.mdx'
import SessionsStreakFreeze, { meta as SessionsStreakFreezeMeta } from './1.2-sessions-and-streak-freeze.mdx'
import CustomizationEra, { meta as CustomizationEraMeta } from './1.3-customization-era.mdx'

export const posts = [
  { id: '1', Component: Welcome, ...welcomeMeta },
  { id: '2', Component: U1p0, ...U1p0Meta },
  { id: '3', Component: P1p1, ...P1p1Meta },
  { id: '4', Component: F1p0p1, ...F1p0p1Meta },
  { id: '5', Component: F1p0p2, ...F1p0p2Meta },
  { id: '6', Component: P1p1Release, ...P1p1ReleaseMeta },
  { id: '7', Component: U1p1f1, ...U1p1f1Meta },
  { id: '8', Component: U1p2Peak, ...U1p2PeakMeta },
  { id: '9', Component: SessionsStreakFreeze, ...SessionsStreakFreezeMeta },
  { id: '10', Component: CustomizationEra, ...CustomizationEraMeta },
];
