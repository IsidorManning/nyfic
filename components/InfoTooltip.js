"use client";

import { IconInfoCircle } from '@tabler/icons-react';
import { useState } from 'react';

const InfoTooltip = ({ children }) => {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex text-left"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <IconInfoCircle size={16} className="text-white cursor-pointer" />
      <span
        role="tooltip"
        className={`absolute z-50 w-64 p-3 bg-black border border-theme text-xs text-white rounded-md shadow-lg transition-all duration-200 ${open ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'}`}
        style={{ top: '100%', left: '50%', transform: 'translateX(-50%)' }}
      >
        {children}
      </span>
    </span>
  );
};

export default InfoTooltip;