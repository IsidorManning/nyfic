import React from 'react';

const NewPing = ({ className = '' }) => (
  <span className={`absolute top-1 right-1 flex h-2 w-2 z-[10] ${className}`}>
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink opacity-75"></span>
    <span className="relative inline-flex rounded-full h-2 w-2 bg-pink"></span>
  </span>
);

export default NewPing;