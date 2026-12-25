
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "addresses": {
                  Row: {
                    "city": string,"created_at": string,"id": string,"is_default": boolean,"line1": string,"line2": string | null,"phone": string,"pincode": string,"recipient": string,"state": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city": string,"created_at"?: string,"id"?: string,"is_default"?: boolean,"line1": string,"line2"?: string | null,"phone": string,"pincode": string,"recipient": string,"state": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "city"?: string,"created_at"?: string,"id"?: string,"is_default"?: boolean,"line1"?: string,"line2"?: string | null,"phone"?: string,"pincode"?: string,"recipient"?: string,"state"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor": string | null,"after": Json | null,"before": Json | null,"created_at": string,"entity": string,"entity_id": string,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity": string,"entity_id": string,"id"?: never
                  }
                  Update: {
                    "action"?: string,"actor"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity"?: string,"entity_id"?: string,"id"?: never
                  }
                  Relationships: [
                    
                  ]
                },"banners": {
                  Row: {
                    "active": boolean,"body": string | null,"body_hi": string | null,"category_id": string | null,"created_at": string,"ends_at": string | null,"id": string,"image_path": string | null,"product_id": string | null,"sort": number,"starts_at": string,"title": string,"title_hi": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"body"?: string | null,"body_hi"?: string | null,"category_id"?: string | null,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"image_path"?: string | null,"product_id"?: string | null,"sort"?: number,"starts_at"?: string,"title": string,"title_hi"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"body"?: string | null,"body_hi"?: string | null,"category_id"?: string | null,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"image_path"?: string | null,"product_id"?: string | null,"sort"?: number,"starts_at"?: string,"title"?: string,"title_hi"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "banners_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "banners_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "banners_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"batch_costs": {
                  Row: {
                    "batch_id": string,"purchase_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id": string,"purchase_price": number
                  }
                  Update: {
                    "batch_id"?: string,"purchase_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "batch_costs_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: true
      referencedRelation: "batches"
      referencedColumns: ["id"]
    }
                  ]
                },"batches": {
                  Row: {
                    "batch_no": string,"created_at": string,"expiry": string,"id": string,"mrp": number,"product_id": string,"qty_on_hand": number,"qty_reserved": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_no": string,"created_at"?: string,"expiry": string,"id"?: string,"mrp": number,"product_id": string,"qty_on_hand"?: number,"qty_reserved"?: number,"updated_at"?: string
                  }
                  Update: {
                    "batch_no"?: string,"created_at"?: string,"expiry"?: string,"id"?: string,"mrp"?: number,"product_id"?: string,"qty_on_hand"?: number,"qty_reserved"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "batches_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "batches_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"brands": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"name": string,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name": string,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name"?: string,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"cart_items": {
                  Row: {
                    "product_id": string,"qty": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "product_id": string,"qty": number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "product_id"?: string,"qty"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cart_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "cart_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "active": boolean,"created_at": string,"description": string | null,"description_hi": string | null,"id": string,"name": string,"name_hi": string | null,"slug": string,"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"description"?: string | null,"description_hi"?: string | null,"id"?: string,"name": string,"name_hi"?: string | null,"slug": string,"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"description"?: string | null,"description_hi"?: string | null,"id"?: string,"name"?: string,"name_hi"?: string | null,"slug"?: string,"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"coupon_redemptions": {
                  Row: {
                    "coupon_id": string,"created_at": string,"order_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "coupon_id": string,"created_at"?: string,"order_id": string,"user_id": string
                  }
                  Update: {
                    "coupon_id"?: string,"created_at"?: string,"order_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "coupon_redemptions_coupon_id_fkey"
      columns: ["coupon_id"]
isOneToOne: false
      referencedRelation: "coupons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "coupon_redemptions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: true
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"coupons": {
                  Row: {
                    "active": boolean,"code": string,"created_at": string,"ends_at": string | null,"id": string,"max_discount": number | null,"min_subtotal": number,"per_user_limit": number,"starts_at": string,"type": Database["public"]['Enums']["coupon_type"],"updated_at": string,"usage_limit": number | null,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"code": string,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"max_discount"?: number | null,"min_subtotal"?: number,"per_user_limit"?: number,"starts_at"?: string,"type": Database["public"]['Enums']["coupon_type"],"updated_at"?: string,"usage_limit"?: number | null,"value": number
                  }
                  Update: {
                    "active"?: boolean,"code"?: string,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"max_discount"?: number | null,"min_subtotal"?: number,"per_user_limit"?: number,"starts_at"?: string,"type"?: Database["public"]['Enums']["coupon_type"],"updated_at"?: string,"usage_limit"?: number | null,"value"?: number
                  }
                  Relationships: [
                    
                  ]
                },"delivery_pincodes": {
                  Row: {
                    "active": boolean,"area": string | null,"cod_allowed": boolean,"eta_days": number,"fee": number,"free_above": number | null,"pincode": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"area"?: string | null,"cod_allowed"?: boolean,"eta_days"?: number,"fee"?: number,"free_above"?: number | null,"pincode": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"area"?: string | null,"cod_allowed"?: boolean,"eta_days"?: number,"fee"?: number,"free_above"?: number | null,"pincode"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"faqs": {
                  Row: {
                    "active": boolean,"answer": string,"answer_hi": string | null,"id": string,"question": string,"question_hi": string | null,"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"answer": string,"answer_hi"?: string | null,"id"?: string,"question": string,"question_hi"?: string | null,"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"answer"?: string,"answer_hi"?: string | null,"id"?: string,"question"?: string,"question_hi"?: string | null,"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"invoice_counters": {
                  Row: {
                    "fiscal_year": string,"last_no": number
                  }
                  ComputedFields: never
                  Insert: {
                    "fiscal_year": string,"last_no"?: number
                  }
                  Update: {
                    "fiscal_year"?: string,"last_no"?: number
                  }
                  Relationships: [
                    
                  ]
                },"invoices": {
                  Row: {
                    "cgst": number,"fiscal_year": string,"id": string,"igst": number,"invoice_no": string,"issued_at": string,"order_id": string,"seller": NonNullable<Json>,"sgst": number,"taxable": number,"total": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cgst"?: number,"fiscal_year": string,"id"?: string,"igst"?: number,"invoice_no": string,"issued_at"?: string,"order_id": string,"seller": NonNullable<Json>,"sgst"?: number,"taxable": number,"total": number
                  }
                  Update: {
                    "cgst"?: number,"fiscal_year"?: string,"id"?: string,"igst"?: number,"invoice_no"?: string,"issued_at"?: string,"order_id"?: string,"seller"?: NonNullable<Json>,"sgst"?: number,"taxable"?: number,"total"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: true
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "attempts": number,"channel": string,"created_at": string,"id": string,"last_error": string | null,"next_try_at": string,"order_id": string | null,"payload": NonNullable<Json>,"sent_at": string | null,"status": string,"template": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"channel": string,"created_at"?: string,"id"?: string,"last_error"?: string | null,"next_try_at"?: string,"order_id"?: string | null,"payload"?: NonNullable<Json>,"sent_at"?: string | null,"status"?: string,"template": string,"user_id"?: string | null
                  }
                  Update: {
                    "attempts"?: number,"channel"?: string,"created_at"?: string,"id"?: string,"last_error"?: string | null,"next_try_at"?: string,"order_id"?: string | null,"payload"?: NonNullable<Json>,"sent_at"?: string | null,"status"?: string,"template"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_events": {
                  Row: {
                    "actor": string | null,"created_at": string,"id": number,"order_id": string,"status": Database["public"]['Enums']["order_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor"?: string | null,"created_at"?: string,"id"?: never,"order_id": string,"status": Database["public"]['Enums']["order_status"]
                  }
                  Update: {
                    "actor"?: string | null,"created_at"?: string,"id"?: never,"order_id"?: string,"status"?: Database["public"]['Enums']["order_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "discount": number,"gst_rate": number,"hsn": string,"id": string,"line_total": number,"mrp": number,"name": string,"order_id": string,"pack_size": string,"product_id": string,"qty": number,"schedule": Database["public"]['Enums']["drug_schedule"],"tax": number,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "discount"?: number,"gst_rate": number,"hsn": string,"id"?: string,"line_total": number,"mrp": number,"name": string,"order_id": string,"pack_size": string,"product_id": string,"qty": number,"schedule": Database["public"]['Enums']["drug_schedule"],"tax"?: number,"unit_price": number
                  }
                  Update: {
                    "discount"?: number,"gst_rate"?: number,"hsn"?: string,"id"?: string,"line_total"?: number,"mrp"?: number,"name"?: string,"order_id"?: string,"pack_size"?: string,"product_id"?: string,"qty"?: number,"schedule"?: Database["public"]['Enums']["drug_schedule"],"tax"?: number,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"order_notes": {
                  Row: {
                    "author": string,"body": string,"created_at": string,"id": string,"order_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author"?: string,"body": string,"created_at"?: string,"id"?: string,"order_id": string
                  }
                  Update: {
                    "author"?: string,"body"?: string,"created_at"?: string,"id"?: string,"order_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_notes_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "address": Json | null,"cancel_reason": string | null,"coupon_id": string | null,"created_at": string,"delivery_fee": number,"delivery_staff_id": string | null,"discount": number,"fulfilment": Database["public"]['Enums']["fulfilment_type"],"id": string,"idempotency_key": string,"order_no": string,"payment_method": Database["public"]['Enums']["payment_method"],"payment_status": Database["public"]['Enums']["payment_status"],"rx_cleared_at": string | null,"status": Database["public"]['Enums']["order_status"],"subtotal": number,"tax": number,"total": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: Json | null,"cancel_reason"?: string | null,"coupon_id"?: string | null,"created_at"?: string,"delivery_fee"?: number,"delivery_staff_id"?: string | null,"discount"?: number,"fulfilment": Database["public"]['Enums']["fulfilment_type"],"id"?: string,"idempotency_key": string,"order_no"?: string,"payment_method": Database["public"]['Enums']["payment_method"],"payment_status"?: Database["public"]['Enums']["payment_status"],"rx_cleared_at"?: string | null,"status"?: Database["public"]['Enums']["order_status"],"subtotal": number,"tax"?: number,"total": number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "address"?: Json | null,"cancel_reason"?: string | null,"coupon_id"?: string | null,"created_at"?: string,"delivery_fee"?: number,"delivery_staff_id"?: string | null,"discount"?: number,"fulfilment"?: Database["public"]['Enums']["fulfilment_type"],"id"?: string,"idempotency_key"?: string,"order_no"?: string,"payment_method"?: Database["public"]['Enums']["payment_method"],"payment_status"?: Database["public"]['Enums']["payment_status"],"rx_cleared_at"?: string | null,"status"?: Database["public"]['Enums']["order_status"],"subtotal"?: number,"tax"?: number,"total"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_coupon_id_fkey"
      columns: ["coupon_id"]
isOneToOne: false
      referencedRelation: "coupons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_delivery_staff_id_fkey"
      columns: ["delivery_staff_id"]
isOneToOne: false
      referencedRelation: "staff_members"
      referencedColumns: ["user_id"]
    }
                  ]
                },"payment_events": {
                  Row: {
                    "created_at": string,"event_type": string,"payload": NonNullable<Json>,"processed_at": string | null,"provider_event_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_type": string,"payload": NonNullable<Json>,"processed_at"?: string | null,"provider_event_id": string
                  }
                  Update: {
                    "created_at"?: string,"event_type"?: string,"payload"?: NonNullable<Json>,"processed_at"?: string | null,"provider_event_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"created_at": string,"id": string,"order_id": string,"provider": string,"provider_order_id": string | null,"provider_payment_id": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"id"?: string,"order_id": string,"provider"?: string,"provider_order_id"?: string | null,"provider_payment_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"id"?: string,"order_id"?: string,"provider"?: string,"provider_order_id"?: string | null,"provider_payment_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"prescription_approvals": {
                  Row: {
                    "approved_qty": number,"created_at": string,"order_item_id": string,"pharmacist_id": string,"pharmacist_reg_no": string,"prescription_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_qty": number,"created_at"?: string,"order_item_id": string,"pharmacist_id": string,"pharmacist_reg_no": string,"prescription_id": string
                  }
                  Update: {
                    "approved_qty"?: number,"created_at"?: string,"order_item_id"?: string,"pharmacist_id"?: string,"pharmacist_reg_no"?: string,"prescription_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "prescription_approvals_order_item_id_fkey"
      columns: ["order_item_id"]
isOneToOne: true
      referencedRelation: "order_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "prescription_approvals_pharmacist_id_fkey"
      columns: ["pharmacist_id"]
isOneToOne: false
      referencedRelation: "staff_members"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "prescription_approvals_prescription_id_fkey"
      columns: ["prescription_id"]
isOneToOne: false
      referencedRelation: "prescriptions"
      referencedColumns: ["id"]
    }
                  ]
                },"prescriptions": {
                  Row: {
                    "created_at": string,"doctor_name": string | null,"file_path": string,"id": string,"mime": string,"order_id": string | null,"patient_name": string | null,"prescribed_on": string | null,"reject_reason": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"size_bytes": number,"status": Database["public"]['Enums']["prescription_status"],"updated_at": string,"user_id": string,"valid_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"doctor_name"?: string | null,"file_path": string,"id"?: string,"mime": string,"order_id"?: string | null,"patient_name"?: string | null,"prescribed_on"?: string | null,"reject_reason"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"size_bytes": number,"status"?: Database["public"]['Enums']["prescription_status"],"updated_at"?: string,"user_id": string,"valid_until"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"doctor_name"?: string | null,"file_path"?: string,"id"?: string,"mime"?: string,"order_id"?: string | null,"patient_name"?: string | null,"prescribed_on"?: string | null,"reject_reason"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"size_bytes"?: number,"status"?: Database["public"]['Enums']["prescription_status"],"updated_at"?: string,"user_id"?: string,"valid_until"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "prescriptions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "prescriptions_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "staff_members"
      referencedColumns: ["user_id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt": string,"id": string,"path": string,"product_id": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"id"?: string,"path": string,"product_id": string,"sort"?: number
                  }
                  Update: {
                    "alt"?: string,"id"?: string,"path"?: string,"product_id"?: string,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_salts": {
                  Row: {
                    "product_id": string,"salt_id": string,"strength": string
                  }
                  ComputedFields: never
                  Insert: {
                    "product_id": string,"salt_id": string,"strength"?: string
                  }
                  Update: {
                    "product_id"?: string,"salt_id"?: string,"strength"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_salts_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "product_salts_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_salts_salt_id_fkey"
      columns: ["salt_id"]
isOneToOne: false
      referencedRelation: "salts"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "archived_at": string | null,"brand_id": string,"category_id": string,"composition": string | null,"composition_key": string | null,"created_at": string,"form": string,"gst_rate": number,"hsn": string,"id": string,"is_demo": boolean,"is_featured": boolean,"label_colour": string,"low_stock_at": number,"manufacturer": string,"max_per_order": number,"mrp": number,"name": string,"pack_size": string,"pack_type_3d": Database["public"]['Enums']["pack_type"],"price": number,"schedule": Database["public"]['Enums']["drug_schedule"],"search_text": string,"slug": string,"storage": string | null,"storage_hi": string | null,"updated_at": string,"usage_info": string | null,"usage_info_hi": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"brand_id": string,"category_id": string,"composition"?: string | null,"composition_key"?: string | null,"created_at"?: string,"form": string,"gst_rate": number,"hsn": string,"id"?: string,"is_demo"?: boolean,"is_featured"?: boolean,"label_colour"?: string,"low_stock_at"?: number,"manufacturer": string,"max_per_order"?: number,"mrp": number,"name": string,"pack_size": string,"pack_type_3d"?: Database["public"]['Enums']["pack_type"],"price": number,"schedule": Database["public"]['Enums']["drug_schedule"],"search_text"?: string,"slug": string,"storage"?: string | null,"storage_hi"?: string | null,"updated_at"?: string,"usage_info"?: string | null,"usage_info_hi"?: string | null
                  }
                  Update: {
                    "archived_at"?: string | null,"brand_id"?: string,"category_id"?: string,"composition"?: string | null,"composition_key"?: string | null,"created_at"?: string,"form"?: string,"gst_rate"?: number,"hsn"?: string,"id"?: string,"is_demo"?: boolean,"is_featured"?: boolean,"label_colour"?: string,"low_stock_at"?: number,"manufacturer"?: string,"max_per_order"?: number,"mrp"?: number,"name"?: string,"pack_size"?: string,"pack_type_3d"?: Database["public"]['Enums']["pack_type"],"price"?: number,"schedule"?: Database["public"]['Enums']["drug_schedule"],"search_text"?: string,"slug"?: string,"storage"?: string | null,"storage_hi"?: string | null,"updated_at"?: string,"usage_info"?: string | null,"usage_info_hi"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_brand_id_fkey"
      columns: ["brand_id"]
isOneToOne: false
      referencedRelation: "brands"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string | null,"locale": string,"phone": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string | null,"locale"?: string,"phone"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string | null,"locale"?: string,"phone"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limits": {
                  Row: {
                    "bucket": string,"hits": number,"key": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket": string,"hits"?: number,"key": string,"window_start": string
                  }
                  Update: {
                    "bucket"?: string,"hits"?: number,"key"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"refill_reminders": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"interval_days": number,"next_due": string,"product_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"interval_days": number,"next_due": string,"product_id": string,"user_id": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"interval_days"?: number,"next_due"?: string,"product_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "refill_reminders_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "refill_reminders_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"refunds": {
                  Row: {
                    "amount": number,"created_at": string,"created_by": string | null,"id": string,"payment_id": string,"provider_refund_id": string | null,"reason": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by"?: string | null,"id"?: string,"payment_id": string,"provider_refund_id"?: string | null,"reason": string,"status"?: string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by"?: string | null,"id"?: string,"payment_id"?: string,"provider_refund_id"?: string | null,"reason"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "refunds_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"salts": {
                  Row: {
                    "id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name": string
                  }
                  Update: {
                    "id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"staff_members": {
                  Row: {
                    "active": boolean,"created_at": string,"display_name": string,"pharmacist_reg_no": string | null,"role": Database["public"]['Enums']["staff_role"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"display_name": string,"pharmacist_reg_no"?: string | null,"role": Database["public"]['Enums']["staff_role"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"display_name"?: string,"pharmacist_reg_no"?: string | null,"role"?: Database["public"]['Enums']["staff_role"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"stock_movements": {
                  Row: {
                    "actor": string | null,"batch_id": string,"change": number,"created_at": string,"id": number,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor"?: string | null,"batch_id": string,"change": number,"created_at"?: string,"id"?: never,"reason": string
                  }
                  Update: {
                    "actor"?: string | null,"batch_id"?: string,"change"?: number,"created_at"?: string,"id"?: never,"reason"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_movements_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "batches"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_reservations": {
                  Row: {
                    "batch_id": string,"created_at": string,"expires_at": string | null,"id": string,"order_item_id": string,"qty": number,"status": Database["public"]['Enums']["reservation_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id": string,"created_at"?: string,"expires_at"?: string | null,"id"?: string,"order_item_id": string,"qty": number,"status"?: Database["public"]['Enums']["reservation_status"]
                  }
                  Update: {
                    "batch_id"?: string,"created_at"?: string,"expires_at"?: string | null,"id"?: string,"order_item_id"?: string,"qty"?: number,"status"?: Database["public"]['Enums']["reservation_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_reservations_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "batches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_reservations_order_item_id_fkey"
      columns: ["order_item_id"]
isOneToOne: false
      referencedRelation: "order_items"
      referencedColumns: ["id"]
    }
                  ]
                },"store_settings": {
                  Row: {
                    "address": string,"drug_licence_no": string,"email": string,"gstin": string,"hours": NonNullable<Json>,"id": boolean,"is_placeholder": boolean,"map_url": string,"pharmacist_name": string,"pharmacist_reg_no": string,"phone": string,"state": string,"state_code": string,"store_name": string,"updated_at": string,"whatsapp": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"drug_licence_no": string,"email": string,"gstin": string,"hours": NonNullable<Json>,"id"?: boolean,"is_placeholder"?: boolean,"map_url": string,"pharmacist_name": string,"pharmacist_reg_no": string,"phone": string,"state": string,"state_code": string,"store_name"?: string,"updated_at"?: string,"whatsapp": string
                  }
                  Update: {
                    "address"?: string,"drug_licence_no"?: string,"email"?: string,"gstin"?: string,"hours"?: NonNullable<Json>,"id"?: boolean,"is_placeholder"?: boolean,"map_url"?: string,"pharmacist_name"?: string,"pharmacist_reg_no"?: string,"phone"?: string,"state"?: string,"state_code"?: string,"store_name"?: string,"updated_at"?: string,"whatsapp"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "h1_register": {
                  Row: {
                    "approved_at": string,"doctor_name": string | null,"medicine": string,"order_no": string,"order_status": Database["public"]['Enums']["order_status"],"patient_name": string | null,"pharmacist_reg_no": string,"prescribed_on": string | null,"qty": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"product_stock": {
                  Row: {
                    "available": number | null,"product_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "adjust_batch":
{ Args: { "p_batch": string,"p_change": number,"p_reason": string }; Returns: undefined
                           },
"admin_customers":
{ Args: { "p_q"?: string }; Returns: {
              "email": string,"full_name": string,"joined": string,"last_order": string,"orders": number,"phone": string,"spent": number,"user_id": string
            }[]
                           },
"admin_dashboard":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_low_stock":
{ Args: Record<PropertyKey, never>; Returns: {
              "low_stock_at": number,"name": string,"product_id": string,"sellable": number
            }[]
                           },
"admin_stock":
{ Args: { "p_filter"?: string,"p_q"?: string }; Returns: {
              "batch_id": string,"batch_no": string,"days_left": number,"expiry": string,"mrp": number,"product": string,"product_id": string,"purchase_price": number,"qty_on_hand": number,"qty_reserved": number,"schedule": Database["public"]['Enums']["drug_schedule"]
            }[]
                           },
"advance_order":
{ Args: { "p_order_id": string,"p_reason"?: string,"p_status": Database["public"]['Enums']["order_status"] }; Returns: undefined
                           },
"assign_delivery":
{ Args: { "p_order_id": string,"p_staff_id": string }; Returns: undefined
                           },
"cancel_my_order":
{ Args: { "p_order_id": string }; Returns: undefined
                           },
"checkout":
{ Args: { "p_address_id"?: string,"p_coupon"?: string,"p_expected_total": number,"p_fulfilment": Database["public"]['Enums']["fulfilment_type"],"p_idempotency_key": string,"p_payment_method": Database["public"]['Enums']["payment_method"],"p_prescription_ids"?: (string)[],"p_user": string }; Returns: {
              "order_id": string,"order_no": string,"status": Database["public"]['Enums']["order_status"],"total": number
            }[]
                           },
"claim_notifications":
{ Args: { "p_limit"?: number }; Returns: {
              "email": string,"id": string,"locale": string,"payload": Json,"template": string
            }[]
                           },
"delivery_riders":
{ Args: Record<PropertyKey, never>; Returns: {
              "display_name": string,"user_id": string
            }[]
                           },
"place_order":
{ Args: { "p_address_id"?: string,"p_coupon"?: string,"p_fulfilment": Database["public"]['Enums']["fulfilment_type"],"p_idempotency_key": string,"p_payment_method": Database["public"]['Enums']["payment_method"],"p_prescription_ids"?: (string)[],"p_user": string }; Returns: {
              "order_id": string,"order_no": string,"status": Database["public"]['Enums']["order_status"],"total": number
            }[]
                           },
"queue_refill_reminders":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"quote_order":
{ Args: { "p_address_id"?: string,"p_coupon"?: string,"p_fulfilment": Database["public"]['Enums']["fulfilment_type"],"p_payment_method": Database["public"]['Enums']["payment_method"],"p_user": string }; Returns: Json
                           },
"rate_limit_hit":
{ Args: { "p_bucket": string,"p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"receive_batch":
{ Args: { "p_batch_no": string,"p_expiry": string,"p_mrp": number,"p_product": string,"p_purchase_price": number,"p_qty": number }; Returns: string
                           },
"record_payment":
{ Args: { "p_amount": number,"p_event_id": string,"p_payload": Json,"p_provider_order_id": string,"p_provider_payment_id": string,"p_type": string }; Returns: string
                           },
"record_refund":
{ Args: { "p_event_id": string,"p_payload": Json,"p_provider_refund_id": string,"p_status": string }; Returns: string
                           },
"reorder":
{ Args: { "p_order_id": string }; Returns: number
                           },
"report_gst":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "cgst": number,"gst_rate": number,"hsn": string,"igst": number,"qty": number,"sgst": number,"taxable": number,"total": number
            }[]
                           },
"report_sales":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "day": string,"delivery": number,"discount": number,"gst": number,"items": number,"orders": number,"subtotal": number,"total": number
            }[]
                           },
"review_prescription":
{ Args: { "p_approve": boolean,"p_doctor_name"?: string,"p_items"?: Json,"p_patient_name"?: string,"p_prescribed_on"?: string,"p_prescription_id": string,"p_reject_reason"?: string,"p_valid_until"?: string }; Returns: undefined
                           },
"search_products":
{ Args: { "p_brands"?: (string)[],"p_category"?: string,"p_forms"?: (string)[],"p_in_stock"?: boolean,"p_limit"?: number,"p_max"?: number,"p_min"?: number,"p_offset"?: number,"p_q"?: string,"p_sort"?: string }; Returns: {
              "available": number,"brand": string,"composition": string,"form": string,"id": string,"image_path": string,"is_demo": boolean,"label_colour": string,"mrp": number,"name": string,"pack_size": string,"pack_type_3d": Database["public"]['Enums']["pack_type"],"price": number,"schedule": Database["public"]['Enums']["drug_schedule"],"slug": string,"total": number
            }[]
                           },
"user_id_by_email":
{ Args: { "p_email": string }; Returns: string
                           }
          }
          Enums: {
            "coupon_type": "percent"|"flat","drug_schedule": "OTC"|"H"|"H1"|"X","fulfilment_type": "delivery"|"pickup","order_status": "placed"|"rx_review"|"confirmed"|"packed"|"out_for_delivery"|"delivered"|"cancelled"|"refunded","pack_type": "bottle"|"box"|"tube"|"strip"|"device","payment_method": "cod"|"razorpay","payment_status": "pending"|"paid"|"failed"|"refund_due"|"refunded","prescription_status": "pending"|"approved"|"rejected","reservation_status": "active"|"consumed"|"released","staff_role": "owner"|"pharmacist"|"staff"|"delivery"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "coupon_type": ["percent", "flat"],"drug_schedule": ["OTC", "H", "H1", "X"],"fulfilment_type": ["delivery", "pickup"],"order_status": ["placed", "rx_review", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled", "refunded"],"pack_type": ["bottle", "box", "tube", "strip", "device"],"payment_method": ["cod", "razorpay"],"payment_status": ["pending", "paid", "failed", "refund_due", "refunded"],"prescription_status": ["pending", "approved", "rejected"],"reservation_status": ["active", "consumed", "released"],"staff_role": ["owner", "pharmacist", "staff", "delivery"]
          }
        }
} as const
