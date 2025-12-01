"use server";

import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

const DEFAULT_SESSION_TIME_PRESETS = [
  { label: "30 minutes", seconds: 30 * 60 },
  { label: "45 minutes", seconds: 45 * 60 },
  { label: "1 hour", seconds: 60 * 60 },
  { label: "1h 30m", seconds: 90 * 60 },
  { label: "2 hours", seconds: 120 * 60 },
];

export async function POST(request: Request) {
  try {
    const supabaseServer = await createServerSupabase();
    const {
      data: { user },
    } = await supabaseServer.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { timezone } = (await request.json().catch(() => ({}))) ?? {};
    const adminSupabase = createAdminSupabase();

    await adminSupabase
      .from("user_roles")
      .upsert({ user_id: user.id, role: "user" }, { onConflict: "user_id" });

    await adminSupabase
      .from("subscriptions")
      .upsert({ user_id: user.id, plan: "free" }, { onConflict: "user_id" });

    await adminSupabase
      .from("user_settings")
      .upsert(
        {
          user_id: user.id,
          theme_preference: "dark",
          ai_data_consent: false,
          timezone: timezone ?? "UTC",
          badges: [],
          quick_start_autostart: true,
          calendar_mode_preference: "month",
          sessions_topic_sort: { field: "updated_at", direction: "desc" },
        },
        { onConflict: "user_id", ignoreDuplicates: true },
      );

    await adminSupabase
      .from("session_time_presets")
      .upsert(
        DEFAULT_SESSION_TIME_PRESETS.map((preset, index) => ({
          user_id: user.id,
          label: preset.label,
          seconds: preset.seconds,
          sort_order: index,
        })),
        { onConflict: "user_id,seconds", ignoreDuplicates: true },
      );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to provision defaults:", error);
    return NextResponse.json({ error: "Provision failed" }, { status: 500 });
  }
}
