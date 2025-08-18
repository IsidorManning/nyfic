import Welcome, { meta as welcomeMeta } from './welcome.mdx';
import AiUpdate, { meta as AiUpdateMeta } from './ai-update.mdx';
import Update110, { meta as Update110Meta } from './1.10.mdx';
import Hotfixpre110, { meta as Hotfixpre110Meta } from './hotfixpre1.10.mdx';


export const posts = [
  { id: '1', Component: Welcome, ...welcomeMeta },
  { id: '2', Component: AiUpdate, ...AiUpdateMeta },
  { id: '3', Component: Update110, ...Update110Meta },
  { id: '4', Component: Hotfixpre110, ...Hotfixpre110Meta },
];