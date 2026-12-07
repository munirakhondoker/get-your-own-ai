import { GoogleGenAI } from "@google/genai";
import { DEFAULT_MODEL_ID } from "@/lib/ai/models";

export { generateGroundedReply } from "@/lib/ai/providers";

export async function extractTextFromFileWithGemini(params: {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
}): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is required to extract text from PDFs and images."
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const isImage = params.mimeType.startsWith("image/");

  const prompt = isImage
    ? "Extract all readable text from this image verbatim. If the image also contains diagrams, labels, tables, or key visual facts that have no text, briefly list those factual details below the extracted text. Return plain text only, with no markdown code fences or introductory chatter."
    : "Extract all readable text and factual content from this PDF document cleanly and accurately. Preserve headings, lists, and key table data in plain readable text. Return plain text only, with no markdown code fences or introductory chatter.";

  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL_ID,
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: params.mimeType,
              data: params.buffer.toString("base64"),
            },
          },
          { text: prompt },
        ],
      },
    ],
    config: {
      temperature: 0.1,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error(
      `Could not extract readable content from "${params.fileName}".`
    );
  }

  return text;
}
