import React from 'react';
import { Box } from '@mui/material';
import { IconBrandGoogle, IconBrandGithub } from '@tabler/icons-react';
import { CustomButton } from '@/components/ui';

/**
 * Social authentication buttons for Google and GitHub.
 *
 * Props:
 * - onClick(provider: string): handler called with provider name
 */
const SocialButtons = ({ onClick }) => (
  <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
    <CustomButton
      fullWidth
      startIcon={<IconBrandGoogle color="#CEABB1" />}
      onClick={() => onClick('google')}
    >
      Continue with Google
    </CustomButton>
    <CustomButton
      fullWidth
      startIcon={<IconBrandGithub color="#CEABB1" />}
      onClick={() => onClick('github')}
    >
      Continue with GitHub
    </CustomButton>
  </Box>
);

export default SocialButtons;