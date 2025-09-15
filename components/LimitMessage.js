"use client";
import React from 'react';
import UpgradeButton from './UpgradeButton';

const LimitMessage = ({ message, className = '', buttonText = 'Upgrade' }) => (
  <span className={`inline-flex items-center gap-2 flex-wrap ${className}`}>
    <span>{message}</span>
    <UpgradeButton text={buttonText} showBorder={false} />
  </span>
);

export default LimitMessage;