"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import CustomTooltip from './CustomTooltip';

const UpgradeButton = ({
  text = 'Upgrade',
  className = '',
  showBorder = true,
}) => {
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/create-checkout-session', { method: 'POST' });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error('Failed to start checkout session', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <CustomTooltip title="Upgrade to premium!">
      <motion.button
        type="button"
        onClick={handleCheckout}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`flex items-center gap-2 px-3 py-2 rounded-md ${showBorder ? 'border border-pink' : ''} text-white hover:bg-pink hover:text-pink transition-colors duration-200 ${className}`}
        disabled={loading}
      >
        <span role="img" aria-label="upgrade">🚀</span>
        <span className="font-semibold">{loading ? 'Loading...' : text}</span>
      </motion.button>
    </CustomTooltip>
  );
};

export default UpgradeButton;