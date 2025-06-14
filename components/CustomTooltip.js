<<<<<<< HEAD
"use client"
=======
"use client";
>>>>>>> 7a122e105232bba25b9bd8821199fd1bb42ce807

import { Tooltip } from '@mui/material';
import { styled } from '@mui/material/styles';

const CustomTooltip = styled(({ className, ...props }) => (
  <Tooltip
    {...props}
    classes={{ popper: className }}
    arrow
    placement="top"
  />
))(({ theme }) => ({
  '& .MuiTooltip-tooltip': {
    backgroundColor: '#0a0a0a',
    color: 'white',
    fontSize: '0.875rem',
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid rgba(255, 255, 255, 0.25)',
    boxShadow: 'shadow-xl',
    backdropFilter: 'blur(8px)',
    maxWidth: '300px',
    transition: 'all 0.2s ease-in-out',
  },
  '& .MuiTooltip-arrow': {
    color: 'rgba(0, 0, 0, 0.9)',
    '&::before': {
      border: '1px solid rgba(255, 255, 255, 0.25)',
    },
  },
}));

export default CustomTooltip; 

