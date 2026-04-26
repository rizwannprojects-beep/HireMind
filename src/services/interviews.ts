import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { logActivity } from "@/services/activity";

export type Interview = Tables<"interviews">;

type InterviewFeedbackItem = {
  question: string;
  answer: string;
  feedback: string;
  score: number;
};

function asQuestions(value: Interview["questions"]) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function asFeedback(value: Interview["feedback"]) {
  return Array.isArray(value) ? (value as InterviewFeedbackItem[]) : [];
}

function asAnswers(value: Interview["answers"]) {
  return Array.isArray(value) ? value : [];
}

export async function listInterviews(limit = 8) {
  const { data, error } = await supabase
    .from("interviews")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data ?? [];
}

export async function startInterviewSession({
  userId,
  role,
  experienceLevel,
}: {
  userId: string;
  role: string;
  experienceLevel: string;
}) {
  const { data, error } = await supabase.functions.invoke("interview-chat", {
    body: {
      action: "start",
      role,
      experienceLevel,
    },
  });

  if (error) throw error;

  const questions = Array.isArray(data?.questions) ? data.questions : [];
  const title = typeof data?.title === "string" ? data.title : `${role} interview`;

  const { data: created, error: insertError } = await supabase
    .from("interviews")
    .insert({
      user_id: userId,
      title,
      role,
      experience_level: experienceLevel,
      status: "in_progress",
      questions,
      answers: [],
      feedback: [],
      current_question_index: 0,
      started_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (insertError) throw insertError;

  await logActivity({
    user_id: userId,
    type: "interview_started",
    title: `Started ${title}`,
    description: `${role} practice session is live.`,
    entity_id: created.id,
    entity_type: "interview",
    metadata: { role, experienceLevel },
  }).catch(() => undefined);

  return created;
}

export async function submitInterviewAnswer(interview: Interview, answer: string) {
  const questions = asQuestions(interview.questions);
  const currentQuestion = questions[interview.current_question_index];

  if (!currentQuestion) {
    throw new Error("No active question found for this interview.");
  }

  const { data, error } = await supabase.functions.invoke("interview-chat", {
    body: {
      action: "evaluate",
      role: interview.role,
      experienceLevel: interview.experience_level,
      question: currentQuestion,
      answer,
    },
  });

  if (error) throw error;

  const nextAnswers = [...asAnswers(interview.answers), { question: currentQuestion, answer }];
  const nextFeedback = [
    ...asFeedback(interview.feedback),
    {
      question: currentQuestion,
      answer,
      feedback: typeof data?.feedback === "string" ? data.feedback : "No feedback returned.",
      score: typeof data?.score === "number" ? data.score : 0,
    },
  ];

  const nextIndex = interview.current_question_index + 1;
  const completed = nextIndex >= questions.length;
  const overallScore = Math.round(nextFeedback.reduce((sum, item) => sum + item.score, 0) / nextFeedback.length);

  const { data: updated, error: updateError } = await supabase
    .from("interviews")
    .update({
      answers: nextAnswers,
      feedback: nextFeedback,
      current_question_index: nextIndex,
      overall_score: overallScore,
      status: completed ? "completed" : "in_progress",
      completed_at: completed ? new Date().toISOString() : null,
    })
    .eq("id", interview.id)
    .select("*")
    .single();

  if (updateError) throw updateError;

  if (completed) {
    await logActivity({
      user_id: interview.user_id,
      type: "interview_completed",
      title: `Completed ${interview.title}`,
      description: `Overall score: ${overallScore}/100.`,
      entity_id: interview.id,
      entity_type: "interview",
      metadata: { overallScore },
    }).catch(() => undefined);
  }

  return updated;
}
