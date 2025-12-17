"use client";

import React from 'react';
import { Button, type ButtonProps } from '@mui/material';
import type { HTMLAttributeAnchorTarget } from 'react';
import { Theme } from '@mui/material/styles';

import { mergeSx } from './utils';

const baseStyles = (_theme: Theme) => ({
  textTransform: 'none',
  transition: 'all 0.2s ease-in-out',
  boxShadow: 'none',
  borderRadius: 999,
  '&:hover': {
    boxShadow: 'none',
    transform: 'scale(1.03)',
  },
  '&:active': {
    boxShadow: 'none',
    transform: 'scale(0.97)',
  },
});

type AnchorLikeProps = {
  href?: string | undefined;
  target?: HTMLAttributeAnchorTarget | undefined;
  rel?: string | undefined;
};

export type CustomButtonProps = ButtonProps & AnchorLikeProps;
type CustomButtonRef = HTMLButtonElement | HTMLAnchorElement;

const CustomButton = React.forwardRef<CustomButtonRef, CustomButtonProps>(
  ({ sx, variant = 'contained', ...props }, ref) => (
    <Button ref={ref} variant={variant} {...props as any} sx={mergeSx(baseStyles, sx)} />
  ),
);

CustomButton.displayName = 'CustomButton';

export default CustomButton;
