const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

import { z } from 'https://deno.land/x/zod@v3.24.1/mod.ts';

const BodySchema = z.object({
  jobTitle: z.string().min(1).max(200),
  companyName: z.string().min(1).max(200),
  jobDescription: z.string().max(8000).optional().default(''),
  tone: z.enum(['professional', 'enthusiastic', 'concise', 'friendly']).default('professional'),
  resumeText: z.string().max(20000).optional().default(''),
  applicantName: z.string().max(200).optional().default(''),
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
    const { jobTitle, companyName, jobDescription, tone, resumeText, applicantName } = parsed.data;
    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) throw new Error('AI key not configured');

    const prompt = `Write a tailored cover letter for ${applicantName || 'the candidate'} applying to "${jobTitle}" at ${companyName}.

Tone: ${tone}.
Length: 250-320 words, 3-4 short paragraphs, no greeting placeholders like [Hiring Manager] — start with "Dear ${companyName} Hiring Team,".
End with "Sincerely,\\n${applicantName || 'The Candidate'}".
Reference 2-3 specific skills/experiences from the resume that map to the job.
Avoid clichés like "I am writing to apply".
Output only the letter body — no markdown, no headers, no commentary.

Job description:
${jobDescription || '(none provided)'}

Resume excerpt:
${resumeText.slice(0, 6000) || '(no resume provided — write a strong general letter for the role)'}`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: 'You are a senior career coach who writes recruiter-grade cover letters.' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (aiResponse.status === 429) {
      return new Response(JSON.stringify({ error: 'Rate limit reached. Please retry shortly.' }), {
        status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (aiResponse.status === 402) {
      return new Response(JSON.stringify({ error: 'AI credits exhausted. Add credits in Workspace settings.' }), {
        status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (!aiResponse.ok) throw new Error(`AI request failed: ${aiResponse.status}`);

    const aiData = await aiResponse.json();
    const body = (aiData?.choices?.[0]?.message?.content ?? '').trim();
    if (!body) throw new Error('Empty cover letter returned');

    return new Response(JSON.stringify({ body }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
