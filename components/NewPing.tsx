"use client";

import Badge, { BadgeProps } from '@mui/material/Badge';
import { styled } from '@mui/material/styles';

const StyledBadge = styled(Badge)(({ theme }) => ({
  '& .MuiBadge-badge': {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.main,
    boxShadow: `0 0 0 2px ${theme.palette.background.paper}`,
    width: 12,
    height: 12,
    borderRadius: '999px',
    '&::after': {
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      borderRadius: '50%',
      border: `1px solid ${theme.palette.primary.main}`,
      content: '""',
      animation: 'ping 1.5s infinite ease-in-out',
    },
  },
  '@keyframes ping': {
    '0%': {
      transform: 'scale(0.8)',
      opacity: 1,
    },
    '70%': {
      transform: 'scale(2.4)',
      opacity: 0,
    },
    '100%': {
      opacity: 0,
    },
  },
}));

export type NewPingProps = Omit<BadgeProps, 'badgeContent'>;

const NewPing = ({
  className,
  overlap = 'circular',
  anchorOrigin = { vertical: 'top', horizontal: 'right' },
  ...props
}: NewPingProps) => (
  <StyledBadge
    variant="dot"
    overlap={overlap}
    anchorOrigin={anchorOrigin}
    className={className}
    {...props}
  >
    <span aria-hidden style={{ display: 'inline-block', width: 0, height: 0 }} />
  </StyledBadge>
);

export default NewPing;
