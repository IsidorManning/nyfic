"use client";

import Checkbox, { CheckboxProps } from '@mui/material/Checkbox';
import { Theme } from '@mui/material/styles';

import { mergeSx } from './utils';

const baseStyles = (theme: Theme) => ({
  color: theme.palette.primary.main,
  '&.Mui-checked': {
    color: theme.palette.primary.main,
  },
});

const CustomCheckbox = ({ sx, ...props }: CheckboxProps) => (
  <Checkbox {...props} sx={mergeSx(baseStyles, sx)} />
);

export default CustomCheckbox;
