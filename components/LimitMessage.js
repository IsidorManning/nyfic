"use client";
import React from 'react';
import UpgradeButton from './UpgradeButton';

const LimitMessage = ({ message, className = '' }) => (
  <span className={`inline-flex items-center gap-2 flex-wrap ${className}`}>
    <span>{message}</span>
    <UpgradeButton showBorder={false} />
  </span>
);

export default LimitMessage;