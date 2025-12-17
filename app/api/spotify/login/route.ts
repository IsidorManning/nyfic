"use server";

import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  SPOTIFY_COOKIE_NAME,
  buildSpotifyAuthorizeUrl,
  createStateValue,
  getSpotifyRedirectUri,
  type SpotifyStateCookie,
} from "@/lib/spotify/server";

const DEFAULT_NEXT_PATH = "/sessions";

const sanitizeNextPath = (value: string | null) => {
  if (!value) return DEFAULT_NEXT_PATH;
  try {
    const url = new URL(value, "http://192.168.0.17:3000");
    if (url.origin !== "http://192.168.0.17:3000") return DEFAULT_NEXT_PATH;
    return url.pathname + url.search + url.hash;
  } catch {
    return DEFAULT_NEXT_PATH;
  }
};

export async function GET(request: Request) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const url = new URL(request.url);
  const nextPath = sanitizeNextPath(url.searchParams.get("next"));

  if (!user) {
    const loginUrl = new URL("/login", url.origin);
    loginUrl.searchParams.set("next", nextPath);
    return NextResponse.redirect(loginUrl);
  }

  const state = createStateValue();
  const redirectUri = getSpotifyRedirectUri(request);
  const authorizeUrl = buildSpotifyAuthorizeUrl({ state, redirectUri });

  const response = NextResponse.redirect(authorizeUrl);
  const payload: SpotifyStateCookie = { state, next: nextPath };
  response.cookies.set({
    name: SPOTIFY_COOKIE_NAME,
    value: JSON.stringify(payload),
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
  });

  return response;
}
