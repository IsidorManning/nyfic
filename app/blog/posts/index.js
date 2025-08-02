import Welcome, { meta as welcomeMeta } from './welcome.mdx';
import AiUpdate, { meta as AiUpdateMeta } from './ai-update.mdx';

export const posts = [
    { id: '1', Component: Welcome, ...welcomeMeta },
    { id: '2', Component: AiUpdate, ...AiUpdateMeta },
];