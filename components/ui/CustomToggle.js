"use client";
import Switch from '@mui/material/Switch';

const CustomToggle = ({ sx = {}, ...props }) => (
  <Switch
    {...props}
    sx={{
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
      ...sx,
    }}
  />
);

export default CustomToggle;