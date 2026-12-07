import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateGroundedReply } from "@/lib/ai/providers";
import { DEFAULT_MODEL_ID } from "@/lib/ai/models";
import type { ChatMessage, KnowledgeItem } from "@/types/database";

export async function POST(request: Request) {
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
      message?: unknown;
      modelId?: unknown;
    };
    const question =
      typeof body.message === "string" ? body.message.trim() : "";

    if (!question || question.length > 4000) {
      return NextResponse.json(
        { error: "Message is required and must be 4,000 characters or fewer." },
        { status: 400 }
      );
    }

    // Load user's private knowledge, recent conversation, and bot profile
    const [knowledgeRes, historyRes, profileRes] = await Promise.all([
      supabase
        .from("knowledge_items")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false }),
      supabase
        .from("chat_messages")
        .select("role, content")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .limit(30),
      supabase
        .from("bot_profiles")
        .select("bot_name, selected_model")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    if (knowledgeRes.error) {
      return NextResponse.json(
        { error: knowledgeRes.error.message },
        { status: 500 }
      );
    }

    const knowledgeItems = (knowledgeRes.data ?? []) as KnowledgeItem[];
    const history = (historyRes.data ?? []) as Pick<
      ChatMessage,
      "role" | "content"
    >[];
    const botName = profileRes.data?.bot_name ?? "My Personal AI";
    const requestedModel =
      typeof body.modelId === "string" && body.modelId.trim()
        ? body.modelId.trim()
        : null;
    const modelId =
      requestedModel || profileRes.data?.selected_model || DEFAULT_MODEL_ID;

    // Persist the user's message first
    const { data: userMessage, error: insertUserError } = await supabase
      .from("chat_messages")
      .insert({
        user_id: user.id,
        role: "user",
        content: question,
      })
      .select()
      .single();

    if (insertUserError) {
      return NextResponse.json(
        { error: insertUserError.message },
        { status: 500 }
      );
    }

    let replyText: string;

    if (knowledgeItems.length === 0) {
      replyText =
        "You have not saved any knowledge yet. Open your Knowledge Library, add some notes about yourself or your topic, and then ask me again.";
    } else {
      replyText = await generateGroundedReply({
        botName,
        modelId,
        knowledgeItems,
        history,
        question,
      });
    }

    const { data: assistantMessage, error: insertReplyError } = await supabase
      .from("chat_messages")
      .insert({
        user_id: user.id,
        role: "assistant",
        content: replyText,
      })
      .select()
      .single();

    if (insertReplyError) {
      return NextResponse.json(
        { error: insertReplyError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      userMessage,
      assistantMessage,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not complete the AI response.",
      },
      { status: 500 }
    );
  }
}
