export const runtime = "edge";

interface Memory {
  id: string;
  text: string;
  category: "About You" | "Preferences" | "Goals" | "Context";
  timestamp: number;
}

interface ExtractRequestBody {
  message: string;
  existingMemories: Memory[];
}

export async function POST(req: Request) {
  const { message, existingMemories }: ExtractRequestBody = await req.json();

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response("Missing ANTHROPIC_API_KEY", { status: 500 });
  }

  const existingFacts =
    existingMemories.length > 0
      ? `\n\nAlready known facts (do NOT repeat these):\n${existingMemories
          .map((m) => `- [${m.category}] ${m.text}`)
          .join("\n")}`
      : "";

  const prompt = `Extract any new personal facts about the user from the following message. Only extract facts that reveal something concrete about the person — their name, location, job, interests, goals, preferences, experiences, etc.

Do NOT extract:
- Questions the user asked
- General statements not about themselves
- Facts already in the existing memory list

Return ONLY valid JSON in this exact format:
{"facts": [{"text": "...", "category": "About You|Preferences|Goals|Context"}]}

Categories:
- "About You": name, age, location, job, relationships, background
- "Preferences": likes, dislikes, tastes, favorites
- "Goals": aspirations, plans, things they want to achieve
- "Context": current situation, what they're working on, temporary facts

If there are no new facts, return: {"facts": []}

User message: "${message.replace(/"/g, '\\"')}"${existingFacts}`;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5",
      max_tokens: 512,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    return new Response(JSON.stringify({ facts: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const data = await response.json();
  const rawText: string = data.content?.[0]?.text ?? '{"facts": []}';

  // Extract JSON from the response
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return new Response(JSON.stringify({ facts: [] }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]);
    return new Response(JSON.stringify(parsed), {
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ facts: [] }), {
      headers: { "Content-Type": "application/json" },
    });
  }
}
