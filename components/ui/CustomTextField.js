"use client";
import { TextField } from '@mui/material';

const CustomTextField = ({ sx = {}, ...props }) => (
  <TextField
    {...props}
    fullWidth
    variant="outlined"
    sx={{
      '& .MuiOutlinedInput-root': {
        '& fieldset': { borderColor: '#CEABB1' },
        '&:hover fieldset': { borderColor: '#CEABB1' },
        '&.Mui-focused fieldset': { borderColor: '#CEABB1' },
        bgcolor: 'black',
      },
      '& .MuiInputLabel-root': {
        color: 'white',
        '&.Mui-focused': { color: '#CEABB1' },
        '&.MuiFormLabel-filled': { color: 'white' },
      },
      '& .MuiInputBase-input': { color: 'white' },
      '& .MuiInputLabel-shrink': { bgcolor: 'transparent' },
      ...sx,
    }}
  />
);

export default CustomTextField;