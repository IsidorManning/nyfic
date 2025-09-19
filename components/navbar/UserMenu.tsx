"use client";
import React from "react";
import Image from "next/image";
import { IconUserCircle, IconSettings, IconLogout } from "@tabler/icons-react";
import NavbarDropdown from "./NavbarDropdown";

export default function UserMenu({
  getAvatarUrl,
  handleSignOut,
}: {
  getAvatarUrl: () => string | null;
  handleSignOut: () => void;
}) {
  const avatarUrl = getAvatarUrl();

  const trigger = avatarUrl ? (
    <Image
      src={avatarUrl}
      alt="Account"
      width={28}
      height={28}
      className="rounded-full object-cover transition-transform duration-200 group-hover:scale-105"
    />
  ) : (
    <IconUserCircle
      className="h-7 w-7 text-white transition-transform duration-200 group-hover:scale-105"
      stroke={1.5}
    />
  );

  const items = [
    { name: "Settings", href: "/settings", icon: IconSettings },
    { name: "Sign out", icon: IconLogout, onClick: handleSignOut },
  ];

  return (
    <NavbarDropdown
      trigger={trigger}     // show avatar or user icon
      items={items}
      align="right"
    />
  );
}
