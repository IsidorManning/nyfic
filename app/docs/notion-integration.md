# Connecting Notion to Nyfic

1. Create a new integration in Notion from **Settings & Members → Connections**.
2. Copy the internal integration token.
3. In Nyfic, open **Settings → Notion Integration**.
4. Paste the token and click **Connect**.
5. In Notion, open each database you want to use. From the ••• menu at the top right choose **Add connection** and select your integration so it can access the database.
6. After connecting, you can configure database mappings and import content.

> **Note**
> This token grants full access to your workspace and does not expire. Treat it like a password
> **Warning**
> Pasted tokens grant full access to your workspace and do not expire. Use the OAuth flow whenever possible and keep manual tokens for advanced debugging only.

Only basic text properties are currently supported. More field types and sync options will come later.

## Optional OAuth setup

If you'd like to let users authorize through Notion's OAuth flow instead of manual tokens, add these variables to your environment:

- `NOTION_CLIENT_ID` – Notion OAuth client ID
- `NOTION_CLIENT_SECRET` – Notion OAuth client secret
- `NOTION_AUTH_URL` – authorization endpoint (base URL; query parameters are added automatically)
- `NOTION_ENCRYPTION_KEY` – 32‑byte hex key used to encrypt stored tokens