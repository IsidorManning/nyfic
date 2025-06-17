import React from 'react';
import DonationButton from './DonationsButton';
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

      {/* Vision text */}
      <div className=" w-full text-center">
        <p className="text-pink text-lg md:text-xl font-light tracking-wide max-w-3xl mx-auto px-4 leading-relaxed">
          I study physics, computer science, and mathematics, and I&apos;ve built this tool to help you track you learning. 
          True learning is about understanding the beautiful patterns of our world. Be curious.
        </p>
      </div>
      
      <div className="mt-8">
        <DonationButton />
      </div>

      <div className="mt-4 text-sm">
        <Link href="/privacy" className="underline text-pink">
          Privacy Policy &amp; Terms
        </Link>
      </div>

    </footer>
  );
};

export default Footer;