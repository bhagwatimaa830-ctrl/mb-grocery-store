export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      addresses: {
        Row: {
          address: string;
          created_at: string;
          id: string;
          label: string;
          name: string;
          phone: string;
          pincode: string;
          user_id: string;
        };
        Insert: {
          address: string;
          created_at?: string;
          id?: string;
          label?: string;
          name: string;
          phone: string;
          pincode: string;
          user_id: string;
        };
        Update: {
          address?: string;
          created_at?: string;
          id?: string;
          label?: string;
          name?: string;
          phone?: string;
          pincode?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      banners: {
        Row: {
          action_label: string;
          active: boolean;
          category_id: string | null;
          created_at: string;
          eyebrow: string;
          id: string;
          image_indexes: number[];
          image_url: string | null;
          placement: string;
          position: number;
          subtitle: string;
          title: string;
          tone: string;
        };
        Insert: {
          action_label?: string;
          active?: boolean;
          category_id?: string | null;
          created_at?: string;
          eyebrow?: string;
          id?: string;
          image_indexes?: number[];
          image_url?: string | null;
          placement?: string;
          position?: number;
          subtitle?: string;
          title: string;
          tone?: string;
        };
        Update: {
          action_label?: string;
          active?: boolean;
          category_id?: string | null;
          created_at?: string;
          eyebrow?: string;
          id?: string;
          image_indexes?: number[];
          image_url?: string | null;
          placement?: string;
          position?: number;
          subtitle?: string;
          title?: string;
          tone?: string;
        };
        Relationships: [
          {
            foreignKeyName: "banners_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      carts: {
        Row: {
          items: Json;
          user_id: string;
        };
        Insert: {
          items?: Json;
          user_id: string;
        };
        Update: {
          items?: Json;
          user_id?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          image_index: number;
          name: string;
          position: number;
          section: string;
          subcategories: Json;
          visible: boolean;
        };
        Insert: {
          id: string;
          image_index?: number;
          name: string;
          position?: number;
          section: string;
          subcategories?: Json;
          visible?: boolean;
        };
        Update: {
          id?: string;
          image_index?: number;
          name?: string;
          position?: number;
          section?: string;
          subcategories?: Json;
          visible?: boolean;
        };
        Relationships: [];
      };
      coupons: {
        Row: {
          active: boolean;
          code: string;
          expires_at: string | null;
          kind: string;
          max_discount: number;
          minimum: number;
          usage_limit: number | null;
          used_count: number;
          value: number;
        };
        Insert: {
          active?: boolean;
          code: string;
          expires_at?: string | null;
          kind?: string;
          max_discount?: number;
          minimum?: number;
          usage_limit?: number | null;
          used_count?: number;
          value: number;
        };
        Update: {
          active?: boolean;
          code?: string;
          expires_at?: string | null;
          kind?: string;
          max_discount?: number;
          minimum?: number;
          usage_limit?: number | null;
          used_count?: number;
          value?: number;
        };
        Relationships: [];
      };
      inventory_history: {
        Row: {
          actor_id: string | null;
          created_at: string;
          id: string;
          new_stock: number;
          previous_stock: number;
          variant_id: string;
        };
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          new_stock: number;
          previous_stock: number;
          variant_id: string;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          new_stock?: number;
          previous_stock?: number;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "inventory_history_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "variants";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          address: Json;
          coupon_code: string;
          created_at: string;
          delivery_fee: number;
          discount: number;
          id: string;
          items: Json;
          payment_method: string;
          payment_status: string;
          status: string;
          subtotal: number;
          total: number;
          user_id: string;
        };
        Insert: {
          address: Json;
          coupon_code?: string;
          created_at?: string;
          delivery_fee?: number;
          discount?: number;
          id?: string;
          items: Json;
          payment_method?: string;
          payment_status?: string;
          status?: string;
          subtotal: number;
          total: number;
          user_id: string;
        };
        Update: {
          address?: Json;
          coupon_code?: string;
          created_at?: string;
          delivery_fee?: number;
          discount?: number;
          id?: string;
          items?: Json;
          payment_method?: string;
          payment_status?: string;
          status?: string;
          subtotal?: number;
          total?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          category_id: string | null;
          created_at: string;
          description: string | null;
          id: string;
          image_url: string | null;
          is_active: boolean;
          mrp: number | null;
          name: string;
          price: number;
          stock: number;
          unit: string | null;
        };
        Insert: {
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          mrp?: number | null;
          name: string;
          price: number;
          stock?: number;
          unit?: string | null;
        };
        Update: {
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          mrp?: number | null;
          name?: string;
          price?: number;
          stock?: number;
          unit?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          display_name: string;
          id: string;
          phone: string;
          preferences: Json;
        };
        Insert: {
          display_name?: string;
          id: string;
          phone?: string;
          preferences?: Json;
        };
        Update: {
          display_name?: string;
          id?: string;
          phone?: string;
          preferences?: Json;
        };
        Relationships: [];
      };
      store_settings: {
        Row: {
          accepting_orders: boolean;
          cancellation_statuses: string[];
          contact_number: string;
          delivery_fee: number;
          eta: number;
          free_delivery_above: number;
          handling_fee: number;
          id: number;
          minimum_order: number;
          name: string;
          opening_hours: string;
          replacement_policy: string;
          serviceable_pincodes: string[];
          store_address: string;
        };
        Insert: {
          accepting_orders?: boolean;
          cancellation_statuses?: string[];
          contact_number?: string;
          delivery_fee?: number;
          eta?: number;
          free_delivery_above?: number;
          handling_fee?: number;
          id?: number;
          minimum_order?: number;
          name?: string;
          opening_hours?: string;
          replacement_policy?: string;
          serviceable_pincodes?: string[];
          store_address?: string;
        };
        Update: {
          accepting_orders?: boolean;
          cancellation_statuses?: string[];
          contact_number?: string;
          delivery_fee?: number;
          eta?: number;
          free_delivery_above?: number;
          handling_fee?: number;
          id?: number;
          minimum_order?: number;
          name?: string;
          opening_hours?: string;
          replacement_policy?: string;
          serviceable_pincodes?: string[];
          store_address?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      variants: {
        Row: {
          created_at: string;
          id: string;
          label: string;
          mrp: number | null;
          price: number;
          product_id: string;
          sku: string | null;
          stock: number;
        };
        Insert: {
          created_at?: string;
          id?: string;
          label: string;
          mrp?: number | null;
          price: number;
          product_id: string;
          sku?: string | null;
          stock?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          label?: string;
          mrp?: number | null;
          price?: number;
          product_id?: string;
          sku?: string | null;
          stock?: number;
        };
        Relationships: [
          {
            foreignKeyName: "variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      wishlists: {
        Row: {
          product_id: string;
          user_id: string;
        };
        Insert: {
          product_id: string;
          user_id: string;
        };
        Update: {
          product_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wishlists_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      cancel_order: { Args: { _id: string }; Returns: undefined };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      place_order: {
        Args: { _address: Json; _coupon?: string; _items: Json };
        Returns: string;
      };
      validate_coupon: {
        Args: { _code: string };
        Returns: {
          code: string;
          kind: string;
          max_discount: number;
          minimum: number;
          value: number;
        }[];
      };
    };
    Enums: {
      app_role: "admin" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const;
