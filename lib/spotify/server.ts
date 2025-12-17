import crypto from "node:crypto";
import { Buffer } from "node:buffer";

const SPOTIFY_AUTHORIZE_URL = "https://accounts.spotify.com/authorize?";
const SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token";
const SPOTIFY_PROFILE_URL = "https://api.spotify.com/v1/me";

export const SPOTIFY_SCOPES = [
  "user-read-email",
  "user-read-private",
  "user-read-playback-state",
  "user-modify-playback-state",
  "streaming",
  "playlist-read-private",
] as const;

export type SpotifyTokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope: string;
  token_type: string;
};

export type SpotifyProfile = {
  id: string;
  display_name?: string | null;
  email?: string | null;
  product?: string | null;
  images?: Array<{ url: string }>;
};

const OAUTH_COOKIE_NAME = "spotify_oauth_state";

export const SPOTIFY_COOKIE_NAME = OAUTH_COOKIE_NAME;

export type SpotifyStateCookie = {
  state: string;
  next?: string;
};

const DEFAULT_APP_URL = "http://192.168.0.17:3000";

export const getSpotifyRedirectUri = (request?: Request) => {
  if (process.env.SPOTIFY_REDIRECT_URI) {
    return process.env.SPOTIFY_REDIRECT_URI;
  }
  const origin =
    process.env.NEXT_PUBLIC_APP_URL ??
    (request ? new URL(request.url).origin : DEFAULT_APP_URL);
  return `${origin.replace(/\/$/, "")}/api/spotify/callback`;
};

const getSpotifyConfig = () => {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Missing Spotify client credentials. Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET.");
  }

  return { clientId, clientSecret };
};

export const createStateValue = () => crypto.randomBytes(16).toString("hex");

export const buildSpotifyAuthorizeUrl = (params: { state: string; redirectUri: string }) => {
  const url = new URL(SPOTIFY_AUTHORIZE_URL);
  url.searchParams.set("client_id", getSpotifyConfig().clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("scope", SPOTIFY_SCOPES.join(" "));
  url.searchParams.set("state", params.state);
  return url.toString();
};

export const exchangeCodeForTokens = async (code: string, redirectUri: string) => {
  const { clientId, clientSecret } = getSpotifyConfig();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
  });

  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
    },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(`Failed to exchange Spotify authorization code: ${errorText}`);
  }

  return (await response.json()) as SpotifyTokenResponse;
};

export const refreshSpotifyAccessToken = async (refreshToken: string) => {
  const { clientId, clientSecret } = getSpotifyConfig();
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });

  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
    },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(`Failed to refresh Spotify token: ${errorText}`);
  }

  return (await response.json()) as SpotifyTokenResponse;
};

export const fetchSpotifyProfile = async (accessToken: string) => {
  const response = await fetch(SPOTIFY_PROFILE_URL, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(`Failed to fetch Spotify profile: ${errorText}`);
  }

  return (await response.json()) as SpotifyProfile;
};
