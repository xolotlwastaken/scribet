'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Loader2, Search } from 'lucide-react'

interface SearchFormProps {
  onSearch: (query: string) => void
  isLoading: boolean
}

export function SearchForm({ onSearch, isLoading }: SearchFormProps) {
  const [query, setQuery] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      onSearch(query.trim())
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="search-query">
            Describe your product or target audience
          </Label>
          <Input
            id="search-query"
            type="text"
            placeholder="e.g., 'productivity app for developers' or 'fitness tracking for runners'"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full"
            disabled={isLoading}
          />
        </div>
        <Button
          type="submit"
          disabled={!query.trim() || isLoading}
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Searching...
            </>
          ) : (
            <>
              <Search className="mr-2 h-4 w-4" />
              Find Influencers
            </>
          )}
        </Button>
      </form>
    </Card>
  )
}
