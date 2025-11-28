import type { ComponentType, ForwardRefExoticComponent, ReactNode, RefAttributes } from "react";
import type { TooltipProps } from "@mui/material";

export type CustomTooltipIcon =
  | boolean
  | ReactNode
  | ComponentType<{ size?: number; className?: string }>;

export interface CustomTooltipProps extends Omit<TooltipProps, "title"> {
  children?: ReactNode;
  content?: ReactNode;
  title?: ReactNode;
  icon?: CustomTooltipIcon;
  iconSize?: number;
  iconClassName?: string;
  triggerClassName?: string;
  triggerProps?: Record<string, unknown>;
}

declare const CustomTooltip: ForwardRefExoticComponent<
  CustomTooltipProps & RefAttributes<any>
>;

export default CustomTooltip;
