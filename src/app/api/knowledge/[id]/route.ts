import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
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
    };

    const updates: Record<string, unknown> = {
      owner_email: user.email ?? null,
    };

    if (body.title !== undefined) {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!title || title.length > 200) {
        return NextResponse.json(
          { error: "Title is required and must be 200 characters or fewer." },
          { status: 400 }
        );
      }
      updates.title = title;
    }

    if (body.content !== undefined) {
      const content =
        typeof body.content === "string" ? body.content.trim() : "";
      if (!content || content.length > 20000) {
        return NextResponse.json(
          {
            error: "Content is required and must be 20,000 characters or fewer.",
          },
          { status: 400 }
        );
      }
      updates.content = content;
    }

    if (body.is_public !== undefined) {
      if (typeof body.is_public !== "boolean") {
        return NextResponse.json(
          { error: "is_public must be a boolean." },
          { status: 400 }
        );
      }
      updates.is_public = body.is_public;
    }

    if (Object.keys(updates).length === 1) {
      return NextResponse.json(
        { error: "No valid fields provided to update." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("knowledge_items")
      .update(updates)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ item: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update knowledge." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { error } = await supabase
      .from("knowledge_items")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete knowledge." },
      { status: 500 }
    );
  }
}
