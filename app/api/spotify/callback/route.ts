"use server";

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  SPOTIFY_COOKIE_NAME,
  exchangeCodeForTokens,
  fetchSpotifyProfile,
  getSpotifyRedirectUri,
  type SpotifyStateCookie,
} from "@/lib/spotify/server";

const DEFAULT_RETURN_PATH = "/sessions";

const safeParseCookie = (value: string | undefined | null): SpotifyStateCookie | null => {
  if (!value) return null;
  try {
    return JSON.parse(value) as SpotifyStateCookie;
  } catch {
    return null;
  }
};

const buildRedirectUrl = (origin: string, path: string | undefined, status: string) => {
  const target = new URL(path || DEFAULT_RETURN_PATH, origin);
  target.searchParams.set("spotify", status);
  return target.toString();
};

const redirectWithCleanup = (url: string) => {
  const response = NextResponse.redirect(url);
  response.cookies.set({
    name: SPOTIFY_COOKIE_NAME,
    value: "",
    maxAge: 0,
    path: "/",
  });
  return response;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cookieStore = await cookies();
  const stateCookie = safeParseCookie(cookieStore.get(SPOTIFY_COOKIE_NAME)?.value);
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");

  const nextPath = stateCookie?.next ?? DEFAULT_RETURN_PATH;
  const origin = url.origin;
  const redirectTo = (status: string) => redirectWithCleanup(buildRedirectUrl(origin, nextPath, status));

  if (!stateCookie) {
    return redirectTo("expired");
  }

  if (error) {
    return redirectTo(error);
  }

  if (!code || !state || stateCookie.state !== state) {
    return redirectTo("state_mismatch");
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return redirectTo("unauthenticated");
  }

  try {
    const redirectUri = getSpotifyRedirectUri(request);
    const token = await exchangeCodeForTokens(code, redirectUri);
    let refreshToken = token.refresh_token;

    if (!refreshToken) {
      const { data: existing } = await supabase
        .from("spotify_connections")
        .select("refresh_token")
        .eq("user_id", user.id)
        .maybeSingle();
      refreshToken = existing?.refresh_token ?? undefined;
    }

    if (!refreshToken) {
      throw new Error("Spotify did not return a refresh token.");
    }

    const profile = await fetchSpotifyProfile(token.access_token);
    const scopes = token.scope?.split(" ").filter(Boolean) ?? [];

    await supabase.from("spotify_connections").upsert({
      user_id: user.id,
      spotify_user_id: profile.id,
      display_name: profile.display_name ?? profile.id,
      email: profile.email ?? null,
      product: profile.product ?? null,
      avatar_url: profile.images?.[0]?.url ?? null,
      refresh_token: refreshToken,
      scopes,
    });

    return redirectTo("connected");
  } catch (oauthError) {
    console.error("Spotify OAuth callback failed:", oauthError);
    return redirectTo("error");
  }
}
