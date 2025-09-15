"use client";
import React from 'react';
import { CustomButton } from './ui';

const UpgradeButton = ({
  text = 'Upgrade',
  className = '',
  showBorder = true,
}) => (
  <CustomButton
    href='/pricing'
    className={`hover:cursor-pointer flex items-center gap-2 px-3 py-2 rounded-md ${showBorder ? 'border border-pink' : ''} text-pink hover:bg-pink hover:text-pink transition-colors duration-200 ${className}`}
  >
    <span role="img" aria-label="upgrade">🚀</span>
    <span className="font-semibold">{text}</span>
  </CustomButton>
);

export default UpgradeButton;