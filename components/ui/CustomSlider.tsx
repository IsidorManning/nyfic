"use client";

import Slider, { SliderProps } from '@mui/material/Slider';

import { mergeSx } from './utils';

const baseStyles = {
  color: '#CEABB1',
  '& .MuiSlider-thumb': { borderRadius: '2px' },
};

const CustomSlider = ({ sx, ...props }: SliderProps) => (
  <Slider {...props} sx={mergeSx(baseStyles, sx)} />
);

export default CustomSlider;
