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
      client_acessos: {
        Row: {
          client_id: string
          created_at: string
          id: string
          login: string
          rede: string
          senha: string
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          login?: string
          rede: string
          senha?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          login?: string
          rede?: string
          senha?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_acessos_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          created_at: string
          id: string
          logo_url: string | null
          nome: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          logo_url?: string | null
          nome: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          logo_url?: string | null
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      cycles: {
        Row: {
          client_id: string
          created_at: string
          id: string
          magic_number: string
          mes_ano: string
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          magic_number: string
          mes_ano: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          magic_number?: string
          mes_ano?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cycles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverables: {
        Row: {
          created_at: string
          cycle_id: string
          id: string
          quantidade: number
          tipo: Database["public"]["Enums"]["deliverable_tipo"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          cycle_id: string
          id?: string
          quantidade?: number
          tipo: Database["public"]["Enums"]["deliverable_tipo"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          cycle_id?: string
          id?: string
          quantidade?: number
          tipo?: Database["public"]["Enums"]["deliverable_tipo"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliverables_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "cycles"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas: {
        Row: {
          client_id: string
          created_at: string
          descricao: string
          id: string
          link_arquivo_pronto: string
          link_drive: string
          link_roteiro: string
          mes_referente: string
          nome: string
          prazo: string
          responsavel_id: string | null
          status: string
          tempo_estimado: number
          tipo: string
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          descricao?: string
          id?: string
          link_arquivo_pronto?: string
          link_drive?: string
          link_roteiro?: string
          mes_referente?: string
          nome: string
          prazo: string
          responsavel_id?: string | null
          status?: string
          tempo_estimado?: number
          tipo?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          descricao?: string
          id?: string
          link_arquivo_pronto?: string
          link_drive?: string
          link_roteiro?: string
          mes_referente?: string
          nome?: string
          prazo?: string
          responsavel_id?: string | null
          status?: string
          tempo_estimado?: number
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_pages: {
        Row: {
          client_id: string
          content: string
          created_at: string
          id: string
          parent_id: string | null
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          client_id: string
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_pages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_pages_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "onboarding_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          cargo: string | null
          created_at: string
          id: string
          nome: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cargo?: string | null
          created_at?: string
          id?: string
          nome: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cargo?: string | null
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          created_at: string
          deliverable_id: string
          etapa: Database["public"]["Enums"]["task_etapa"]
          id: string
          responsavel_id: string | null
          status: Database["public"]["Enums"]["task_status"]
          tempo_estimado: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          deliverable_id: string
          etapa: Database["public"]["Enums"]["task_etapa"]
          id?: string
          responsavel_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          tempo_estimado?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          deliverable_id?: string
          etapa?: Database["public"]["Enums"]["task_etapa"]
          id?: string
          responsavel_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          tempo_estimado?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_deliverable_id_fkey"
            columns: ["deliverable_id"]
            isOneToOne: false
            referencedRelation: "deliverables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tata_entries: {
        Row: {
          categoria: string
          client_id: string
          created_at: string
          dia_semana: number
          id: string
          semana_inicio: string
          status: string
          updated_at: string
        }
        Insert: {
          categoria: string
          client_id: string
          created_at?: string
          dia_semana: number
          id?: string
          semana_inicio: string
          status?: string
          updated_at?: string
        }
        Update: {
          categoria?: string
          client_id?: string
          created_at?: string
          dia_semana?: number
          id?: string
          semana_inicio?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tata_entries_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      time_logs: {
        Row: {
          data_registro: string
          horas_realizadas: number
          id: string
          source_id: string
          source_type: string
          user_id: string
        }
        Insert: {
          data_registro?: string
          horas_realizadas: number
          id?: string
          source_id: string
          source_type?: string
          user_id: string
        }
        Update: {
          data_registro?: string
          horas_realizadas?: number
          id?: string
          source_id?: string
          source_type?: string
          user_id?: string
        }
        Relationships: []
      }
      time_tracking: {
        Row: {
          created_at: string
          demanda_id: string
          duration_minutes: number | null
          id: string
          profile_id: string
          started_at: string
          stopped_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          demanda_id: string
          duration_minutes?: number | null
          id?: string
          profile_id: string
          started_at?: string
          stopped_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          demanda_id?: string
          duration_minutes?: number | null
          id?: string
          profile_id?: string
          started_at?: string
          stopped_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_tracking_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "demandas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_tracking_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "operador"
      deliverable_tipo: "video" | "site" | "trafego" | "arte"
      task_etapa:
        | "planejamento"
        | "gravacao"
        | "drive"
        | "edicao"
        | "revisao"
        | "aprovacao"
        | "ajuste"
        | "programacao"
        | "concluido"
      task_status: "pendente" | "concluido"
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
      app_role: ["admin", "operador"],
      deliverable_tipo: ["video", "site", "trafego", "arte"],
      task_etapa: [
        "planejamento",
        "gravacao",
        "drive",
        "edicao",
        "revisao",
        "aprovacao",
        "ajuste",
        "programacao",
        "concluido",
      ],
      task_status: ["pendente", "concluido"],
    },
  },
} as const
