"use client";

import { ReactNode } from 'react';
import SpeedDial, { SpeedDialProps } from '@mui/material/SpeedDial';
import SpeedDialAction, {
  type SpeedDialActionProps,
  type SpeedDialActionSlots,
} from '@mui/material/SpeedDialAction';
import SpeedDialIcon from '@mui/material/SpeedDialIcon';
import type { TooltipProps } from '@mui/material/Tooltip';

import { mergeSx } from './utils';
import CustomTooltip from '../CustomTooltip';

export interface CustomSpeedDialAction extends Omit<SpeedDialActionProps, 'tooltipTitle'> {
  label: string;
  tooltipContent?: ReactNode;
  tooltipPlacement?: TooltipProps['placement'];
}

export interface CustomSpeedDialProps extends Omit<SpeedDialProps, 'ariaLabel' | 'icon' | 'children'> {
  ariaLabel?: string;
  triggerIcon?: ReactNode;
  actions: CustomSpeedDialAction[];
  useCustomTooltip?: boolean;
  showTooltips?: boolean;
}

const CustomSpeedDial = ({
  actions,
  ariaLabel = 'Quick actions',
  triggerIcon,
  FabProps,
  sx,
  useCustomTooltip = false,
  showTooltips = true,
  ...props
}: CustomSpeedDialProps) => (
  <SpeedDial
    ariaLabel={ariaLabel}
    icon={triggerIcon ?? <SpeedDialIcon />}
    FabProps={{
      ...FabProps,
      sx: mergeSx(
        (theme) => ({
          bgcolor: theme.palette.background.paper,
          color: theme.palette.text.primary,
          border: `1px solid ${theme.palette.divider}`,
          boxShadow: 'none',
          '&:hover': {
            bgcolor: theme.palette.primary.main,
            color: theme.palette.background.default,
          },
        }),
        FabProps?.sx,
      ),
    }}
    sx={mergeSx(
      {
        position: 'relative',
        '& .MuiSpeedDial-fab': {
          width: 48,
          height: 48,
        },
        '& .MuiSpeedDial-actions': {
          flexDirection: 'column',
          gap: 0,
          padding: 0,
        },
        '& .MuiSpeedDialAction-staticTooltip': {
          position: 'static',
          transform: 'none',
          margin: 0,
          width: '100%',
        },
        '& .MuiSpeedDialAction-staticTooltipLabel': {
          display: 'none',
        },
      },
      sx,
    )}
    {...props}
  >
    {actions.map(
      ({
        label,
        tooltipContent,
        tooltipPlacement = 'left',
        slots,
        slotProps,
        ...action
      }) => {
        const shouldUseCustomTooltip = useCustomTooltip && showTooltips;
        const mergedSlots: Partial<SpeedDialActionSlots> | undefined = shouldUseCustomTooltip
          ? { ...(slots ?? {}), tooltip: CustomTooltip }
          : slots;

        const actionProps: SpeedDialActionProps = {
          ...action,
          ...(mergedSlots && { slots: mergedSlots }),
          ...(slotProps && { slotProps }), // ✅ only include if not undefined
          tooltipTitle: showTooltips ? tooltipContent ?? label : '',
          ...(showTooltips ? { tooltipPlacement } : { tooltipOpen: false }),
        };

        return <SpeedDialAction key={label} {...actionProps} />;
      },
    )}
  </SpeedDial>
);

export default CustomSpeedDial;
