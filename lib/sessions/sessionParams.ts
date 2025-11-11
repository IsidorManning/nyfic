// Centralized parsing and link building for /sessions query params
export type SessionParams = {
  // minutes in URL; converted to seconds internally by pages/components
  durationMin?: number;
  topicId?: string;
  topicName?: string;
  notes?: string;
  autostart?: boolean;
  from?: string;
};

export const parseSessionParams = (search: string | URLSearchParams): SessionParams => {
  const params = typeof search === 'string' ? new URLSearchParams(search) : search;
  const out: SessionParams = {};

  const durationStr = params.get('duration');
  if (durationStr) {
    const n = Number(durationStr);
    if (Number.isFinite(n) && n > 0) out.durationMin = Math.floor(n);
  }

  const topicId = params.get('topicId');
  if (topicId) out.topicId = topicId;

  const topicName = params.get('topicName');
  if (topicName) out.topicName = topicName;

  const notes = params.get('notes');
  if (notes) out.notes = notes;

  const autostart = params.get('autostart');
  if (autostart === '1' || autostart === 'true') out.autostart = true;
  else out.autostart = false;

  const from = params.get('from');
  if (from) out.from = from;

  return out;
};

export type BuildLinkOptions = {
  durationSec?: number | null; // seconds; will be converted to minutes in URL
  topicId?: string | null;
  topicName?: string | null;
  notes?: string | null;
  autostart?: boolean | null;
  from?: string | null;
};

export const buildSessionLink = (opts: BuildLinkOptions = {}): string => {
  const qs = new URLSearchParams();
  if (opts.durationSec && Number.isFinite(opts.durationSec) && (opts.durationSec as number) > 0) {
    const min = Math.max(1, Math.round((opts.durationSec as number) / 60));
    qs.set('duration', String(min));
  }
  if (opts.topicId) qs.set('topicId', String(opts.topicId));
  if (!opts.topicId && opts.topicName) qs.set('topicName', String(opts.topicName));
  if (opts.notes) qs.set('notes', String(opts.notes));
  if (opts.autostart) qs.set('autostart', '1');
  if (opts.from) qs.set('from', String(opts.from));
  const query = qs.toString();
  return query ? `/sessions?${query}` : '/sessions';
};

