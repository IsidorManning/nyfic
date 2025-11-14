"use client";
import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { IconUserCircle, IconSettings, IconLogout } from "@tabler/icons-react";
import { CustomSpeedDial } from "@/components/ui";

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
          sx: {
            bgcolor: "transparent",
            border: "none",
            boxShadow: "none",
            p: 0,
            minHeight: "auto",
            width: "auto",
            height: "auto",
          },
        }}
        sx={{
          '& .MuiSpeedDial-fab': {
            width: "auto",
            height: "auto",
            minHeight: "auto",
          },
          '& .MuiSpeedDial-actions': {
            position: "absolute",
            right: 0,
            top: "calc(100% + 6px)",
            display: "flex",
            flexDirection: "column",
            gap: 0,
            padding: "3px",
            borderRadius: "9px",
            border: "1px solid rgba(255,255,255,0.08)",
            backgroundColor: "rgba(5,5,5,0.96)",
            boxShadow: "0 25px 45px rgba(0,0,0,0.45)",
            minWidth: "9rem",
            opacity: 0,
            transform: "translateY(-6px)",
            pointerEvents: "none",
            transition: "opacity 0.18s ease, transform 0.18s ease",
          },
          '& .MuiSpeedDial-actions:not(.MuiSpeedDial-actionsClosed)': {
            opacity: 1,
            transform: "translateY(0)",
            pointerEvents: "auto",
          },
          '& .MuiSpeedDialAction-root': {
            width: "100%",
            margin: 0,
          },
          '& .MuiSpeedDialAction-fab': {
            width: "100%",
            justifyContent: "flex-start",
            textTransform: "none",
            backgroundColor: "transparent",
            borderRadius: "7px",
            color: "#e5e5e5",
            boxShadow: "none",
            px: 0.75,
            py: 0.4,
            '&:hover': {
              backgroundColor: "rgba(255,255,255,0.08)",
              color: "#fff",
            },
          },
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
