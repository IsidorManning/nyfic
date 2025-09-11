"use client";
import { Box, Typography, Alert } from '@mui/material';
import { IconBrandNotion } from '@tabler/icons-react';
import { CustomTextField, CustomButton } from '@/components/ui';

export default function NotionIntegration({
  notionCredential,
  notionToken,
  setNotionToken,
  notionMessage,
  notionLoading,
  handleNotionConnect,
  handleNotionDisconnect,
  oauthUrl,
}) {
  return (
    <Box>
      <Typography variant="h6" className="text-pink" gutterBottom>
        Notion Integration <IconBrandNotion className="inline-block ml-2 text-pink mb-1" size={24} />
      </Typography>
      {notionCredential ? (
        <Box>
          <Typography className="text-primary">
            Connected to workspace: {notionCredential.workspace_name}
          </Typography>
          <CustomButton
            variant="outlined"
            onClick={handleNotionDisconnect}
            disabled={notionLoading}
            sx={{ mt: 2 }}
          >
            Disconnect
          </CustomButton>
          {!notionCredential && notionMessage && (
            <Alert severity="success" sx={{ mt: 2 }}>
              {notionMessage}
            </Alert>
          )}
        </Box>
      ) : (
        <Box component="form" onSubmit={handleNotionConnect} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <CustomTextField
            label="Notion token (Internal Integration Secret)"
            size="small"
            type="password"
            fullWidth
            value={notionToken}
            onChange={(e) => setNotionToken(e.target.value)}
            sx={{ mt: 1 }}
          />
          <CustomButton type="submit" variant="outlined" disabled={notionLoading} sx={{ alignSelf: 'flex-start' }}>
            Connect
          </CustomButton>
          {oauthUrl && (
            <CustomButton href={oauthUrl} variant="text" sx={{ alignSelf: 'flex-start' }}>
              Connect with OAuth
            </CustomButton>
          )}
          {notionMessage && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {notionMessage}
            </Alert>
          )}
        </Box>
      )}
      <Typography variant="body2" className="text-secondary" sx={{ mt: 2 }}>
        Need a token?{' '}
        <a
          href="https://www.notion.com/help/create-integrations-with-the-notion-api"
          target="_blank"
          rel="noopener noreferrer"
          className="text-pink underline"
        >
          Read Notion&apos;s guide here
        </a>
        . Scroll down to “Create an internal integration”.
      </Typography>
    </Box>
  );
}