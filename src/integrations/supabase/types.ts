export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activity_events: {
        Row: {
          created_at: string
          description: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          metadata: Json
          title: string
          type: Database["public"]["Enums"]["activity_type"]
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json
          title: string
          type: Database["public"]["Enums"]["activity_type"]
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json
          title?: string
          type?: Database["public"]["Enums"]["activity_type"]
          user_id?: string
        }
        Relationships: []
      }
      career_roadmaps: {
        Row: {
          created_at: string
          goal: string
          horizon_months: number
          id: string
          milestones: Json
          summary: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          goal: string
          horizon_months?: number
          id?: string
          milestones?: Json
          summary?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          goal?: string
          horizon_months?: number
          id?: string
          milestones?: Json
          summary?: string | null
          user_id?: string
        }
        Relationships: []
      }
      cover_letters: {
        Row: {
          body: string
          company_name: string
          created_at: string
          id: string
          job_description: string | null
          job_title: string
          resume_id: string | null
          tone: string
          updated_at: string
          user_id: string
        }
        Insert: {
          body: string
          company_name: string
          created_at?: string
          id?: string
          job_description?: string | null
          job_title: string
          resume_id?: string | null
          tone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          company_name?: string
          created_at?: string
          id?: string
          job_description?: string | null
          job_title?: string
          resume_id?: string | null
          tone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      interviews: {
        Row: {
          answers: Json
          completed_at: string | null
          created_at: string
          current_question_index: number
          experience_level: string
          feedback: Json
          id: string
          overall_score: number | null
          questions: Json
          role: string
          started_at: string | null
          status: Database["public"]["Enums"]["interview_status"]
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          answers?: Json
          completed_at?: string | null
          created_at?: string
          current_question_index?: number
          experience_level: string
          feedback?: Json
          id?: string
          overall_score?: number | null
          questions?: Json
          role: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["interview_status"]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: Json
          completed_at?: string | null
          created_at?: string
          current_question_index?: number
          experience_level?: string
          feedback?: Json
          id?: string
          overall_score?: number | null
          questions?: Json
          role?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["interview_status"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      job_listings: {
        Row: {
          apply_url: string | null
          company_name: string
          created_at: string
          description: string
          experience_level: string
          id: string
          location: string
          nice_to_have: string[]
          posted_at: string
          remote: boolean
          required_skills: string[]
          role: string
          salary_max: number | null
          salary_min: number | null
        }
        Insert: {
          apply_url?: string | null
          company_name: string
          created_at?: string
          description: string
          experience_level?: string
          id?: string
          location: string
          nice_to_have?: string[]
          posted_at?: string
          remote?: boolean
          required_skills?: string[]
          role: string
          salary_max?: number | null
          salary_min?: number | null
        }
        Update: {
          apply_url?: string | null
          company_name?: string
          created_at?: string
          description?: string
          experience_level?: string
          id?: string
          location?: string
          nice_to_have?: string[]
          posted_at?: string
          remote?: boolean
          required_skills?: string[]
          role?: string
          salary_max?: number | null
          salary_min?: number | null
        }
        Relationships: []
      }
      jobs: {
        Row: {
          applied_at: string | null
          board_position: number
          company_name: string
          created_at: string
          id: string
          job_url: string | null
          location: string | null
          notes: string | null
          role: string
          status: Database["public"]["Enums"]["job_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          applied_at?: string | null
          board_position?: number
          company_name: string
          created_at?: string
          id?: string
          job_url?: string | null
          location?: string | null
          notes?: string | null
          role: string
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          applied_at?: string | null
          board_position?: number
          company_name?: string
          created_at?: string
          id?: string
          job_url?: string | null
          location?: string | null
          notes?: string | null
          role?: string
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      portfolios: {
        Row: {
          about: string | null
          created_at: string
          email: string | null
          experience: Json
          full_name: string
          headline: string | null
          id: string
          location: string | null
          projects: Json
          skills: string[]
          slug: string
          socials: Json
          theme: string
          updated_at: string
          user_id: string
        }
        Insert: {
          about?: string | null
          created_at?: string
          email?: string | null
          experience?: Json
          full_name: string
          headline?: string | null
          id?: string
          location?: string | null
          projects?: Json
          skills?: string[]
          slug: string
          socials?: Json
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          about?: string | null
          created_at?: string
          email?: string | null
          experience?: Json
          full_name?: string
          headline?: string | null
          id?: string
          location?: string | null
          projects?: Json
          skills?: string[]
          slug?: string
          socials?: Json
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          experience_level: string | null
          full_name: string | null
          headline: string | null
          id: string
          onboarding_complete: boolean
          target_role: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          experience_level?: string | null
          full_name?: string | null
          headline?: string | null
          id: string
          onboarding_complete?: boolean
          target_role?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          experience_level?: string | null
          full_name?: string | null
          headline?: string | null
          id?: string
          onboarding_complete?: boolean
          target_role?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      resumes: {
        Row: {
          analysis_status: string
          ats_score: number | null
          created_at: string
          file_name: string
          file_path: string
          file_size_bytes: number | null
          id: string
          improvement_tips: string[]
          missing_keywords: string[]
          parsed_text: string | null
          strengths: string[]
          title: string
          updated_at: string
          user_id: string
          weaknesses: string[]
        }
        Insert: {
          analysis_status?: string
          ats_score?: number | null
          created_at?: string
          file_name: string
          file_path: string
          file_size_bytes?: number | null
          id?: string
          improvement_tips?: string[]
          missing_keywords?: string[]
          parsed_text?: string | null
          strengths?: string[]
          title: string
          updated_at?: string
          user_id: string
          weaknesses?: string[]
        }
        Update: {
          analysis_status?: string
          ats_score?: number | null
          created_at?: string
          file_name?: string
          file_path?: string
          file_size_bytes?: number | null
          id?: string
          improvement_tips?: string[]
          missing_keywords?: string[]
          parsed_text?: string | null
          strengths?: string[]
          title?: string
          updated_at?: string
          user_id?: string
          weaknesses?: string[]
        }
        Relationships: []
      }
      saved_jobs: {
        Row: {
          created_at: string
          id: string
          job_listing_id: string
          match_reasons: string[]
          match_score: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          job_listing_id: string
          match_reasons?: string[]
          match_score?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          job_listing_id?: string
          match_reasons?: string[]
          match_score?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_jobs_job_listing_id_fkey"
            columns: ["job_listing_id"]
            isOneToOne: false
            referencedRelation: "job_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      skill_gaps: {
        Row: {
          created_at: string
          current_skills: string[]
          id: string
          learning_suggestions: Json
          missing_skills: string[]
          readiness_score: number | null
          strengths: string[]
          target_role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_skills?: string[]
          id?: string
          learning_suggestions?: Json
          missing_skills?: string[]
          readiness_score?: number | null
          strengths?: string[]
          target_role: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_skills?: string[]
          id?: string
          learning_suggestions?: Json
          missing_skills?: string[]
          readiness_score?: number | null
          strengths?: string[]
          target_role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      activity_type:
        | "resume_uploaded"
        | "resume_analyzed"
        | "interview_started"
        | "interview_completed"
        | "job_created"
        | "job_updated"
        | "job_deleted"
        | "profile_updated"
        | "cover_letter_generated"
        | "job_saved"
        | "skill_gap_analyzed"
        | "roadmap_generated"
        | "portfolio_generated"
      interview_status: "draft" | "in_progress" | "completed"
      job_status: "applied" | "interview" | "offer" | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      activity_type: [
        "resume_uploaded",
        "resume_analyzed",
        "interview_started",
        "interview_completed",
        "job_created",
        "job_updated",
        "job_deleted",
        "profile_updated",
        "cover_letter_generated",
        "job_saved",
        "skill_gap_analyzed",
        "roadmap_generated",
        "portfolio_generated",
      ],
      interview_status: ["draft", "in_progress", "completed"],
      job_status: ["applied", "interview", "offer", "rejected"],
    },
  },
} as const
