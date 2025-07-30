import React from 'react';
import DonationButton from './DonationsButton';
import UpgradeButton from './UpgradeButton';
import Link from 'next/link';

const Footer = () => {
  return (
    <footer className="relative bg-black w-full h-screen flex flex-col items-center justify-center overflow-hidden">

      {/* Large STYDIS text */}
      <div className="flex inset-0 flex w-screen flex-col md:flex-row items-center justify-center">
        <h1 className="text-[20vw] tracking-widest font-black text-pink select-none">
          NYFIC
        </h1>
        <div className="mr-2 text-white text-sm">
          © 2025 NYFIC.
        </div>
      </div>


      <div className='flex flex-row items-center justify-center mt-20 xl:mt-40 px-20'>

        <div className='w-[40%] justify-up items-up flex flex-col'>
          <div className="mt-8">
            <UpgradeButton />
          </div>
          <div className="mt-4 text-sm">
            <Link href="/privacy" className="underline text-pink">
              Privacy Policy
            </Link>
            {" | "}
            <Link href="/terms" className="underline text-pink">
              Terms of Service
            </Link>
          </div>

        </div>
        {/* Vision text */}
        <div className=" w-full text-center">
          <p className="text-pink text-left text-sm md:text-lg font-light tracking-wide max-w-3xl mx-auto px-4 leading-relaxed">
            True learning is about understanding the beautiful patterns of our world. Be curious.
          </p>
        </div>
      </div>


    </footer>
  );
};

export default Footer;