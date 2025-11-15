"use client";
import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { IconUserCircle, IconSettings, IconLogout } from "@tabler/icons-react";
import { CustomSpeedDial } from "@/components/ui";
import {
  dropdownActionButtonSx,
  dropdownActionsOpenSx,
  getDropdownContainerSx,
  getDropdownFabSx,
} from "./dropdownStyles";

export default function UserMenu({
  getAvatarUrl,
  handleSignOut,
}: {
  getAvatarUrl: () => string | null;
  handleSignOut: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const avatarUrl = getAvatarUrl();

  const trigger = avatarUrl ? (
    <Image
      src={avatarUrl}
      alt="Account"
      width={28}
      height={28}
      className="rounded-full object-cover transition-transform duration-200 hover:scale-105"
    />
  ) : (
    <IconUserCircle
      className="h-7 w-7 text-white transition-transform duration-200 hover:scale-105"
      stroke={1.5}
    />
  );

  const items = [
    { name: "Settings", href: "/settings", icon: IconSettings },
    { name: "Sign out", icon: IconLogout, onClick: handleSignOut },
  ];

  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <CustomSpeedDial
        ariaLabel="User menu"
        direction="down"
        open={open}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        useCustomTooltip
        triggerIcon={
          <div className="flex items-center justify-center">
            {trigger}
          </div>
        }
        FabProps={{
          disableRipple: true,
          sx: getDropdownFabSx("#fff"),
        }}
        sx={{
          '& .MuiSpeedDial-fab': {
            width: "auto",
            height: "auto",
            minHeight: "auto",
          },
          '& .MuiSpeedDial-actions': getDropdownContainerSx("right", 16),
          '& .MuiSpeedDial-actions:not(.MuiSpeedDial-actionsClosed)': dropdownActionsOpenSx,
          '& .MuiSpeedDialAction-root': {
            width: "100%",
            margin: 0,
          },
          '& .MuiSpeedDialAction-fab': dropdownActionButtonSx,
        }}
        actions={items.map((item) => {
          const Icon = item.icon;
          return {
            label: item.name,
            tooltipContent: item.name,
            tooltipPlacement: "left" as const,
            icon: (
              <div className="flex w-full items-center gap-1.5 text-xs">
                <Icon className="h-[14px] w-[14px]" stroke={1.35} />
                <span className="truncate">{item.name}</span>
              </div>
            ),
            onClick: () => {
              if (item.onClick) {
                item.onClick();
              } else if (item.href) {
                router.push(item.href);
              }
              setOpen(false);
            },
          };
        })}
      />
    </div>
  );
}
