"use client";

import { Button, ButtonProps } from '@mui/material';
import { Theme } from '@mui/material/styles';

import { mergeSx } from './utils';

const baseStyles = (theme: Theme) => ({
  bgcolor: theme.palette.background.default,
  color: theme.palette.primary.main,
  border: `1px solid ${theme.palette.primary.main}`,
  boxShadow: 'none',
  textTransform: 'none',
  transition: 'all 0.2s ease-in-out',
  '&:hover': {
    borderColor: theme.palette.primary.main,
    boxShadow: 'none',
    transform: 'scale(1.03)',
  },
  '&:active': {
    boxShadow: 'none',
    transform: 'scale(0.97)',
  },
});

const CustomButton = ({ sx, variant = 'contained', ...props }: ButtonProps) => (
  <Button variant={variant} {...props} sx={mergeSx(baseStyles, sx)} />
);

export default CustomButton;
