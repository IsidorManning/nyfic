"use server";

import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ connected: false }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("spotify_connections")
    .select("spotify_user_id, display_name, email, product, avatar_url, scopes, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Failed to load Spotify connection:", error);
    return NextResponse.json({ error: "Failed to load Spotify connection" }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ connected: false });
  }

  return NextResponse.json({
    connected: true,
    profile: {
      id: data.spotify_user_id,
      displayName: data.display_name,
      email: data.email,
      product: data.product,
      avatarUrl: data.avatar_url,
      scopes: data.scopes,
      updatedAt: data.updated_at,
    },
  });
}
