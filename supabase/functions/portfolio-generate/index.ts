const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

import { z } from 'https://deno.land/x/zod@v3.24.1/mod.ts';

const BodySchema = z.object({
  fullName: z.string().min(1).max(200),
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
    const { fullName, resumeText } = parsed.data;
    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) throw new Error('AI key not configured');

    const prompt = `Extract portfolio sections from this resume for ${fullName}.

Return strict JSON:
{
  "headline": "short tagline like 'Senior Frontend Engineer · Building delightful product experiences'",
  "about": "compelling 80-120 word bio in first person",
  "skills": string[] (8-15 skills),
  "projects": [{ "name": string, "description": string (40-80 words), "tech": string[], "link": string | null }] (3-5 projects, infer from resume; if none, generate plausible ones based on the skills),
  "experience": [{ "company": string, "role": string, "period": string, "highlights": string[] }] (most recent 3),
  "location": string | null,
  "email": string | null
}

Resume:
${resumeText.slice(0, 16000)}`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You build portfolio websites. Output strict JSON only.' },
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
      headline: typeof result.headline === 'string' ? result.headline : '',
      about: typeof result.about === 'string' ? result.about : '',
      skills: Array.isArray(result.skills) ? result.skills : [],
      projects: Array.isArray(result.projects) ? result.projects : [],
      experience: Array.isArray(result.experience) ? result.experience : [],
      location: typeof result.location === 'string' ? result.location : null,
      email: typeof result.email === 'string' ? result.email : null,
    }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
