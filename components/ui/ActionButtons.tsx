"use client";

import { ReactNode, useMemo, useRef, useState } from "react";
import type { ButtonProps } from "@mui/material/Button";
import { alpha, type Theme } from "@mui/material/styles";
import { IconPlayerPlay, IconEdit, IconTrash } from "@tabler/icons-react";

import CustomTooltip from "@/components/CustomTooltip";
import ConfirmDialog from "@/components/ConfirmDialog";
import CustomButton from "./CustomButton";
import { mergeSx } from "./utils";

export interface ActionIconButtonProps extends Omit<ButtonProps, "color"> {
  label: string;
  icon: ReactNode;
  color?: string;
  tooltip?: ReactNode | false;
  showLabel?: boolean;
  highlight?: boolean;
  bordered?: boolean;
}

type StyleOptions = {
  color: string;
  showLabel: boolean;
  highlight: boolean;
  disabled?: boolean;
  bordered: boolean;
};

const circleButtonStyles = ({
  color,
  showLabel,
  highlight,
  disabled,
  bordered,
}: StyleOptions) => (theme: Theme) => {
  const resolvedColor = color || theme.palette.primary.main;
  const accent = alpha(resolvedColor, 0.45);
  const borderColor = bordered ? alpha("#FFFFFF", 0.18) : "transparent";
  const hoverBorder = bordered ? accent : "transparent";
  const iconOnly = !showLabel;

  return {
    minWidth: iconOnly ? 36 : 44,
    width: iconOnly ? 36 : "auto",
    height: 36,
    borderRadius: 999,
    border: `1px solid ${borderColor}`,
    padding: iconOnly ? 0 : theme.spacing(0, 1.5),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: showLabel ? theme.spacing(1) : 0,
    color: disabled ? alpha(resolvedColor, 0.35) : resolvedColor,
    backgroundColor: highlight ? alpha(resolvedColor, 0.12) : "transparent",
    opacity: disabled ? 0.5 : 1,
    transition: "all 160ms ease",
    boxShadow: highlight ? `0 0 16px ${alpha(resolvedColor, 0.25)}` : "none",
    "& .MuiButton-startIcon, & .MuiButton-endIcon": {
      margin: 0,
    },
    "&&": {
      minWidth: iconOnly ? 36 : 44,
      width: iconOnly ? 36 : "auto",
      height: 36,
      padding: iconOnly ? 0 : theme.spacing(0, 1.5),
    },
    "&:hover": {
      backgroundColor: disabled ? "transparent" : alpha(resolvedColor, bordered ? 0.08 : 0.04),
      border: `1px solid ${disabled ? borderColor : hoverBorder}`,
      color: disabled ? alpha(resolvedColor, 0.35) : resolvedColor,
      transform: disabled ? "none" : "translateY(-1px)",
    },
    "&:active": {
      backgroundColor: disabled ? "transparent" : alpha(resolvedColor, bordered ? 0.14 : 0.08),
      border: `1px solid ${disabled ? borderColor : hoverBorder}`,
      transform: disabled ? "none" : "translateY(0)",
    },
    "& .ActionButton-label": {
      fontSize: 13,
      fontWeight: 600,
      color: "currentColor",
      lineHeight: 1.2,
    },
  };
};

const ActionIconButton = ({
  label,
  icon,
  color = "#E5E7EB",
  tooltip,
  showLabel = false,
  highlight = false,
  bordered = true,
  disabled = false,
  sx,
  ...props
}: ActionIconButtonProps) => {
  const styles = useMemo(
    () => circleButtonStyles({ color, showLabel, highlight, disabled: Boolean(disabled), bordered }),
    [bordered, color, disabled, highlight, showLabel],
  );

  const button = (
    <CustomButton
      variant="text"
      color="inherit"
      aria-label={label}
      disabled={Boolean(disabled)}
      {...props}
      sx={mergeSx(styles, sx)}
    >
      <span
        style={{
          color: disabled ? alpha(color, 0.35) : color,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </span>
      {showLabel ? <span className="ActionButton-label">{label}</span> : null}
    </CustomButton>
  );

  if (tooltip === false) {
    return button;
  }

  return (
    <CustomTooltip content={tooltip ?? label} placement="top">
      {button}
    </CustomTooltip>
  );
};

type SpecializedActionButtonProps = Omit<ActionIconButtonProps, "label" | "icon" | "color"> & {
  label?: string;
  iconSize?: number;
  tooltip?: ReactNode | false;
};

export const StartActionButton = ({
  label = "Start",
  iconSize = 16,
  tooltip,
  bordered = false,
  ...props
}: SpecializedActionButtonProps) => (
  <ActionIconButton
    label={label}
    icon={<IconPlayerPlay size={iconSize} stroke={1.5} />}
    color="#34D399"
    tooltip={tooltip ?? label}
    bordered={bordered}
    {...props}
  />
);

export const EditActionButton = ({
  label = "Edit",
  iconSize = 16,
  tooltip,
  bordered = true,
  ...props
}: SpecializedActionButtonProps) => (
  <ActionIconButton
    label={label}
    icon={<IconEdit size={iconSize} stroke={1.5} />}
    color="rgba(255,255,255,0.95)"
    tooltip={tooltip ?? label}
    bordered={bordered}
    {...props}
  />
);

type DeleteActionButtonProps = SpecializedActionButtonProps & {
  confirmTitle?: string;
  confirmMessage?: string;
  confirmConfirmText?: string;
  confirmCancelText?: string;
  requireConfirm?: boolean;
};

export const DeleteActionButton = ({
  label = "Delete",
  iconSize = 16,
  tooltip,
  bordered = true,
  confirmTitle = "Delete this item?",
  confirmMessage = "This action cannot be undone.",
  confirmConfirmText = "Delete",
  confirmCancelText = "Cancel",
  requireConfirm = false,
  onClick,
  ...props
}: DeleteActionButtonProps) => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const pendingActionRef = useRef<(() => void) | null>(null);

  const handleClick: ButtonProps["onClick"] = (event) => {
    if (!requireConfirm) {
      onClick?.(event);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    pendingActionRef.current = () => onClick?.(undefined as any);
    setConfirmOpen(true);
  };

  const handleConfirm = () => {
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    setConfirmOpen(false);
    action?.();
  };

  return (
    <>
      <ActionIconButton
        label={label}
        icon={<IconTrash size={iconSize} stroke={1.5} />}
        color="#F87171"
        tooltip={tooltip ?? label}
        bordered={bordered}
        onClick={handleClick}
        {...props}
      />
      {requireConfirm ? (
        <ConfirmDialog
          isOpen={confirmOpen}
          onClose={() => {
            pendingActionRef.current = null;
            setConfirmOpen(false);
          }}
          onConfirm={handleConfirm}
          title={confirmTitle}
          message={confirmMessage}
          confirmText={confirmConfirmText}
          cancelText={confirmCancelText}
        />
      ) : null}
    </>
  );
};

export default ActionIconButton;
