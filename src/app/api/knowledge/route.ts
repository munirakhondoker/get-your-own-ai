import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { KnowledgeSourceType } from "@/types/database";

const VALID_SOURCE_TYPES = new Set<KnowledgeSourceType>([
  "text",
  "pdf",
  "image",
  "doc",
]);

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("knowledge_items")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ items: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load knowledge." },
      { status: 500 }
    );
  }
}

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
      title?: unknown;
      content?: unknown;
      is_public?: unknown;
      source_type?: unknown;
      file_name?: unknown;
    };

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const isPublic = typeof body.is_public === "boolean" ? body.is_public : false;
    const rawSourceType =
      typeof body.source_type === "string" ? body.source_type : "text";
    const sourceType: KnowledgeSourceType = VALID_SOURCE_TYPES.has(
      rawSourceType as KnowledgeSourceType
    )
      ? (rawSourceType as KnowledgeSourceType)
      : "text";
    const fileName =
      typeof body.file_name === "string" && body.file_name.trim()
        ? body.file_name.trim().slice(0, 200)
        : null;

    if (!title || title.length > 200) {
      return NextResponse.json(
        { error: "Title is required and must be 200 characters or fewer." },
        { status: 400 }
      );
    }

    if (!content || content.length > 20000) {
      return NextResponse.json(
        { error: "Content is required and must be 20,000 characters or fewer." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("knowledge_items")
      .insert({
        user_id: user.id,
        title,
        content,
        is_public: isPublic,
        source_type: sourceType,
        file_name: fileName,
        owner_email: user.email ?? null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ item: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save knowledge." },
      { status: 500 }
    );
  }
}
