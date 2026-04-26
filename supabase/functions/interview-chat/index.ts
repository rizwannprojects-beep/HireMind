const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

import { z } from 'https://deno.land/x/zod@v3.24.1/mod.ts';

const StartSchema = z.object({
  action: z.literal('start'),
  role: z.string().min(2),
  experienceLevel: z.string().min(2),
});

const EvaluateSchema = z.object({
  action: z.literal('evaluate'),
  role: z.string().min(2),
  experienceLevel: z.string().min(2),
  question: z.string().min(5),
  answer: z.string().min(10),
});

async function callJson(messages: Array<{ role: string; content: string }>) {
  const apiKey = Deno.env.get('LOVABLE_API_KEY');
  if (!apiKey) throw new Error('AI key is not configured.');

  const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-3-flash-preview',
      response_format: { type: 'json_object' },
      messages,
    }),
  });

  if (!response.ok) {
    throw new Error(`AI request failed with status ${response.status}`);
  }

  const data = await response.json();
  return JSON.parse(data?.choices?.[0]?.message?.content ?? '{}');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();

    if (body?.action === 'start') {
      const parsed = StartSchema.safeParse(body);
      if (!parsed.success) {
        return new Response(JSON.stringify({ error: parsed.error.flatten() }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const data = await callJson([
        {
          role: 'system',
          content: 'Return valid JSON only with keys title (string) and questions (string[]). Generate exactly 5 realistic interview questions tailored to the role and experience level. Questions must be concise and high-quality.',
        },
        {
          role: 'user',
          content: `Role: ${parsed.data.role}
Experience level: ${parsed.data.experienceLevel}`,
        },
      ]);

      return new Response(JSON.stringify({
        title: typeof data.title === 'string' ? data.title : `${parsed.data.role} interview`,
        questions: Array.isArray(data.questions) ? data.questions.slice(0, 5) : [],
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const parsed = EvaluateSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.flatten() }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await callJson([
      {
        role: 'system',
        content: 'Return valid JSON only with keys feedback (string) and score (integer 0-100). Evaluate the answer like a strong interviewer. Be specific, concise, and practical.',
      },
      {
        role: 'user',
        content: `Role: ${parsed.data.role}
Experience level: ${parsed.data.experienceLevel}
Question: ${parsed.data.question}
Answer: ${parsed.data.answer}`,
      },
    ]);

    return new Response(JSON.stringify({
      feedback: typeof data.feedback === 'string' ? data.feedback : 'Good start—add more specificity and measurable outcomes.',
      score: typeof data.score === 'number' ? Math.max(0, Math.min(100, Math.round(data.score))) : 70,
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
