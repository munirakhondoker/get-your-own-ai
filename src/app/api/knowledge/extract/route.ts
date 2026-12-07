import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { createClient } from "@/lib/supabase/server";
import { extractTextFromFileWithGemini } from "@/lib/gemini";
import type { KnowledgeSourceType } from "@/types/database";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_NOTE_CHARS = 20000;

const TEXT_EXTENSIONS = new Set(["txt", "md", "markdown", "csv", "json"]);
const IMAGE_MIME_MAP: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

function getExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

function deriveTitle(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^/.]+$/, "");
  const cleaned = withoutExt.replace(/[-_]+/g, " ").trim();
  return (cleaned || "Uploaded note").slice(0, 200);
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

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a file to upload." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "The selected file is empty." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File size must be 10 MB or smaller." },
        { status: 400 }
      );
    }

    const fileName = file.name.slice(0, 200);
    const ext = getExtension(fileName);
    const buffer = Buffer.from(await file.arrayBuffer());

    let extractedText = "";
    let sourceType: KnowledgeSourceType = "doc";

    if (TEXT_EXTENSIONS.has(ext) || file.type.startsWith("text/")) {
      sourceType = "doc";
      extractedText = buffer.toString("utf-8").trim();
    } else if (
      ext === "docx" ||
      file.type ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      sourceType = "doc";
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value.trim();
    } else if (ext === "pdf" || file.type === "application/pdf") {
      sourceType = "pdf";
      extractedText = await extractTextFromFileWithGemini({
        buffer,
        mimeType: "application/pdf",
        fileName,
      });
    } else if (ext in IMAGE_MIME_MAP || file.type.startsWith("image/")) {
      sourceType = "image";
      const mimeType =
        IMAGE_MIME_MAP[ext] ||
        (file.type.startsWith("image/") ? file.type : "image/png");
      extractedText = await extractTextFromFileWithGemini({
        buffer,
        mimeType,
        fileName,
      });
    } else {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Upload a PDF, image (PNG, JPG, WEBP), DOCX, TXT, MD, CSV, or JSON file.",
        },
        { status: 400 }
      );
    }

    if (!extractedText) {
      return NextResponse.json(
        { error: "No readable text could be extracted from this file." },
        { status: 422 }
      );
    }

    const truncated = extractedText.length > MAX_NOTE_CHARS;
    const content = truncated
      ? extractedText.slice(0, MAX_NOTE_CHARS).trim()
      : extractedText;

    return NextResponse.json({
      suggestedTitle: deriveTitle(fileName),
      content,
      sourceType,
      fileName,
      truncated,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to extract text from file.",
      },
      { status: 500 }
    );
  }
}
