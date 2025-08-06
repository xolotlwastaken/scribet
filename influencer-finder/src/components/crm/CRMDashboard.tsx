'use client'

import { useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { InfluencerStatusCard } from './InfluencerStatusCard'
import { useCRMData } from '@/hooks/useCRMData'
import { 
  Search, 
  Filter, 
  Users, 
  Clock, 
  Mail, 
  MessageCircle, 
  UserPlus,
  RefreshCw
} from 'lucide-react'

interface CRMDashboardProps {
  onViewDetails: (id: string) => void
  businessProfileId?: string
}

const STATUS_FILTERS = [
  { value: 'all', label: 'All Statuses', icon: Users },
  { value: 'draft', label: 'Not Contacted', icon: Clock },
  { value: 'sent', label: 'Reached Out', icon: Mail },
  { value: 'replied', label: 'Responded', icon: MessageCircle },
  { value: 'interested', label: 'Interested', icon: UserPlus },
  { value: 'ignored', label: 'No Response', icon: Clock },
]

export function CRMDashboard({ onViewDetails, businessProfileId }: CRMDashboardProps) {
  const {
    relationships,
    isLoading,
    error,
    updateRelationship,
    refresh,
    stats
  } = useCRMData(businessProfileId)

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Filter and search relationships
  const filteredRelationships = useMemo(() => {
    let filtered = relationships

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(rel => rel.status === statusFilter)
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(rel =>
        rel.influencer.username.toLowerCase().includes(query) ||
        rel.influencer.display_name?.toLowerCase().includes(query) ||
        rel.influencer.bio?.toLowerCase().includes(query) ||
        rel.notes?.toLowerCase().includes(query)
      )
    }

    return filtered
  }, [relationships, statusFilter, searchQuery])

  const handleStatusUpdate = async (influencerId: string, updates: {
    status?: 'draft' | 'sent' | 'replied' | 'interested' | 'ignored'
    notes?: string | null
    message_content?: string | null
    contacted_at?: string
  }) => {
    await updateRelationship(influencerId, updates)
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center py-12">
          <p className="text-red-600 mb-4">Failed to load CRM data: {error}</p>
          <Button onClick={refresh} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              <span className="gradient-text">CRM Dashboard</span>
            </h1>
            <p className="text-muted-foreground mt-2">
              Track and manage your influencer outreach
            </p>
          </div>
          <Button onClick={refresh} variant="outline" disabled={isLoading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-primary">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Total</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-gray-600">{stats.draft}</div>
              <div className="text-sm text-muted-foreground">Not Contacted</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-blue-600">{stats.sent}</div>
              <div className="text-sm text-muted-foreground">Reached Out</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-green-600">{stats.replied}</div>
              <div className="text-sm text-muted-foreground">Responded</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-purple-600">{stats.interested}</div>
              <div className="text-sm text-muted-foreground">Interested</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search influencers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTERS.map((filter) => {
                const Icon = filter.icon
                return (
                  <SelectItem key={filter.value} value={filter.value}>
                    <div className="flex items-center">
                      <Icon className="mr-2 h-4 w-4" />
                      {filter.label}
                    </div>
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="h-64">
              <CardContent className="p-6">
                <div className="animate-pulse">
                  <div className="flex items-start space-x-4">
                    <div className="w-14 h-14 bg-gray-200 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="h-3 bg-gray-200 rounded"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredRelationships.length === 0 ? (
        <div className="text-center py-12">
          {relationships.length === 0 ? (
            <div>
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No influencers in your CRM yet</h3>
              <p className="text-muted-foreground mb-4">
                Start by searching for influencers and adding them to your CRM to track outreach.
              </p>
              <Button onClick={() => window.location.href = `/dashboard/brand/${businessProfileId}/search`}>
                Go to Search
              </Button>
            </div>
          ) : (
            <div>
              <Search className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No results found</h3>
              <p className="text-muted-foreground">
                Try adjusting your search or filter criteria.
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm text-muted-foreground">
              Showing {filteredRelationships.length} of {relationships.length} influencers
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRelationships.map((relationship) => (
              <InfluencerStatusCard
                key={relationship.id}
                relationship={relationship}
                onStatusUpdate={handleStatusUpdate}
                onViewDetails={onViewDetails}
                businessProfileId={businessProfileId}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
