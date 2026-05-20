import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import OpenAI from 'npm:openai';

const openai = new OpenAI({
  apiKey: Deno.env.get("OPENAI_API_KEY"),
});

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const { messages, systemPrompt, model = "gpt-4o-mini" } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return Response.json({ error: 'Parâmetro "messages" é obrigatório e deve ser um array.' }, { status: 400 });
    }

    const chatMessages = [];

    if (systemPrompt) {
      chatMessages.push({ role: "system", content: systemPrompt });
    }

    chatMessages.push(...messages);

    const response = await openai.chat.completions.create({
      model,
      messages: chatMessages,
    });

    return Response.json({
      reply: response.choices[0].message.content,
      usage: response.usage,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});