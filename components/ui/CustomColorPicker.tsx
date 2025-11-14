"use client";

import { Fragment, ReactNode } from 'react';
import TextField, { TextFieldProps } from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { mergeSx } from './utils';

export interface CustomColorPickerProps extends TextFieldProps {
  text?: ReactNode;
}

const baseStyles = {
  '& .MuiOutlinedInput-root': {
    p: 0.5,
  },
  '& .MuiInputBase-input': {
    p: 0,
    width: 30,
    height: 30,
    cursor: 'pointer',
  },
};

const CustomColorPicker = ({ text, sx, ...props }: CustomColorPickerProps) => (
  <Fragment>
    <TextField type="color" {...props} sx={mergeSx(baseStyles, sx)} />
    {text ? (
      <Typography variant="caption" color="text.secondary" mt={0.5} display="block">
        {text}
      </Typography>
    ) : null}
  </Fragment>
);

export default CustomColorPicker;
