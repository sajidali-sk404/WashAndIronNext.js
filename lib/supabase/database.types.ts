export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      addresses: {
        Row: {
          building: string | null
          created_at: string
          customer_id: string
          deleted_at: string | null
          district: string
          id: string
          label: string | null
          latitude: number | null
          longitude: number | null
          notes: string | null
          street: string
          zone_id: string
        }
        ComputedFields: never
        Insert: {
          building?: string | null
          created_at?: string
          customer_id?: string
          deleted_at?: string | null
          district: string
          id?: string
          label?: string | null
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          street: string
          zone_id: string
        }
        Update: {
          building?: string | null
          created_at?: string
          customer_id?: string
          deleted_at?: string | null
          district?: string
          id?: string
          label?: string | null
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          street?: string
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_customer_id_fkey"
            columns: ["customer_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "addresses_zone_id_fkey"
            columns: ["zone_id"]
            referencedRelation: "zones"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
          row_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          row_id: string
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          row_id?: string
          table_name?: string
        }
        Relationships: []
      }
      bags: {
        Row: {
          created_at: string
          id: string
          order_id: string
          seal_code: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          order_id: string
          seal_code: string
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          seal_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "bags_order_id_fkey"
            columns: ["order_id"]
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name_ar: string
          name_en: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name_ar: string
          name_en: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name_ar?: string
          name_en?: string
        }
        Relationships: []
      }
      complaints: {
        Row: {
          closed_at: string | null
          created_at: string
          customer_id: string
          id: string
          message: string
          order_id: string
          response: string | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          customer_id: string
          id: string
          message: string
          order_id: string
          response?: string | null
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          message?: string
          order_id?: string
          response?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "complaints_customer_id_fkey"
            columns: ["customer_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_order_id_fkey"
            columns: ["order_id"]
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      confirmations: {
        Row: {
          confirmed_by: string
          created_at: string
          id: string
          order_id: string
          revision: number
          snapshot: NonNullable<Json>
          total_halalas: number
        }
        ComputedFields: never
        Insert: {
          confirmed_by: string
          created_at?: string
          id?: string
          order_id: string
          revision: number
          snapshot: NonNullable<Json>
          total_halalas: number
        }
        Update: {
          confirmed_by?: string
          created_at?: string
          id?: string
          order_id?: string
          revision?: number
          snapshot?: NonNullable<Json>
          total_halalas?: number
        }
        Relationships: [
          {
            foreignKeyName: "confirmations_confirmed_by_fkey"
            columns: ["confirmed_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "confirmations_order_id_fkey"
            columns: ["order_id"]
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      device_tokens: {
        Row: {
          created_at: string
          id: string
          platform: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          platform: string
          token: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_tokens_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_halalas: number
          created_at: string
          id: string
          issued_at: string | null
          kind: Database["public"]["Enums"]["invoice_kind"]
          order_id: string
          provider_ref: string | null
          refund_id: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          vat_halalas: number
        }
        ComputedFields: never
        Insert: {
          amount_halalas: number
          created_at?: string
          id?: string
          issued_at?: string | null
          kind: Database["public"]["Enums"]["invoice_kind"]
          order_id: string
          provider_ref?: string | null
          refund_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          vat_halalas: number
        }
        Update: {
          amount_halalas?: number
          created_at?: string
          id?: string
          issued_at?: string | null
          kind?: Database["public"]["Enums"]["invoice_kind"]
          order_id?: string
          provider_ref?: string | null
          refund_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          vat_halalas?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_order_id_fkey"
            columns: ["order_id"]
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_refund_id_fkey"
            columns: ["refund_id"]
            referencedRelation: "refunds"
            referencedColumns: ["id"]
          },
        ]
      }
      item_issues: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision: Database["public"]["Enums"]["issue_decision"] | null
          id: string
          item_id: string
          kind: Database["public"]["Enums"]["issue_kind"]
          note: string | null
          order_id: string
          photo_paths: string[]
          reported_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: Database["public"]["Enums"]["issue_decision"] | null
          id: string
          item_id: string
          kind: Database["public"]["Enums"]["issue_kind"]
          note?: string | null
          order_id: string
          photo_paths?: string[]
          reported_by: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: Database["public"]["Enums"]["issue_decision"] | null
          id?: string
          item_id?: string
          kind?: Database["public"]["Enums"]["issue_kind"]
          note?: string | null
          order_id?: string
          photo_paths?: string[]
          reported_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_issues_decided_by_fkey"
            columns: ["decided_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_issues_item_id_fkey"
            columns: ["item_id"]
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_issues_order_id_fkey"
            columns: ["order_id"]
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_issues_reported_by_fkey"
            columns: ["reported_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      item_photos: {
        Row: {
          created_at: string
          id: string
          item_id: string
          order_id: string
          storage_path: string
          uploaded_by: string
          version: number
          view_no: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          item_id: string
          order_id: string
          storage_path: string
          uploaded_by: string
          version: number
          view_no?: number
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          order_id?: string
          storage_path?: string
          uploaded_by?: string
          version?: number
          view_no?: number
        }
        Relationships: [
          {
            foreignKeyName: "item_photos_item_id_fkey"
            columns: ["item_id"]
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_photos_order_id_fkey"
            columns: ["order_id"]
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      item_types: {
        Row: {
          active: boolean
          created_at: string
          id: string
          image_path: string | null
          name_ar: string
          name_en: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          image_path?: string | null
          name_ar: string
          name_en: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          image_path?: string | null
          name_ar?: string
          name_en?: string
          sort_order?: number
        }
        Relationships: []
      }
      order_events: {
        Row: {
          actor_id: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["order_status"] | null
          id: string
          note: string | null
          order_id: string
          seq: number
          to_status: Database["public"]["Enums"]["order_status"]
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: string
          note?: string | null
          order_id: string
          seq?: never
          to_status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: string
          note?: string | null
          order_id?: string
          seq?: never
          to_status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          bag_id: string | null
          condition_note: string | null
          conditions: string[]
          count_only: boolean
          created_at: string
          created_by: string
          id: string
          item_type_id: string
          order_id: string
          removed_at: string | null
          returned_at: string | null
          unit_price_halalas: number
        }
        ComputedFields: never
        Insert: {
          bag_id?: string | null
          condition_note?: string | null
          conditions?: string[]
          count_only?: boolean
          created_at?: string
          created_by: string
          id: string
          item_type_id: string
          order_id: string
          removed_at?: string | null
          returned_at?: string | null
          unit_price_halalas: number
        }
        Update: {
          bag_id?: string | null
          condition_note?: string | null
          conditions?: string[]
          count_only?: boolean
          created_at?: string
          created_by?: string
          id?: string
          item_type_id?: string
          order_id?: string
          removed_at?: string | null
          returned_at?: string | null
          unit_price_halalas?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_bag_id_fkey"
            columns: ["bag_id"]
            referencedRelation: "bags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_item_type_id_fkey"
            columns: ["item_type_id"]
            referencedRelation: "item_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: NonNullable<Json>
          branch_id: string
          business: Json | null
          cancel_reason: string | null
          capture_route: Database["public"]["Enums"]["capture_route"] | null
          confirmed_revision: number | null
          created_at: string
          customer_id: string
          delivered_at: string | null
          delivery_fee_halalas: number
          estimate: NonNullable<Json>
          estimated_total_halalas: number
          id: string
          items_revision: number
          notes: string | null
          order_number: string
          organization_id: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          pickup_date: string
          pickup_slot_id: string
          price_list_id: string
          service_id: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal_halalas: number
          total_halalas: number
          updated_at: string
          zone_id: string
        }
        ComputedFields: never
        Insert: {
          address: NonNullable<Json>
          branch_id: string
          business?: Json | null
          cancel_reason?: string | null
          capture_route?: Database["public"]["Enums"]["capture_route"] | null
          confirmed_revision?: number | null
          created_at?: string
          customer_id: string
          delivered_at?: string | null
          delivery_fee_halalas: number
          estimate: NonNullable<Json>
          estimated_total_halalas: number
          id?: string
          items_revision?: number
          notes?: string | null
          order_number?: string
          organization_id?: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          pickup_date: string
          pickup_slot_id: string
          price_list_id: string
          service_id: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_halalas?: number
          total_halalas: number
          updated_at?: string
          zone_id: string
        }
        Update: {
          address?: NonNullable<Json>
          branch_id?: string
          business?: Json | null
          cancel_reason?: string | null
          capture_route?: Database["public"]["Enums"]["capture_route"] | null
          confirmed_revision?: number | null
          created_at?: string
          customer_id?: string
          delivered_at?: string | null
          delivery_fee_halalas?: number
          estimate?: NonNullable<Json>
          estimated_total_halalas?: number
          id?: string
          items_revision?: number
          notes?: string | null
          order_number?: string
          organization_id?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          pickup_date?: string
          pickup_slot_id?: string
          price_list_id?: string
          service_id?: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_halalas?: number
          total_halalas?: number
          updated_at?: string
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_branch_id_fkey"
            columns: ["branch_id"]
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_organization_id_fkey"
            columns: ["organization_id"]
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_pickup_slot_id_fkey"
            columns: ["pickup_slot_id"]
            referencedRelation: "time_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_price_list_id_fkey"
            columns: ["price_list_id"]
            referencedRelation: "price_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_service_id_fkey"
            columns: ["service_id"]
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_zone_id_fkey"
            columns: ["zone_id"]
            referencedRelation: "zones"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          cr_number: string
          created_at: string
          id: string
          name: string
          owner_id: string
          vat_number: string | null
        }
        ComputedFields: never
        Insert: {
          cr_number: string
          created_at?: string
          id?: string
          name: string
          owner_id?: string
          vat_number?: string | null
        }
        Update: {
          cr_number?: string
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          vat_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_owner_id_fkey"
            columns: ["owner_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      outbox: {
        Row: {
          attempts: number
          created_at: string
          dedupe_key: string
          id: string
          last_error: string | null
          next_attempt_at: string
          payload: NonNullable<Json>
          processed_at: string | null
          topic: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          dedupe_key: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          payload: NonNullable<Json>
          processed_at?: string | null
          topic: string
        }
        Update: {
          attempts?: number
          created_at?: string
          dedupe_key?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          topic?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_halalas: number
          created_at: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id: string
          paid_at: string | null
          provider: string | null
          provider_payment_id: string | null
          recorded_by: string | null
          status: Database["public"]["Enums"]["payment_status"]
        }
        ComputedFields: never
        Insert: {
          amount_halalas: number
          created_at?: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id: string
          paid_at?: string | null
          provider?: string | null
          provider_payment_id?: string | null
          recorded_by?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Update: {
          amount_halalas?: number
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          order_id?: string
          paid_at?: string | null
          provider?: string | null
          provider_payment_id?: string | null
          recorded_by?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_recorded_by_fkey"
            columns: ["recorded_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      price_list_entries: {
        Row: {
          created_at: string
          id: string
          item_type_id: string
          price_halalas: number
          price_list_id: string
          service_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_type_id: string
          price_halalas: number
          price_list_id: string
          service_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_type_id?: string
          price_halalas?: number
          price_list_id?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_list_entries_item_type_id_fkey"
            columns: ["item_type_id"]
            referencedRelation: "item_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_list_entries_price_list_id_fkey"
            columns: ["price_list_id"]
            referencedRelation: "price_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_list_entries_service_id_fkey"
            columns: ["service_id"]
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      price_lists: {
        Row: {
          created_at: string
          delivery_fee_halalas: number
          effective_from: string
          id: string
          name: string
          published_at: string | null
          published_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_fee_halalas: number
          effective_from?: string
          id?: string
          name: string
          published_at?: string | null
          published_by?: string | null
        }
        Update: {
          created_at?: string
          delivery_fee_halalas?: number
          effective_from?: string
          id?: string
          name?: string
          published_at?: string | null
          published_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_lists_published_by_fkey"
            columns: ["published_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          locale: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          locale?: string
          phone?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          locale?: string
          phone?: string | null
        }
        Relationships: []
      }
      refunds: {
        Row: {
          amount_halalas: number
          created_at: string
          id: string
          issue_id: string | null
          order_id: string
          payment_id: string
          provider_refund_id: string | null
          status: Database["public"]["Enums"]["refund_status"]
        }
        ComputedFields: never
        Insert: {
          amount_halalas: number
          created_at?: string
          id?: string
          issue_id?: string | null
          order_id: string
          payment_id: string
          provider_refund_id?: string | null
          status?: Database["public"]["Enums"]["refund_status"]
        }
        Update: {
          amount_halalas?: number
          created_at?: string
          id?: string
          issue_id?: string | null
          order_id?: string
          payment_id?: string
          provider_refund_id?: string | null
          status?: Database["public"]["Enums"]["refund_status"]
        }
        Relationships: [
          {
            foreignKeyName: "refunds_issue_id_fkey"
            columns: ["issue_id"]
            referencedRelation: "item_issues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_order_id_fkey"
            columns: ["order_id"]
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      rider_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["job_kind"]
          order_id: string
          rider_id: string
          status: Database["public"]["Enums"]["job_status"]
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["job_kind"]
          order_id: string
          rider_id: string
          status?: Database["public"]["Enums"]["job_status"]
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["job_kind"]
          order_id?: string
          rider_id?: string
          status?: Database["public"]["Enums"]["job_status"]
        }
        Relationships: [
          {
            foreignKeyName: "rider_jobs_order_id_fkey"
            columns: ["order_id"]
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rider_jobs_rider_id_fkey"
            columns: ["rider_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          active: boolean
          code: string
          created_at: string
          id: string
          name_ar: string
          name_en: string
          sort_order: number
          turnaround_hours: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          id?: string
          name_ar: string
          name_en: string
          sort_order?: number
          turnaround_hours?: number | null
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          id?: string
          name_ar?: string
          name_en?: string
          sort_order?: number
          turnaround_hours?: number | null
        }
        Relationships: []
      }
      staff_members: {
        Row: {
          active: boolean
          branch_id: string | null
          created_at: string
          id: string
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          branch_id?: string | null
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          active?: boolean
          branch_id?: string | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_members_branch_id_fkey"
            columns: ["branch_id"]
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_members_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      time_slots: {
        Row: {
          active: boolean
          branch_id: string
          capacity: number
          created_at: string
          ends_at: string
          id: string
          starts_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          branch_id: string
          capacity: number
          created_at?: string
          ends_at: string
          id?: string
          starts_at: string
          weekday: number
        }
        Update: {
          active?: boolean
          branch_id?: string
          capacity?: number
          created_at?: string
          ends_at?: string
          id?: string
          starts_at?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "time_slots_branch_id_fkey"
            columns: ["branch_id"]
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      zones: {
        Row: {
          active: boolean
          branch_id: string
          created_at: string
          id: string
          latitude: number | null
          longitude: number | null
          name_ar: string
          name_en: string
          radius_m: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          branch_id: string
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name_ar: string
          name_en: string
          radius_m?: number | null
        }
        Update: {
          active?: boolean
          branch_id?: string
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name_ar?: string
          name_en?: string
          radius_m?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "zones_branch_id_fkey"
            columns: ["branch_id"]
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      amount_due: { Args: { p_order_id: string }; Returns: number }
      assign_rider: {
        Args: {
          p_kind: Database["public"]["Enums"]["job_kind"]
          p_order_id: string
          p_rider_id: string
        }
        Returns: undefined
      }
      available_slots: {
        Args: { p_days?: number; p_zone_id: string }
        Returns: {
          ends_at: string
          pickup_date: string
          remaining: number
          slot_id: string
          starts_at: string
        }[]
      }
      book_order: {
        Args: {
          p_address_id: string
          p_items: Json
          p_notes?: string
          p_order_id: string
          p_organization_id?: string
          p_payment_method: Database["public"]["Enums"]["payment_method"]
          p_pickup_date: string
          p_price_list_id: string
          p_service_id: string
          p_slot_id: string
        }
        Returns: Json
      }
      cancel_order: {
        Args: { p_order_id: string; p_reason?: string }
        Returns: undefined
      }
      claim_outbox: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          created_at: string
          dedupe_key: string
          id: string
          last_error: string | null
          next_attempt_at: string
          payload: NonNullable<Json>
          processed_at: string | null
          topic: string
        }[]
        SetofOptions: {
          from: "*"
          to: "outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      close_complaint: {
        Args: { p_id: string; p_response: string }
        Returns: undefined
      }
      complete_delivery: {
        Args: { p_code: string; p_order_id: string }
        Returns: Json
      }
      complete_outbox: {
        Args: { p_error?: string; p_id: string }
        Returns: undefined
      }
      confirm_order: {
        Args: { p_order_id: string; p_revision: number }
        Returns: undefined
      }
      create_payment: {
        Args: {
          p_customer_id: string
          p_order_id: string
          p_payment_id: string
        }
        Returns: Json
      }
      decide_issue: {
        Args: {
          p_decision: Database["public"]["Enums"]["issue_decision"]
          p_issue_id: string
        }
        Returns: undefined
      }
      delete_account: { Args: Record<PropertyKey, never>; Returns: undefined }
      expired_photos: {
        Args: { p_limit?: number }
        Returns: {
          photo_id: string
          storage_path: string
        }[]
      }
      file_complaint: {
        Args: { p_id: string; p_message: string; p_order_id: string }
        Returns: undefined
      }
      find_user_id_by_phone: { Args: { p_phone: string }; Returns: string }
      issue_delivery_code: { Args: { p_order_id: string }; Returns: string }
      mark_ready: { Args: { p_order_id: string }; Returns: undefined }
      mark_received: { Args: { p_order_id: string }; Returns: undefined }
      publish_price_list: { Args: { p_id: string }; Returns: undefined }
      purge_photo: { Args: { p_photo_id: string }; Returns: undefined }
      receive_bags: {
        Args: { p_bags: Json; p_order_id: string }
        Returns: undefined
      }
      record_cash_payment: {
        Args: { p_order_id: string; p_payment_id: string }
        Returns: number
      }
      record_cash_refund: { Args: { p_refund_id: string }; Returns: undefined }
      record_payment_result: {
        Args: {
          p_amount_halalas: number
          p_currency: string
          p_event_id?: string
          p_payment_id: string
          p_provider_payment_id: string
          p_status: Database["public"]["Enums"]["payment_status"]
        }
        Returns: string
      }
      register_issue_photo: {
        Args: { p_issue_id: string; p_photo_id: string }
        Returns: undefined
      }
      register_item_photo: {
        Args: { p_item_id: string; p_photo_id: string; p_view_no?: number }
        Returns: number
      }
      register_sms_send: { Args: { p_phone: string }; Returns: boolean }
      remove_item: { Args: { p_item_id: string }; Returns: undefined }
      report_issue: {
        Args: {
          p_issue_id: string
          p_item_id: string
          p_kind: Database["public"]["Enums"]["issue_kind"]
          p_note?: string
        }
        Returns: undefined
      }
      report_summary: {
        Args: { p_from: string; p_to: string }
        Returns: {
          branch_id: string
          delivered_total_halalas: number
          orders_booked: number
          orders_cancelled: number
          orders_delivered: number
        }[]
      }
      request_correction: {
        Args: { p_note?: string; p_order_id: string }
        Returns: undefined
      }
      request_invoice: { Args: { p_order_id: string }; Returns: string }
      resolve_issue: { Args: { p_issue_id: string }; Returns: undefined }
      save_price_list: {
        Args: {
          p_delivery_fee_halalas: number
          p_effective_from: string
          p_entries: Json
          p_id: string
          p_name: string
        }
        Returns: string
      }
      send_out_for_delivery: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      set_invoice_result: {
        Args: {
          p_invoice_id: string
          p_provider_ref: string
          p_succeeded: boolean
        }
        Returns: undefined
      }
      set_refund_result: {
        Args: {
          p_provider_refund_id: string
          p_refund_id: string
          p_succeeded: boolean
        }
        Returns: undefined
      }
      staff_order_detail: { Args: { p_order_id: string }; Returns: Json }
      staff_order_queue: {
        Args: Record<PropertyKey, never>
        Returns: {
          capture_route: Database["public"]["Enums"]["capture_route"]
          items_count: number
          items_revision: number
          open_issues: number
          order_id: string
          order_number: string
          pickup_date: string
          service_id: string
          status: Database["public"]["Enums"]["order_status"]
          updated_at: string
        }[]
      }
      start_itemizing: { Args: { p_order_id: string }; Returns: undefined }
      start_processing: { Args: { p_order_id: string }; Returns: undefined }
      submit_items: { Args: { p_order_id: string }; Returns: number }
      track_order: {
        Args: { p_order_number: string; p_phone: string }
        Returns: Json
      }
      upsert_item: {
        Args: {
          p_bag_id?: string
          p_condition_note?: string
          p_conditions?: string[]
          p_count_only?: boolean
          p_item_id: string
          p_item_type_id: string
          p_order_id: string
        }
        Returns: undefined
      }
      zone_at: {
        Args: { p_latitude: number; p_longitude: number }
        Returns: string
      }
    }
    Enums: {
      capture_route: "door" | "laundry"
      invoice_kind: "invoice" | "credit_note"
      invoice_status: "requested" | "issued" | "failed"
      issue_decision: "proceed" | "return" | "found"
      issue_kind: "stain" | "tear" | "damage" | "missing" | "other"
      job_kind: "pickup" | "delivery"
      job_status: "active" | "completed" | "cancelled"
      order_status:
        | "booked"
        | "rider_assigned"
        | "itemizing"
        | "awaiting_confirmation"
        | "confirmed"
        | "received"
        | "processing"
        | "ready"
        | "out_for_delivery"
        | "delivered"
        | "cancelled"
      payment_method: "online" | "cash"
      payment_status: "initiated" | "paid" | "failed"
      refund_status: "pending" | "succeeded" | "failed"
      staff_role:
        | "rider"
        | "laundry_staff"
        | "dispatcher"
        | "branch_manager"
        | "owner"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      capture_route: ["door", "laundry"],
      invoice_kind: ["invoice", "credit_note"],
      invoice_status: ["requested", "issued", "failed"],
      issue_decision: ["proceed", "return", "found"],
      issue_kind: ["stain", "tear", "damage", "missing", "other"],
      job_kind: ["pickup", "delivery"],
      job_status: ["active", "completed", "cancelled"],
      order_status: [
        "booked",
        "rider_assigned",
        "itemizing",
        "awaiting_confirmation",
        "confirmed",
        "received",
        "processing",
        "ready",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ],
      payment_method: ["online", "cash"],
      payment_status: ["initiated", "paid", "failed"],
      refund_status: ["pending", "succeeded", "failed"],
      staff_role: [
        "rider",
        "laundry_staff",
        "dispatcher",
        "branch_manager",
        "owner",
      ],
    },
  },
} as const
