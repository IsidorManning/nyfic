"use client";

export type DropdownAlign = "left" | "center" | "right";

export const getDropdownContainerSx = (align: DropdownAlign = "right", offset = 26) => {
  const alignmentStyles =
    align === "left"
      ? { left: 0 }
      : align === "center"
        ? { left: "50%", "--nav-speed-dial-x": "-50%" }
        : { right: 0 };

  return {
    position: "absolute",
    top: `calc(100% + ${offset}px)`,
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    padding: "4px",
    borderRadius: "9px",
    minWidth: "8rem",
    border: "1px solid rgba(255,255,255,0.07)",
    backgroundColor: "rgba(6,6,6,0.96)",
    boxShadow: "0 18px 32px rgba(0,0,0,0.35)",
    backdropFilter: "blur(6px)",
    opacity: 0,
    pointerEvents: "none",
    "--nav-speed-dial-x": "0",
    "--nav-speed-dial-y": "-18px",
    transform: "translate3d(var(--nav-speed-dial-x), var(--nav-speed-dial-y), 0)",
    transition: "opacity 0.18s ease, transform 0.18s ease",
    ...alignmentStyles,
  } as Record<string, any>;
};

export const dropdownActionsOpenSx = {
  opacity: 1,
  pointerEvents: "auto",
  "--nav-speed-dial-y": "0",
} as const;

export const dropdownActionButtonSx = {
  width: "100%",
  justifyContent: "flex-start",
  alignItems: "center",
  textTransform: "none" as const,
  backgroundColor: "transparent",
  borderRadius: "7px",
  color: "#e8e8e8",
  boxShadow: "none",
  minHeight: 0,
  height: "auto",
  px: 0.75,
  py: 0.5,
  "&:hover": {
    backgroundColor: "transparent",
    color: "#fff",
  },
} as const;

export const getDropdownFabSx = (color = "#e5e5e5") =>
  ({
    bgcolor: "transparent",
    border: "none",
    boxShadow: "none",
    color,
    p: 0,
    width: "auto",
    height: "auto",
    minHeight: "auto",
    "&:hover": {
      bgcolor: "transparent",
      color: "#fff",
    },
  }) as Record<string, any>;
