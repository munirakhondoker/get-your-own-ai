import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as { botName?: unknown };
    const botName =
      typeof body.botName === "string" ? body.botName.trim() : "";

    if (!botName || botName.length > 80) {
      return NextResponse.json(
        { error: "Assistant name must be between 1 and 80 characters." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("bot_profiles")
      .upsert(
        {
          user_id: user.id,
          bot_name: botName,
        },
        { onConflict: "user_id" }
      )
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ botName: data.bot_name });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to update assistant name.",
      },
      { status: 500 }
    );
  }
}
