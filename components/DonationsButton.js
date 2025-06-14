"use client"

import React from 'react';
import { motion } from 'framer-motion';
import CustomTooltip from './CustomTooltip';

const DonationButton = ({
  link = 'https://donate.stripe.com/test_14A14gcioaQH3ZP3U59ws00',
  text = 'Donate',
  className = '',
  showBorder = true,
}) => {
  return (
    <CustomTooltip title="Support the project!">
      <motion.a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`flex items-center gap-2 px-3 py-2 rounded-md ${showBorder ? 'border border-pink' : ''} text-white hover:bg-pink hover:text-black transition-colors duration-200 ${className}`}
      >
        <span role="img" aria-label="donate">💖</span>
        <span className="font-semibold">{text}</span>
      </motion.a>
    </CustomTooltip>
  );
};

export default DonationButton;