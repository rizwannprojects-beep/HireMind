const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

import { z } from 'https://deno.land/x/zod@v3.24.1/mod.ts';

const BodySchema = z.object({
  targetRole: z.string().min(1).max(200),
  resumeText: z.string().min(20).max(20000),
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
    const { targetRole, resumeText } = parsed.data;
    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) throw new Error('AI key not configured');

    const prompt = `Analyze this resume against the target role "${targetRole}".

Return strict JSON with keys:
- current_skills: string[] (5-12 skills clearly demonstrated in resume)
- strengths: string[] (3-5 strongest assets for this role)
- missing_skills: string[] (5-10 skills the role typically requires that are missing)
- learning_suggestions: array of objects { skill: string, resource: string, type: "course"|"book"|"project"|"certification", duration: string }
- readiness_score: integer 0-100

Resume:
${resumeText.slice(0, 16000)}`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You output strict JSON only. Be specific and practical.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (aiResponse.status === 429) return new Response(JSON.stringify({ error: 'Rate limit reached.' }), { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    if (aiResponse.status === 402) return new Response(JSON.stringify({ error: 'AI credits exhausted.' }), { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    if (!aiResponse.ok) throw new Error(`AI request failed: ${aiResponse.status}`);

    const aiData = await aiResponse.json();
    const analysis = JSON.parse(aiData?.choices?.[0]?.message?.content ?? '{}');

    return new Response(JSON.stringify({
      current_skills: Array.isArray(analysis.current_skills) ? analysis.current_skills : [],
      strengths: Array.isArray(analysis.strengths) ? analysis.strengths : [],
      missing_skills: Array.isArray(analysis.missing_skills) ? analysis.missing_skills : [],
      learning_suggestions: Array.isArray(analysis.learning_suggestions) ? analysis.learning_suggestions : [],
      readiness_score: typeof analysis.readiness_score === 'number' ? Math.max(0, Math.min(100, Math.round(analysis.readiness_score))) : 0,
    }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
