import Welcome, { meta as welcomeMeta } from './welcome.mdx';
import U1p0, { meta as U1p0Meta } from './1.0.mdx';
import P1p1, { meta as P1p1Meta } from './1.1.mdx';
import F1p0p1, { meta as F1p0p1Meta } from './1.0.1.mdx';
import F1p0p2, { meta as F1p0p2Meta } from './1.0.2.mdx';
import P1p1Release, { meta as P1p1ReleaseMeta } from './1.1-release.mdx';

export const posts = [
  { id: '1', Component: Welcome, ...welcomeMeta },
  { id: '2', Component: U1p0, ...U1p0Meta },
  { id: '3', Component: P1p1, ...P1p1Meta },
  { id: '4', Component: F1p0p1, ...F1p0p1Meta },
  { id: '5', Component: F1p0p2, ...F1p0p2Meta },
  { id: '6', Component: P1p1Release, ...P1p1ReleaseMeta },
];