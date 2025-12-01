"use client";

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

type CustomButtonProps = ButtonProps & AnchorLikeProps;

const CustomButton = ({ sx, variant = 'contained', ...props }: CustomButtonProps) => (
  <Button variant={variant} {...props} sx={mergeSx(baseStyles, sx)} />
);

export default CustomButton;
