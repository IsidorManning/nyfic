"use client";

import Switch, { SwitchProps } from '@mui/material/Switch';

import { mergeSx } from './utils';

const baseStyles = {
  '& .MuiSwitch-switchBase': {
    color: '#CEABB1',
  },
  '& .MuiSwitch-switchBase.Mui-checked': {
    color: '#CEABB1',
    '&:hover': {
      backgroundColor: 'rgba(206,171,177,0.08)',
    },
  },
  '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
    backgroundColor: '#CEABB1',
  },
  '& .MuiSwitch-track': {
    backgroundColor: '#5A5558',
  },
};

const CustomToggle = ({ sx, ...props }: SwitchProps) => (
  <Switch {...props} sx={mergeSx(baseStyles, sx)} />
);

export default CustomToggle;
