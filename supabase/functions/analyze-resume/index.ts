const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://deno.land/x/zod@v3.24.1/mod.ts';

const BodySchema = z.object({
  resumeId: z.string().uuid(),
  parsedText: z.string().min(50),
  title: z.string().min(1),
  targetRole: z.string().nullable().optional(),
});

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.flatten() }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { resumeId, parsedText, title, targetRole } = parsed.data;
    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) throw new Error('AI key is not configured.');

    const prompt = `You are an expert ATS resume reviewer. Analyze the following resume text for the target role. Return strict JSON with keys: ats_score (0-100 integer), strengths (string[]), weaknesses (string[]), missing_keywords (string[]), improvement_tips (string[]). Keep each list between 3 and 6 concise items. Target role: ${targetRole ?? 'General professional role'}

Resume title: ${title}

Resume text:
${parsedText.slice(0, 18000)}`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'You output valid JSON only. Be precise, practical, and recruiter-grade.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!aiResponse.ok) {
      throw new Error(`AI request failed with status ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const content = aiData?.choices?.[0]?.message?.content;
    const analysis = JSON.parse(content ?? '{}');

    const updatePayload = {
      ats_score: typeof analysis.ats_score === 'number' ? Math.max(0, Math.min(100, Math.round(analysis.ats_score))) : 0,
      strengths: Array.isArray(analysis.strengths) ? analysis.strengths : [],
      weaknesses: Array.isArray(analysis.weaknesses) ? analysis.weaknesses : [],
      missing_keywords: Array.isArray(analysis.missing_keywords) ? analysis.missing_keywords : [],
      improvement_tips: Array.isArray(analysis.improvement_tips) ? analysis.improvement_tips : [],
      analysis_status: 'completed',
      parsed_text: parsedText,
    };

    const { data: resume, error } = await supabase
      .from('resumes')
      .update(updatePayload)
      .eq('id', resumeId)
      .select('*')
      .single();

    if (error) throw error;

    return new Response(JSON.stringify({ resume }), {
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
