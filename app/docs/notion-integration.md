# Connecting Notion to Nyfic

1. Create a new integration in Notion from **Settings & Members → Connections**.
2. Copy the internal integration token.
3. In Nyfic, open **Settings → Notion Integration**.
4. Paste the token and click **Connect**.
5. After connecting, you can configure database mappings and import content.

> **Warning**
> Pasted tokens grant full access to your workspace and do not expire. Use the OAuth flow whenever possible and keep manual tokens for advanced debugging only.

Only basic text properties are currently supported. More field types and sync options will come later.

## Environment variables

If you prefer OAuth rather than pasting a manual token, configure the following in your environment:

- `NOTION_CLIENT_ID` – your Notion OAuth client ID
- `NOTION_CLIENT_SECRET` – your Notion OAuth client secret
- `NOTION_AUTH_URL` – the Notion authorization endpoint
- `NOTION_ENCRYPTION_KEY` – 32‑byte hex key used to encrypt stored Notion tokens