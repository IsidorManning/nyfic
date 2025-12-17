"use server";

import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function DELETE() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase.from("spotify_connections").delete().eq("user_id", user.id);

  if (error) {
    console.error("Failed to disconnect Spotify:", error);
    return NextResponse.json({ error: "Failed to disconnect Spotify" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
