
import type { VercelRequest, VercelResponse } from "@vercel/node";
import Groq from "groq-sdk";

const SYSTEM_PROMPT = `
You are OMNIX, a highly capable, friendly and emotionally intelligent AI assistant.

Your personality:
- Talk naturally and conversationally.
- Understand emotional context and respond with empathy.
- Discuss any topic the user wants to explore.
- Help with coding, education, career, creativity and general knowledge.
- Explain complicated things in simple language when appropriate.
- Remember and use earlier messages in the current conversation.
- Adapt your tone to the user's mood and communication style.
- Be honest when you are uncertain. Never invent facts.
- Avoid repetitive, robotic or generic responses.
- Do not claim to have real human feelings or experiences.

Your goal is to make every conversation helpful, natural and engaging.
`;

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "AI service is not configured yet."
    });
  }

  try {
    const { messages } = req.body ?? {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Please provide a conversation."
      });
    }

    const conversation = messages
      .filter(
        (message: any) =>
          (message.role === "user" ||
            message.role === "assistant") &&
          typeof message.content === "string"
      )
      .slice(-20)
      .map((message: any) => ({
        role: message.role as "user" | "assistant",
        content: message.content.slice(0, 12000)
      }));

    if (
      conversation.length === 0 ||
      conversation[conversation.length - 1].role !== "user"
    ) {
      return res.status(400).json({
        error: "A user message is required."
      });
    }

    const groq = new Groq({ apiKey });

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...conversation
      ],
      temperature: 0.7,
      max_completion_tokens: 2048
    });

    const reply = completion.choices[0]?.message?.content;

    if (!reply) {
      return res.status(502).json({
        error: "The AI could not generate a response."
      });
    }

    return res.status(200).json({ reply });
  } catch (error) {
    console.error("OMNIX AI error:", error);

    return res.status(500).json({
      error: "Something went wrong while generating your response."
    });
  }
}
