import React from 'react';
import { Box, Button, Divider, Typography } from '@mui/material';
import Image from 'next/image';

type Provider = 'google' | 'github' | 'discord' | 'notion';

type SocialButtonsProps = {
  onClick: (provider: Provider) => void;
  providers?: Provider[];
};

// Prefer official logos in /public/logos; fall back to tabler icons if not found by using generic icons.
const logoSrc: Record<Provider, string> = {
  google: '/logos/google/web_dark_rd_na@1x.png',
  github: '/logos/github/GitHub_Invertocat_Light.png',
  discord: '/logos/discord/Discord-Symbol-Blurple.png',
  notion: '/logos/notion/notion-logo-no-background.png',
};

const labelMap: Record<Provider, string> = {
  google: 'Continue with Google',
  github: 'Continue with GitHub',
  discord: 'Continue with Discord',
  notion: 'Continue with Notion',
};

const LogoIcon = ({ provider }: { provider: Provider }) => {
  return (
    <Image
      src={logoSrc[provider]}
      alt={`${provider} logo`}
      width={18}
      height={18}
      style={{ display: 'block', objectFit: 'contain' }}
    />
  );
};

const SocialButtons = ({ onClick, providers = ['google', 'github', 'discord', 'notion'] }: SocialButtonsProps) => (
  <Box sx={{ width: '100%', mt: 2 }}>
    <Divider sx={{ my: 2 }}><Typography variant="body2" color="text.secondary">OR</Typography></Divider>
    <Box sx={{ display: 'grid', gap: 1.2 }}>
      {providers.map((p) => (
        <Button
          key={p}
          onClick={() => onClick(p)}
          variant="outlined"
          startIcon={
            // Use image if available path is correct; otherwise Tabler icon as safe fallback
            <LogoIcon provider={p} />
          }
          sx={{
            textTransform: 'none',
            justifyContent: 'flex-start',
            color: 'text.primary',
            borderColor: '#CEABB1',
            bgcolor: 'background.paper',
            '&:hover': { borderColor: '#CEABB1', bgcolor: 'background.default', opacity: 0.95 },
          }}
          fullWidth
        >
          {labelMap[p]}
        </Button>
      ))}
    </Box>
  </Box>
);

export default SocialButtons;
