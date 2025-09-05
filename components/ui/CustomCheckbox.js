"use client";
import Checkbox from '@mui/material/Checkbox';

const CustomCheckbox = ({ sx = {}, ...props }) => (
  <Checkbox
    {...props}
    sx={{
      color: '#CEABB1',
      '&.Mui-checked': { color: '#CEABB1' },
      ...sx,
    }}
  />
);

export default CustomCheckbox;