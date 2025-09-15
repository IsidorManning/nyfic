"use client";
import { IconSparkles, IconAlertSquareRounded } from '@tabler/icons-react';
import UpgradeButton from './UpgradeButton';

export default function PushNotification({ text, onClick, icon = "sparkles", openText = true, upgradeButton = false }) {
  let ChosenIcon;
  switch (icon) {
    case "sparkles":
      ChosenIcon = IconSparkles
      break;
    default:
      ChosenIcon = IconAlertSquareRounded;
  }

  return (
    <div
      onClick={onClick}
      className="flex items-center justify-between w-full mb-4 cursor-pointer rounded-md border border-pink bg-black-2 p-4 text-white hover:bg-black-3"
    >
      <div className="flex items-center">
        <ChosenIcon fontSize="small" className="mr-2 text-pink" />
        <span>{text}</span>
        {upgradeButton && (
          <UpgradeButton text='Upgrade' className=' !border-none' />
        )}
      </div>

      {openText && (
        <span className="text-pink text-sm">Open</span>
      )}
    </div>
  )
};