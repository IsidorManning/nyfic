"use client";
import TextField from '@mui/material/TextField';

const CustomColorPicker = ({ text = '', sx = {}, ...props }) => (
  <>
    <TextField
      type="color"
      {...props}
      sx={{
        '& .MuiOutlinedInput-root': {
          p: 0.5,
        },
        '& .MuiInputBase-input': {
          p: 0,
          width: 30,
          height: 30,
          cursor: 'pointer',
        },
        ...sx,
      }}
    />
    {text && <span style={{ color: 'white', fontSize: '0.875rem' }}>{text}</span>}
  </>
);

export default CustomColorPicker;