"use client";
import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';

const UpgradeLinkButton = ({ text = 'Upgrade', className = '', showBorder = true }) => (
  <motion.span whileTap={{ scale: 0.95 }} className={`inline-block ${className}`}>
    <Link
      href="/pricing"
      className={`flex items-center gap-2 px-3 py-2 rounded-md ${showBorder ? 'border border-pink' : ''} text-white hover:bg-pink hover:text-pink transition-colors duration-200`}
    >
      <span role="img" aria-label="upgrade">🚀</span>
      <span className="font-semibold text-pink">{text}</span>
    </Link>
  </motion.span>
);

const LimitMessage = ({ message, className = '' }) => (
  <span className={`inline-flex items-center gap-2 flex-wrap ${className}`}>
    <span>{message}</span>
    <UpgradeLinkButton showBorder={false} />
  </span>
);

export default LimitMessage;