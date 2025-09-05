"use client";

import React from 'react';

/**
 * TimerBackground component renders either an image or a video as the
 * background for the study session. The media is positioned absolutely to
 * fill the container while maintaining aspect ratio with object-cover.
 *
 * @param {Object} props
 * @param {"image"|"video"} props.type - The type of media to render
 * @param {string} props.src - The source URL of the media
 */
const TimerBackground = ({ type = "image", src }) => {
  if (!src) return null;

  const className = "absolute inset-0 w-full h-full object-cover z-[-1] pointer-events-none z-[1]";

  return type === "video" ? (
    <video src={src} className={className} autoPlay loop muted playsInline />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="Timer background" className={className} />
  );
};

export default TimerBackground;