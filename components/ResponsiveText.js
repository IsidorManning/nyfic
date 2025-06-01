"use client";

import React from 'react';
import { Typography } from '@mui/material';

const ResponsiveText = ({ 
  children, 
  variant = 'body1',
  className = '',
  component = 'div',
  ...props 
}) => {
  return (
    <Typography
      variant={variant}
      component={component}
      className={className}
      sx={{
        fontSize: {
          xs: `calc(${getBaseSize(variant)} * 0.75)`,
          sm: `calc(${getBaseSize(variant)} * 0.875)`,
          md: getBaseSize(variant),
          lg: `calc(${getBaseSize(variant)} * 1.10)`,
          xl: `calc(${getBaseSize(variant)} * 1.15)`,
        },
        lineHeight: {
          xs: 1.2,
          sm: 1.3,
          md: 1.4,
          lg: 1.5,
          xl: 1.6,
        },
      }}
      {...props}
    >
      {children}
    </Typography>
  );
};

// Helper function to get base font size based on variant
const getBaseSize = (variant) => {
  switch (variant) {
    case 'h1':
      return '2.1rem';
    case 'h2':
      return '1.80rem';
    case 'h3':
      return '1.65rem';
    case 'h4':
      return '1.5rem';
    case 'h5':
      return '1.25rem';
    case 'h6':
      return '1rem';
    case 'subtitle1':
      return '1rem';
    case 'subtitle2':
      return '0.875rem';
    case 'body1':
      return '1rem';
    case 'body2':
      return '0.875rem';
    case 'button':
      return '0.875rem';
    case 'caption':
      return '0.75rem';
    case 'overline':
      return '0.75rem';
    default:
      return '1rem';
  }
};

export default ResponsiveText; 