import React from 'react';
import UpgradeButton from './UpgradeButton';
import Link from 'next/link';

const Footer = () => {
  return (
    <footer className="bg-black w-full flex flex-col items-center justify-center py-20 px-6">
      <div className="flex flex-col items-center justify-center">
        {/* Vision text */}
        <p className="text-pink font-semibold text-[11px] md:text-sm max-w-3xl mx-auto px-4 leading-relaxed">
          Let all be curious and purpose will follow. NYFIC © 2025
        </p>
      </div>

      <div className="flex flex-col items-center">
        <div className="mt-8">
          <UpgradeButton />
        </div>
        <div className="mt-4 text-sm">
          <Link href="/about" className="underline text-pink">
            About Nyfic
          </Link>
          {" | "}
          <Link href="/privacy" className="underline text-pink">
            Privacy Policy
          </Link>
          {" | "}
          <Link href="/terms" className="underline text-pink">
            Terms of Service
          </Link>
        </div>

      </div>

    </footer>
  );
};

export default Footer;