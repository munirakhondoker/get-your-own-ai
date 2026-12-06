---
description: Strict grounding and no-hallucination rules for the Google Gemini chatbot in GET YOUR OWN AI.
---

# Gemini Grounding Rules

## SDK & Model
- Use the official `@google/genai` SDK (`new GoogleGenAI({ apiKey })`).
- Default model: `gemini-3.5-flash-lite` (overridable via `GEMINI_MODEL` env var).

## Grounding & No-Hallucination Contract
1. Always retrieve **only** the authenticated user's `knowledge_items` from Supabase.
2. If the user has zero saved knowledge items, do not invent an answer. Reply directly telling the user to add knowledge in their Knowledge Library first.
3. Inject each saved knowledge item into the system instruction with its title and content clearly delimited.
4. Instruct Gemini strictly:
   - Answer **only** using facts explicitly stated in the user's saved knowledge.
   - Never fabricate details, extrapolate unstated facts, or pull in outside general knowledge to answer questions about the user or their business.
   - If the saved knowledge does not contain the answer, clearly say so (for example: "I don't have that information in your saved knowledge yet. You can add it in your Knowledge Library and ask again.").
   - Keep answers concise, direct, and natural.
5. Pass recent conversation history (last ~12 messages) so follow-up questions work smoothly while still staying bound to the saved knowledge.
