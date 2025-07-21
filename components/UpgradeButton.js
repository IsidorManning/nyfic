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
      const { fetchWithAuth } = await import('@/lib/utils/apiUtils');
      const res = await fetchWithAuth('/api/create-checkout-session', {
        method: 'POST'
      });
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
    <motion.button
      type="button"
      onClick={handleCheckout}
      whileTap={{ scale: 0.95 }}
      className={`hover:cursor-pointer flex items-center gap-2 px-3 py-2 rounded-md ${showBorder ? 'border border-pink' : ''} text-white hover:bg-pink hover:text-pink transition-colors duration-200 ${className}`}
      disabled={loading}
    >
      <span role="img" aria-label="upgrade">🚀</span>
      <span className="font-semibold">{loading ? 'Loading...' : text}</span>
    </motion.button>
  );
};

export default UpgradeButton;