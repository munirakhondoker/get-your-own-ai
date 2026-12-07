import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AI_MODELS, DEFAULT_MODEL_ID } from "@/lib/ai/models";

const VALID_MODEL_IDS = new Set(AI_MODELS.map((m) => m.id));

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

    const body = (await request.json()) as {
      botName?: unknown;
      selectedModel?: unknown;
    };

    const { data: existing } = await supabase
      .from("bot_profiles")
      .select("bot_name, selected_model")
      .eq("user_id", user.id)
      .maybeSingle();

    let botName = existing?.bot_name ?? "My Personal AI";
    let selectedModel = existing?.selected_model ?? DEFAULT_MODEL_ID;

    if (body.botName !== undefined) {
      const trimmed =
        typeof body.botName === "string" ? body.botName.trim() : "";
      if (!trimmed || trimmed.length > 80) {
        return NextResponse.json(
          { error: "Assistant name must be between 1 and 80 characters." },
          { status: 400 }
        );
      }
      botName = trimmed;
    }

    if (body.selectedModel !== undefined) {
      const candidate =
        typeof body.selectedModel === "string" ? body.selectedModel.trim() : "";
      if (!VALID_MODEL_IDS.has(candidate)) {
        return NextResponse.json(
          { error: "Unsupported model selected." },
          { status: 400 }
        );
      }
      selectedModel = candidate;
    }

    const { data, error } = await supabase
      .from("bot_profiles")
      .upsert(
        {
          user_id: user.id,
          bot_name: botName,
          selected_model: selectedModel,
        },
        { onConflict: "user_id" }
      )
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      botName: data.bot_name,
      selectedModel: data.selected_model,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to update assistant settings.",
      },
      { status: 500 }
    );
  }
}
