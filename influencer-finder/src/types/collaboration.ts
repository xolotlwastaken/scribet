// Collaboration request types
export interface CollaborationRequest {
  id: string
  from_user_id: string // Brand user
  to_influencer_id: string // Influencer profile
  message: string
  collaboration_type: string
  proposed_rate?: number
  status: 'pending' | 'accepted' | 'declined' | 'negotiating'
  response_message?: string
  created_at: string
  updated_at: string
}

export interface CollaborationRequestWithDetails extends CollaborationRequest {
  from_user: {
    email: string
    user_metadata: any
  }
  to_influencer: {
    username: string
    display_name: string
    bio: string
    profile_image_url?: string
  }
}

export interface CreateCollaborationRequest {
  to_influencer_id: string
  message: string
  collaboration_type: string
  proposed_rate?: number
}

export interface UpdateCollaborationRequest {
  status: 'accepted' | 'declined' | 'negotiating'
  response_message?: string
}

export interface CollaborationStats {
  total_sent: number
  total_received: number
  pending: number
  accepted: number
  declined: number
  negotiating: number
  response_rate: number
}
