"use client";

import { type ReactNode } from 'react';
import { TextField, TextFieldProps, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';

import { mergeSx } from './utils';

const CONTROL_HEIGHT = { xs: 40, sm: 44 };

export type CustomTextFieldProps = TextFieldProps & {
  autoCompact?: boolean;
  children?: ReactNode;
  select?: boolean;
}

const labelStyles = {
  color: 'grey',
  top: '-10%',
  transformOrigin: 'left top',
  pointerEvents: 'none',
  '&.Mui-focused': { color: '#CEABB1' },
  '&.MuiFormLabel-filled': { color: 'white' },
  '&.MuiInputLabel-shrink': {
    top: 0,
    transform: 'translate(14px, -9px) scale(0.75)',
  },
};

const CustomTextField = ({
  sx,
  autoCompact = true,
  label = 'New Password',
  InputLabelProps,
  variant = 'outlined',
  ...props
}: CustomTextFieldProps) => {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm'));
  const height = isXs && autoCompact ? CONTROL_HEIGHT.xs : CONTROL_HEIGHT.sm;
  const isMultiline = Boolean(props.multiline);
  const inputPadding = { xs: '10px 12px', sm: '12px 12px' };
  const multilinePadding = { xs: '12px 12px', sm: '12px 12px', md: '14px 14px' };

  const rootStyles = {
    backgroundColor: 'black',
    transition: 'background-color 120ms ease, border-color 120ms ease',
    ...(isMultiline
      ? {
        height: 'auto',
        alignItems: 'flex-start',
        minHeight: height,
      }
      : {
        height,
      }),
    '& .MuiOutlinedInput-input': {
      padding: isMultiline ? multilinePadding : inputPadding,
      boxSizing: 'border-box',
      color: 'white',
      fontSize: { xs: 12, sm: 14, md: 16 },
      lineHeight: isMultiline ? 1.4 : 1.25,
    },
    ...(isMultiline
      ? {
        '& .MuiOutlinedInput-inputMultiline': {
          padding: multilinePadding,
        },
      }
      : {}),
    '& fieldset': { borderColor: '#2a2a2a' },
    '&:hover fieldset': { borderColor: '#4a4a4a' },
    '&.Mui-focused fieldset': { borderColor: '#CEABB1' },
    '&:hover': { backgroundColor: 'rgba(206,171,177,0.06)' },
    '&.Mui-focused': { backgroundColor: 'rgba(206,171,177,0.12)' },
    '& .MuiInputBase-input': { color: 'white' },
    ...(isMultiline
      ? {
        '& textarea': {
          color: 'white',
        },
      }
      : {}),
  };

  return (
    <TextField
      {...props}
      fullWidth
      label={label}
      variant={variant}
      InputLabelProps={{
        ...InputLabelProps,
        sx: mergeSx(labelStyles, InputLabelProps?.sx),
      }}
      sx={mergeSx(
        {
          '& .MuiOutlinedInput-root': rootStyles,
          '& .MuiInputLabel-shrink': { backgroundColor: 'transparent' },
        },
        sx,
      )}
    />
  );
};

export default CustomTextField;
