"use client";

import { IconMedal } from '@tabler/icons-react';
import { useMemo, useState } from 'react';

const BADGE_DEFINITIONS = {
  early_supporter: {
    id: 'early_supporter',
    label: 'Early Status',
    description:
      'For the champions who helped shape Nyfic from day one—through thoughtful feedback, early support, or by being among the first to invest in the vision. Early Status unlocks sneak peeks, priority feedback loops, and direct access to personalized help as we grow.',
    icon: IconMedal,
  },
};

const extractBadgeKeys = (user) => {
  if (!user) return [];

  const metadata = user.user_metadata || {};
  const keys = new Set();

  if (Array.isArray(metadata.badges)) {
    metadata.badges
      .filter((key) => typeof key === 'string' && key.trim().length > 0)
      .forEach((key) => keys.add(key));
  }

  if (metadata.early_supporter || metadata.early_status || metadata.early_user) {
    keys.add('early_supporter');
  }

  return Array.from(keys);
};

const BadgeWithTooltip = ({ badge }) => {
  const [open, setOpen] = useState(false);
  const BadgeIcon = badge.icon;

  const handleToggle = () => setOpen((current) => !current);
  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  return (
    <div className="relative" onMouseLeave={handleClose}>
      <button
        type="button"
        className="flex items-center gap-2 rounded-full border border-theme bg-black px-3 py-1.5 text-white shadow-sm transition-colors duration-200 hover:border-pink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink"
        onMouseEnter={handleOpen}
        onFocus={handleOpen}
        onBlur={handleClose}
        onClick={handleToggle}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            handleClose();
          }
        }}
        aria-label={`${badge.label} badge details`}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <BadgeIcon size={18} className="text-pink" />
        <span className="text-sm font-medium leading-none">{badge.label}</span>
      </button>
      <div
        role="tooltip"
        className={`absolute z-50 w-64 rounded-md border border-theme bg-black p-3 text-left text-xs text-white shadow-lg transition-all duration-200 ${open ? 'opacity-100 translate-y-0' : 'pointer-events-none opacity-0 -translate-y-2'}`}
        style={{ top: 'calc(100% + 0.5rem)', left: '50%', transform: 'translateX(-50%)' }}
        onMouseEnter={handleOpen}
      >
        <p className="text-sm font-semibold text-white">{badge.label}</p>
        <p className="mt-1 leading-relaxed text-white/80">{badge.description}</p>
      </div>
    </div>
  );
};

const UserBadges = ({ user, className = '' }) => {
  const badges = useMemo(
    () =>
      extractBadgeKeys(user)
        .map((key) => BADGE_DEFINITIONS[key])
        .filter(Boolean),
    [user]
  );

  if (!badges.length) {
    return null;
  }

  return (
    <div className={`flex w-full flex-wrap items-center gap-3 md:w-auto ${className}`}>
      {badges.map((badge) => (
        <BadgeWithTooltip key={badge.id} badge={badge} />
      ))}
    </div>
  );
};

export default UserBadges;
