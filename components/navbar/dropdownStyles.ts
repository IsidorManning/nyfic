"use client";

export type DropdownAlign = "left" | "center" | "right";

export const getDropdownContainerStyle = (align: DropdownAlign = "right", open = false) => {
  const positionStyles: Record<string, any> = {};
  let translateX = "0";

  if (align === "left") {
    positionStyles.left = 0;
  } else if (align === "center") {
    positionStyles.left = "50%";
    translateX = "-50%";
  } else {
    positionStyles.right = 0;
  }

  return {
    position: "absolute",
    top: "100%",
    display: "flex",
    flexDirection: "column",
    gap: "1px",
    padding: "3px 6px",
    borderRadius: "9px",
    minWidth: "8rem",
    border: "1px solid rgba(255,255,255,0.07)",
    backgroundColor: "black",
    boxShadow: "0 18px 32px rgba(0,0,0,0.35)",
    backdropFilter: "blur(6px)",
    zIndex: 60,
    opacity: open ? 1 : 0,
    pointerEvents: open ? "auto" : "none",
    transform: `translate3d(${translateX}, ${open ? "0px" : "-6px"}, 0)`,
    transition: "opacity 0.15s ease, transform 0.15s ease",
    ...positionStyles,
  } as Record<string, any>;
};
