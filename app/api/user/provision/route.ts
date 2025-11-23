"use server";

import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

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
        },
        { onConflict: "user_id" },
      );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to provision defaults:", error);
    return NextResponse.json({ error: "Provision failed" }, { status: 500 });
  }
}
