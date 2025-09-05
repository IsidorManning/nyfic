"use client";
import Slider from '@mui/material/Slider';

const CustomSlider = ({ sx = {}, ...props }) => (
  <Slider
    {...props}
    sx={{
      color: '#CEABB1',
      '& .MuiSlider-thumb': { borderRadius: '2px' },
      ...sx,
    }}
  />
);

export default CustomSlider;