"use client";
import { Button } from '@mui/material';

const CustomButton = ({ sx = {}, ...props }) => (
  <Button
    variant="contained"
    className=''
    {...props}
    sx={{
      bgcolor: 'bg-black',
      color: '#CEABB1',
      border: '1px solid #CEABB1',
      textTransform: 'none',
      transition: 'all 0.2s ease-in-out',
      '&:hover': {
        bgcolor: '#151515',
        borderColor: '#CEABB1',
        transform: 'scale(1.03)',
      },
      '&:active': {
        transform: 'scale(0.97)',
      },
      ...sx,
    }}
  />
);

export default CustomButton;