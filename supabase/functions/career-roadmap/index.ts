const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

import { z } from 'https://deno.land/x/zod@v3.24.1/mod.ts';

const BodySchema = z.object({
  goal: z.string().min(1).max(300),
  horizonMonths: z.number().int().min(3).max(36).default(12),
  currentRole: z.string().max(200).optional().default(''),
  resumeText: z.string().max(20000).optional().default(''),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.flatten() }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const { goal, horizonMonths, currentRole, resumeText } = parsed.data;
    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) throw new Error('AI key not configured');

    const prompt = `Build a personalized career roadmap.

Goal: ${goal}
Horizon: ${horizonMonths} months
Current role: ${currentRole || 'unspecified'}
Resume: ${resumeText.slice(0, 8000) || '(none)'}

Return strict JSON:
{
  "summary": "2-3 sentence narrative overview",
  "milestones": [
    { "month": number, "title": string, "description": string, "skills": string[], "deliverables": string[], "category": "learning"|"project"|"networking"|"job-search"|"certification" }
  ]
}

Generate ${Math.min(8, Math.max(4, Math.round(horizonMonths / 2)))} milestones, evenly spaced across the horizon. Each milestone must be concrete and actionable.`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You are a senior career strategist. Output strict JSON only.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (aiResponse.status === 429) return new Response(JSON.stringify({ error: 'Rate limit reached.' }), { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    if (aiResponse.status === 402) return new Response(JSON.stringify({ error: 'AI credits exhausted.' }), { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    if (!aiResponse.ok) throw new Error(`AI request failed: ${aiResponse.status}`);

    const aiData = await aiResponse.json();
    const result = JSON.parse(aiData?.choices?.[0]?.message?.content ?? '{}');

    return new Response(JSON.stringify({
      summary: typeof result.summary === 'string' ? result.summary : '',
      milestones: Array.isArray(result.milestones) ? result.milestones : [],
    }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
