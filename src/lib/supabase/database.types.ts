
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
            "character_appearance": {
                  Row: {
                    "body_build": string | null,"body_proportions": string | null,"character_id": string,"created_at": string,"custom_attributes": NonNullable<Json>,"distinguishing_features": string | null,"eye_color": string | null,"eye_shape": string | null,"eyebrows": string | null,"face_shape": string | null,"hair_color": string | null,"hair_length": string | null,"hairstyle": string | null,"lips": string | null,"nose": string | null,"skin_tone": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body_build"?: string | null,"body_proportions"?: string | null,"character_id": string,"created_at"?: string,"custom_attributes"?: NonNullable<Json>,"distinguishing_features"?: string | null,"eye_color"?: string | null,"eye_shape"?: string | null,"eyebrows"?: string | null,"face_shape"?: string | null,"hair_color"?: string | null,"hair_length"?: string | null,"hairstyle"?: string | null,"lips"?: string | null,"nose"?: string | null,"skin_tone"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "body_build"?: string | null,"body_proportions"?: string | null,"character_id"?: string,"created_at"?: string,"custom_attributes"?: NonNullable<Json>,"distinguishing_features"?: string | null,"eye_color"?: string | null,"eye_shape"?: string | null,"eyebrows"?: string | null,"face_shape"?: string | null,"hair_color"?: string | null,"hair_length"?: string | null,"hairstyle"?: string | null,"lips"?: string | null,"nose"?: string | null,"skin_tone"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_appearance_character_id_user_id_fkey"
      columns: ["character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"character_identity_versions": {
                  Row: {
                    "base_identity_prompt": string,"body_build": string | null,"body_proportions": string | null,"character_id": string,"created_at": string,"custom_attributes": NonNullable<Json>,"distinguishing_features": string | null,"eye_color": string | null,"eye_shape": string | null,"eyebrows": string | null,"face_shape": string | null,"hair_color": string | null,"hair_length": string | null,"hairstyle": string | null,"id": string,"lips": string | null,"nose": string | null,"revision_notes": string,"skin_tone": string | null,"user_id": string,"version_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "base_identity_prompt": string,"body_build"?: string | null,"body_proportions"?: string | null,"character_id": string,"created_at"?: string,"custom_attributes"?: NonNullable<Json>,"distinguishing_features"?: string | null,"eye_color"?: string | null,"eye_shape"?: string | null,"eyebrows"?: string | null,"face_shape"?: string | null,"hair_color"?: string | null,"hair_length"?: string | null,"hairstyle"?: string | null,"id"?: string,"lips"?: string | null,"nose"?: string | null,"revision_notes"?: string,"skin_tone"?: string | null,"user_id"?: string,"version_number": number
                  }
                  Update: {
                    "base_identity_prompt"?: string,"body_build"?: string | null,"body_proportions"?: string | null,"character_id"?: string,"created_at"?: string,"custom_attributes"?: NonNullable<Json>,"distinguishing_features"?: string | null,"eye_color"?: string | null,"eye_shape"?: string | null,"eyebrows"?: string | null,"face_shape"?: string | null,"hair_color"?: string | null,"hair_length"?: string | null,"hairstyle"?: string | null,"id"?: string,"lips"?: string | null,"nose"?: string | null,"revision_notes"?: string,"skin_tone"?: string | null,"user_id"?: string,"version_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_identity_versions_character_id_user_id_fkey"
      columns: ["character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"character_relationships": {
                  Row: {
                    "created_at": string,"custom_label": string | null,"from_character_id": string,"id": string,"notes": string | null,"to_character_id": string,"type": Database["public"]['Enums']["relationship_type"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"custom_label"?: string | null,"from_character_id": string,"id"?: string,"notes"?: string | null,"to_character_id": string,"type": Database["public"]['Enums']["relationship_type"],"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"custom_label"?: string | null,"from_character_id"?: string,"id"?: string,"notes"?: string | null,"to_character_id"?: string,"type"?: Database["public"]['Enums']["relationship_type"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_relationships_from_character_id_user_id_fkey"
      columns: ["from_character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "character_relationships_to_character_id_user_id_fkey"
      columns: ["to_character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"character_sheet_slots": {
                  Row: {
                    "asset_id": string,"sheet_id": string,"slot": Database["public"]['Enums']["sheet_slot"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asset_id": string,"sheet_id": string,"slot": Database["public"]['Enums']["sheet_slot"],"user_id"?: string
                  }
                  Update: {
                    "asset_id"?: string,"sheet_id"?: string,"slot"?: Database["public"]['Enums']["sheet_slot"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_sheet_slots_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "character_sheet_slots_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "character_sheet_slots_sheet_id_user_id_fkey"
      columns: ["sheet_id","user_id"]
isOneToOne: false
      referencedRelation: "character_sheets"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"character_sheets": {
                  Row: {
                    "character_id": string,"created_at": string,"full_sheet_asset_id": string | null,"id": string,"is_active": boolean,"name": string,"updated_at": string,"user_id": string,"version_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"created_at"?: string,"full_sheet_asset_id"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"updated_at"?: string,"user_id"?: string,"version_number": number
                  }
                  Update: {
                    "character_id"?: string,"created_at"?: string,"full_sheet_asset_id"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"updated_at"?: string,"user_id"?: string,"version_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_sheets_character_id_user_id_fkey"
      columns: ["character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "character_sheets_full_sheet_asset_id_user_id_fkey"
      columns: ["full_sheet_asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "character_sheets_full_sheet_asset_id_user_id_fkey"
      columns: ["full_sheet_asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"character_tags": {
                  Row: {
                    "character_id": string,"tag_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"tag_id": string,"user_id"?: string
                  }
                  Update: {
                    "character_id"?: string,"tag_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_tags_character_id_user_id_fkey"
      columns: ["character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "character_tags_tag_id_user_id_fkey"
      columns: ["tag_id","user_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"characters": {
                  Row: {
                    "alias": string | null,"backstory": string | null,"base_identity_prompt": string,"biography": string | null,"cover_asset_id": string | null,"created_at": string,"current_identity_version_id": string | null,"custom_attributes": NonNullable<Json>,"date_of_birth": string | null,"dislikes": string | null,"fictional_age": string | null,"gender": string | null,"height_cm": number | null,"id": string,"interests": string | null,"is_favorite": boolean,"likes": string | null,"mbti": string | null,"name": string,"nationality": string | null,"occupation": string | null,"personality": string | null,"portrait_asset_id": string | null,"short_description": string | null,"status": Database["public"]['Enums']["character_status"],"updated_at": string,"user_id": string,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alias"?: string | null,"backstory"?: string | null,"base_identity_prompt"?: string,"biography"?: string | null,"cover_asset_id"?: string | null,"created_at"?: string,"current_identity_version_id"?: string | null,"custom_attributes"?: NonNullable<Json>,"date_of_birth"?: string | null,"dislikes"?: string | null,"fictional_age"?: string | null,"gender"?: string | null,"height_cm"?: number | null,"id"?: string,"interests"?: string | null,"is_favorite"?: boolean,"likes"?: string | null,"mbti"?: string | null,"name": string,"nationality"?: string | null,"occupation"?: string | null,"personality"?: string | null,"portrait_asset_id"?: string | null,"short_description"?: string | null,"status"?: Database["public"]['Enums']["character_status"],"updated_at"?: string,"user_id"?: string,"weight_kg"?: number | null
                  }
                  Update: {
                    "alias"?: string | null,"backstory"?: string | null,"base_identity_prompt"?: string,"biography"?: string | null,"cover_asset_id"?: string | null,"created_at"?: string,"current_identity_version_id"?: string | null,"custom_attributes"?: NonNullable<Json>,"date_of_birth"?: string | null,"dislikes"?: string | null,"fictional_age"?: string | null,"gender"?: string | null,"height_cm"?: number | null,"id"?: string,"interests"?: string | null,"is_favorite"?: boolean,"likes"?: string | null,"mbti"?: string | null,"name"?: string,"nationality"?: string | null,"occupation"?: string | null,"personality"?: string | null,"portrait_asset_id"?: string | null,"short_description"?: string | null,"status"?: Database["public"]['Enums']["character_status"],"updated_at"?: string,"user_id"?: string,"weight_kg"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "characters_cover_asset_id_user_id_fkey"
      columns: ["cover_asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "characters_cover_asset_id_user_id_fkey"
      columns: ["cover_asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "characters_current_identity_version_id_user_id_fkey"
      columns: ["current_identity_version_id","user_id"]
isOneToOne: false
      referencedRelation: "character_identity_versions"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "characters_portrait_asset_id_user_id_fkey"
      columns: ["portrait_asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "characters_portrait_asset_id_user_id_fkey"
      columns: ["portrait_asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"collection_assets": {
                  Row: {
                    "asset_id": string,"collection_id": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asset_id": string,"collection_id": string,"created_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "asset_id"?: string,"collection_id"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "collection_assets_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "collection_assets_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "collection_assets_collection_id_user_id_fkey"
      columns: ["collection_id","user_id"]
isOneToOne: false
      referencedRelation: "collections"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"collections": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"name": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"name": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"generation_jobs": {
                  Row: {
                    "aspect_ratio": string,"character_id": string | null,"created_at": string,"error": string | null,"finished_at": string | null,"id": string,"image_count": number,"model": string,"negative_prompt": string,"prompt": string,"provider": string,"quality": string,"result_asset_ids": (string)[],"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aspect_ratio": string,"character_id"?: string | null,"created_at"?: string,"error"?: string | null,"finished_at"?: string | null,"id"?: string,"image_count": number,"model": string,"negative_prompt"?: string,"prompt": string,"provider": string,"quality": string,"result_asset_ids"?: (string)[],"status"?: string,"user_id"?: string
                  }
                  Update: {
                    "aspect_ratio"?: string,"character_id"?: string | null,"created_at"?: string,"error"?: string | null,"finished_at"?: string | null,"id"?: string,"image_count"?: number,"model"?: string,"negative_prompt"?: string,"prompt"?: string,"provider"?: string,"quality"?: string,"result_asset_ids"?: (string)[],"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "generation_jobs_character_id_user_id_fkey"
      columns: ["character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"identity_version_assets": {
                  Row: {
                    "asset_id": string,"identity_version_id": string,"position": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asset_id": string,"identity_version_id": string,"position"?: number,"user_id"?: string
                  }
                  Update: {
                    "asset_id"?: string,"identity_version_id"?: string,"position"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "identity_version_assets_identity_version_id_user_id_fkey"
      columns: ["identity_version_id","user_id"]
isOneToOne: false
      referencedRelation: "character_identity_versions"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "snapshot_asset_in_use"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "snapshot_asset_in_use"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"image_assets": {
                  Row: {
                    "approval_status": Database["public"]['Enums']["approval_status"],"art_style": string | null,"camera_angle": string | null,"character_id": string | null,"created_at": string,"description": string | null,"expression": string | null,"file_name": string,"height": number,"id": string,"identity_version_id": string | null,"is_favorite": boolean,"lighting": string | null,"location": string | null,"mime_type": string,"outfit": string | null,"outfit_id": string | null,"pose": string | null,"scene": string | null,"size_bytes": number,"source": Database["public"]['Enums']["image_source"],"storage_path": string,"thumbnail_path": string,"title": string | null,"updated_at": string,"user_id": string,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "approval_status"?: Database["public"]['Enums']["approval_status"],"art_style"?: string | null,"camera_angle"?: string | null,"character_id"?: string | null,"created_at"?: string,"description"?: string | null,"expression"?: string | null,"file_name": string,"height": number,"id"?: string,"identity_version_id"?: string | null,"is_favorite"?: boolean,"lighting"?: string | null,"location"?: string | null,"mime_type": string,"outfit"?: string | null,"outfit_id"?: string | null,"pose"?: string | null,"scene"?: string | null,"size_bytes": number,"source"?: Database["public"]['Enums']["image_source"],"storage_path": string,"thumbnail_path": string,"title"?: string | null,"updated_at"?: string,"user_id"?: string,"width": number
                  }
                  Update: {
                    "approval_status"?: Database["public"]['Enums']["approval_status"],"art_style"?: string | null,"camera_angle"?: string | null,"character_id"?: string | null,"created_at"?: string,"description"?: string | null,"expression"?: string | null,"file_name"?: string,"height"?: number,"id"?: string,"identity_version_id"?: string | null,"is_favorite"?: boolean,"lighting"?: string | null,"location"?: string | null,"mime_type"?: string,"outfit"?: string | null,"outfit_id"?: string | null,"pose"?: string | null,"scene"?: string | null,"size_bytes"?: number,"source"?: Database["public"]['Enums']["image_source"],"storage_path"?: string,"thumbnail_path"?: string,"title"?: string | null,"updated_at"?: string,"user_id"?: string,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "image_assets_character_id_user_id_fkey"
      columns: ["character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "image_assets_identity_version_id_user_id_fkey"
      columns: ["identity_version_id","user_id"]
isOneToOne: false
      referencedRelation: "character_identity_versions"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "image_assets_outfit_id_user_id_fkey"
      columns: ["outfit_id","user_id"]
isOneToOne: false
      referencedRelation: "outfits"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"image_generation_metadata": {
                  Row: {
                    "asset_id": string,"created_at": string,"generated_at": string | null,"model_name": string | null,"negative_prompt": string | null,"prompt": string | null,"provider": string | null,"provider_metadata": NonNullable<Json>,"seed": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asset_id": string,"created_at"?: string,"generated_at"?: string | null,"model_name"?: string | null,"negative_prompt"?: string | null,"prompt"?: string | null,"provider"?: string | null,"provider_metadata"?: NonNullable<Json>,"seed"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "asset_id"?: string,"created_at"?: string,"generated_at"?: string | null,"model_name"?: string | null,"negative_prompt"?: string | null,"prompt"?: string | null,"provider"?: string | null,"provider_metadata"?: NonNullable<Json>,"seed"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "image_generation_metadata_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "image_generation_metadata_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"image_generation_references": {
                  Row: {
                    "asset_id": string,"reference_asset_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asset_id": string,"reference_asset_id": string,"user_id"?: string
                  }
                  Update: {
                    "asset_id"?: string,"reference_asset_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "image_generation_references_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "image_generation_references_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "image_generation_references_reference_asset_id_user_id_fkey"
      columns: ["reference_asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "image_generation_references_reference_asset_id_user_id_fkey"
      columns: ["reference_asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"image_tags": {
                  Row: {
                    "asset_id": string,"tag_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asset_id": string,"tag_id": string,"user_id"?: string
                  }
                  Update: {
                    "asset_id"?: string,"tag_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "image_tags_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "image_tags_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "image_tags_tag_id_user_id_fkey"
      columns: ["tag_id","user_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"outfit_items": {
                  Row: {
                    "item_id": string,"outfit_id": string,"position": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "item_id": string,"outfit_id": string,"position"?: number,"user_id"?: string
                  }
                  Update: {
                    "item_id"?: string,"outfit_id"?: string,"position"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "outfit_items_item_id_user_id_fkey"
      columns: ["item_id","user_id"]
isOneToOne: false
      referencedRelation: "wardrobe_items"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "outfit_items_outfit_id_user_id_fkey"
      columns: ["outfit_id","user_id"]
isOneToOne: false
      referencedRelation: "outfits"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"outfits": {
                  Row: {
                    "character_id": string,"created_at": string,"description": string | null,"id": string,"name": string,"occasion": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"created_at"?: string,"description"?: string | null,"id"?: string,"name": string,"occasion"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "character_id"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"name"?: string,"occasion"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "outfits_character_id_user_id_fkey"
      columns: ["character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string | null,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string | null,"id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string | null,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"prompt_tags": {
                  Row: {
                    "tag_id": string,"template_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "tag_id": string,"template_id": string,"user_id"?: string
                  }
                  Update: {
                    "tag_id"?: string,"template_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "prompt_tags_tag_id_user_id_fkey"
      columns: ["tag_id","user_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "prompt_tags_template_id_user_id_fkey"
      columns: ["template_id","user_id"]
isOneToOne: false
      referencedRelation: "prompt_templates"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"prompt_templates": {
                  Row: {
                    "category": Database["public"]['Enums']["prompt_category"],"character_id": string | null,"content": string,"created_at": string,"current_version": number,"id": string,"is_favorite": boolean,"name": string,"negative_content": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": Database["public"]['Enums']["prompt_category"],"character_id"?: string | null,"content": string,"created_at"?: string,"current_version"?: number,"id"?: string,"is_favorite"?: boolean,"name": string,"negative_content"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "category"?: Database["public"]['Enums']["prompt_category"],"character_id"?: string | null,"content"?: string,"created_at"?: string,"current_version"?: number,"id"?: string,"is_favorite"?: boolean,"name"?: string,"negative_content"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "prompt_templates_character_id_user_id_fkey"
      columns: ["character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"prompt_versions": {
                  Row: {
                    "content": string,"created_at": string,"id": string,"negative_content": string,"template_id": string,"user_id": string,"version_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"id"?: string,"negative_content"?: string,"template_id": string,"user_id": string,"version_number": number
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"id"?: string,"negative_content"?: string,"template_id"?: string,"user_id"?: string,"version_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "prompt_versions_template_id_user_id_fkey"
      columns: ["template_id","user_id"]
isOneToOne: false
      referencedRelation: "prompt_templates"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"tags": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"universe_characters": {
                  Row: {
                    "character_id": string,"created_at": string,"universe_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"created_at"?: string,"universe_id": string,"user_id"?: string
                  }
                  Update: {
                    "character_id"?: string,"created_at"?: string,"universe_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "universe_characters_character_id_user_id_fkey"
      columns: ["character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "universe_characters_universe_id_user_id_fkey"
      columns: ["universe_id","user_id"]
isOneToOne: false
      referencedRelation: "universes"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"universe_events": {
                  Row: {
                    "created_at": string,"date_label": string | null,"description": string | null,"id": string,"position": number,"title": string,"universe_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date_label"?: string | null,"description"?: string | null,"id"?: string,"position"?: number,"title": string,"universe_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"date_label"?: string | null,"description"?: string | null,"id"?: string,"position"?: number,"title"?: string,"universe_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "universe_events_universe_id_user_id_fkey"
      columns: ["universe_id","user_id"]
isOneToOne: false
      referencedRelation: "universes"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"universe_locations": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"name": string,"universe_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"name": string,"universe_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"name"?: string,"universe_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "universe_locations_universe_id_user_id_fkey"
      columns: ["universe_id","user_id"]
isOneToOne: false
      referencedRelation: "universes"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"universes": {
                  Row: {
                    "cover_asset_id": string | null,"created_at": string,"description": string | null,"genre": string | null,"id": string,"name": string,"updated_at": string,"user_id": string,"worldbuilding_notes": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cover_asset_id"?: string | null,"created_at"?: string,"description"?: string | null,"genre"?: string | null,"id"?: string,"name": string,"updated_at"?: string,"user_id"?: string,"worldbuilding_notes"?: string | null
                  }
                  Update: {
                    "cover_asset_id"?: string | null,"created_at"?: string,"description"?: string | null,"genre"?: string | null,"id"?: string,"name"?: string,"updated_at"?: string,"user_id"?: string,"worldbuilding_notes"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "universes_cover_asset_id_user_id_fkey"
      columns: ["cover_asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "universes_cover_asset_id_user_id_fkey"
      columns: ["cover_asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"wardrobe_item_images": {
                  Row: {
                    "asset_id": string,"item_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asset_id": string,"item_id": string,"user_id"?: string
                  }
                  Update: {
                    "asset_id"?: string,"item_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wardrobe_item_images_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_assets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "wardrobe_item_images_asset_id_user_id_fkey"
      columns: ["asset_id","user_id"]
isOneToOne: false
      referencedRelation: "image_library"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "wardrobe_item_images_item_id_user_id_fkey"
      columns: ["item_id","user_id"]
isOneToOne: false
      referencedRelation: "wardrobe_items"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"wardrobe_items": {
                  Row: {
                    "accessories": string | null,"category": string,"character_id": string,"color": string | null,"created_at": string,"description": string | null,"id": string,"material": string | null,"name": string,"outfit_prompt": string | null,"style": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accessories"?: string | null,"category"?: string,"character_id": string,"color"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"material"?: string | null,"name": string,"outfit_prompt"?: string | null,"style"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "accessories"?: string | null,"category"?: string,"character_id"?: string,"color"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"material"?: string | null,"name"?: string,"outfit_prompt"?: string | null,"style"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wardrobe_items_character_id_user_id_fkey"
      columns: ["character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    }
                  ]
                }
          }
          Views: {
            "character_catalogue": {
                  Row: {
                    "alias": string | null,"cover_path": string | null,"created_at": string,"id": string,"identity_version_number": number | null,"image_count": number | null,"is_favorite": boolean,"is_locked": boolean | null,"name": string,"search_text": string | null,"short_description": string | null,"status": Database["public"]['Enums']["character_status"],"tag_names": (string)[],"universe_ids": (string)[],"universe_names": (string)[],"updated_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"image_library": {
                  Row: {
                    "approval_status": Database["public"]['Enums']["approval_status"],"art_style": string | null,"camera_angle": string | null,"character_id": string | null,"character_name": string | null,"collection_ids": (string)[],"created_at": string,"description": string | null,"expression": string | null,"file_name": string,"generated_at": string | null,"height": number,"id": string,"identity_version_id": string | null,"identity_version_number": number | null,"is_favorite": boolean,"lighting": string | null,"location": string | null,"mime_type": string,"model_name": string | null,"negative_prompt": string | null,"outfit": string | null,"outfit_id": string | null,"outfit_name": string | null,"pose": string | null,"prompt": string | null,"provider": string | null,"reference_asset_ids": (string)[],"scene": string | null,"search_text": string | null,"seed": string | null,"size_bytes": number,"source": Database["public"]['Enums']["image_source"],"storage_path": string,"tag_names": (string)[],"thumbnail_path": string,"title": string | null,"updated_at": string,"user_id": string,"width": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "image_assets_character_id_user_id_fkey"
      columns: ["character_id","user_id"]
isOneToOne: false
      referencedRelation: "characters"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "image_assets_identity_version_id_user_id_fkey"
      columns: ["identity_version_id","user_id"]
isOneToOne: false
      referencedRelation: "character_identity_versions"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "image_assets_outfit_id_user_id_fkey"
      columns: ["outfit_id","user_id"]
isOneToOne: false
      referencedRelation: "outfits"
      referencedColumns: ["id","user_id"]
    }
                  ]
                }
          }
          Functions: {
            "activate_character_sheet":
{ Args: { "p_sheet_id": string }; Returns: undefined
                           },
"add_image_tags":
{ Args: { "p_asset_ids": (string)[],"p_names": (string)[] }; Returns: undefined
                           },
"duplicate_character":
{ Args: { "p_character_id": string }; Returns: string
                           },
"finish_generation":
{ Args: { "p_asset_ids": (string)[],"p_error"?: string,"p_job_id": string }; Returns: undefined
                           },
"lock_character_identity":
{ Args: { "p_asset_ids": (string)[],"p_character_id": string,"p_revision_notes"?: string }; Returns: string
                           },
"set_character_universes":
{ Args: { "p_character_id": string,"p_universe_ids": (string)[] }; Returns: undefined
                           },
"set_entity_tags":
{ Args: { "p_entity": string,"p_id": string,"p_names": (string)[] }; Returns: undefined
                           },
"set_outfit_items":
{ Args: { "p_item_ids": (string)[],"p_outfit_id": string }; Returns: undefined
                           },
"start_generation":
{ Args: { "p_aspect_ratio": string,"p_character_id": string,"p_daily_limit": number,"p_image_count": number,"p_model": string,"p_negative_prompt": string,"p_prompt": string,"p_provider": string,"p_quality": string }; Returns: string
                           }
          }
          Enums: {
            "approval_status": "unreviewed"|"approved"|"rejected"|"canonical","character_status": "draft"|"in_development"|"identity_locked"|"archived","image_source": "uploaded"|"generated","prompt_category": "base_identity"|"facial_appearance"|"body_proportions"|"outfit"|"pose"|"expression"|"environment"|"lighting"|"camera"|"photography_style"|"negative"|"composed","relationship_type": "friend"|"family"|"romantic"|"colleague"|"rival"|"custom","sheet_slot": "face_closeup"|"front"|"three_quarter"|"side"|"back"|"full_body"|"expressions"|"proportions"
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
            "approval_status": ["unreviewed", "approved", "rejected", "canonical"],"character_status": ["draft", "in_development", "identity_locked", "archived"],"image_source": ["uploaded", "generated"],"prompt_category": ["base_identity", "facial_appearance", "body_proportions", "outfit", "pose", "expression", "environment", "lighting", "camera", "photography_style", "negative", "composed"],"relationship_type": ["friend", "family", "romantic", "colleague", "rival", "custom"],"sheet_slot": ["face_closeup", "front", "three_quarter", "side", "back", "full_body", "expressions", "proportions"]
          }
        }
} as const
