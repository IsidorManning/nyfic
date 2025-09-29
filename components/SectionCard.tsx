"use client";
import React from "react";

type Props = {
  title?: string;
  children: React.ReactNode;
  className?: string;
};

export default function SectionCard({ title, children, className = "" }: Props) {
  return (
    <section className={`rounded-2xl border border-[#2a2a2a] bg-neutral-900/40 p-5 md:p-6 flex flex-col gap-4 ${className}`}>
      {title ? (
        <h3 className="text-lg font-semibold text-white/90">{title}</h3>
      ) : null}
      {children}
    </section>
  );
}

