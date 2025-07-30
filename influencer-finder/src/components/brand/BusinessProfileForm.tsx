import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

export interface BusinessProfileFormProps {
  initialProfile?: {
    company_name: string;
    company_description: string;
    industry: string;
    website: string;
    target_audience: string;
    collaboration_budget: string;
    preferred_niches: string[];
  };
  availableNiches?: string[];
  onSubmit: (profile: any) => void;
  isLoading?: boolean;
  submitLabel?: string;
}

const DEFAULT_NICHES = [
  'Fashion', 'Beauty', 'Technology', 'Gaming', 'Fitness', 'Travel',
  'Food', 'Lifestyle', 'Business', 'Education', 'Entertainment', 'Sports'
];

export function BusinessProfileForm({
  initialProfile,
  availableNiches = DEFAULT_NICHES,
  onSubmit,
  isLoading = false,
  submitLabel = 'Save Profile',
}: BusinessProfileFormProps) {
  const [profile, setProfile] = useState(initialProfile || {
    company_name: '',
    company_description: '',
    industry: '',
    website: '',
    target_audience: '',
    collaboration_budget: '',
    preferred_niches: [],
  });

  const handleNicheToggle = (niche: string) => {
    setProfile(prev => ({
      ...prev,
      preferred_niches: prev.preferred_niches.includes(niche)
        ? prev.preferred_niches.filter(n => n !== niche)
        : [...prev.preferred_niches, niche]
    }));
  };

  const canSubmit = profile.company_name && profile.industry && profile.target_audience;

  return (
    <form
      className="space-y-6"
      onSubmit={e => {
        e.preventDefault();
        if (canSubmit) onSubmit(profile);
      }}
    >
      <div className="grid gap-4">
        <div>
          <Label htmlFor="company_name">Company Name *</Label>
          <Input
            id="company_name"
            value={profile.company_name}
            onChange={e => setProfile(prev => ({ ...prev, company_name: e.target.value }))}
            placeholder="Your company name"
            className="bg-background"
          />
        </div>
        <div>
          <Label htmlFor="industry">Industry *</Label>
          <Input
            id="industry"
            value={profile.industry}
            onChange={e => setProfile(prev => ({ ...prev, industry: e.target.value }))}
            placeholder="e.g., Fashion, Technology, Food & Beverage"
            className="bg-background"
          />
        </div>
        <div>
          <Label htmlFor="website">Company Website</Label>
          <Input
            id="website"
            type="url"
            value={profile.website}
            onChange={e => setProfile(prev => ({ ...prev, website: e.target.value }))}
            placeholder="https://yourcompany.com"
            className="bg-background"
          />
        </div>
        <div>
          <Label htmlFor="company_description">Company Description</Label>
          <Textarea
            id="company_description"
            value={profile.company_description}
            onChange={e => setProfile(prev => ({ ...prev, company_description: e.target.value }))}
            placeholder="Brief description of your company and what you do"
            className="bg-background"
            rows={3}
          />
        </div>
        <div>
          <Label htmlFor="target_audience">Target Audience *</Label>
          <Textarea
            id="target_audience"
            value={profile.target_audience}
            onChange={e => setProfile(prev => ({ ...prev, target_audience: e.target.value }))}
            placeholder="Describe your target audience (age, interests, demographics, etc.)"
            className="bg-background"
            rows={2}
          />
        </div>
        <div>
          <Label htmlFor="collaboration_budget">Collaboration Budget Range</Label>
          <Input
            id="collaboration_budget"
            value={profile.collaboration_budget}
            onChange={e => setProfile(prev => ({ ...prev, collaboration_budget: e.target.value }))}
            placeholder="e.g., $500-$2000 per campaign"
            className="bg-background"
          />
        </div>
        <div>
          <Label>Preferred Influencer Niches</Label>
          <p className="text-sm text-muted-foreground mb-3">
            Select the types of influencers you're most interested in working with
          </p>
          <div className="grid grid-cols-3 gap-2">
            {availableNiches.map(niche => (
              <button
                key={niche}
                type="button"
                onClick={() => handleNicheToggle(niche)}
                className={`
                  px-3 py-2 text-sm rounded-md border transition-colors
                  ${profile.preferred_niches.includes(niche)
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background text-foreground border-border hover:bg-muted'
                  }
                `}
              >
                {niche}
              </button>
            ))}
          </div>
        </div>
      </div>
      <Button
        type="submit"
        className="w-full"
        disabled={!canSubmit || isLoading}
      >
        {isLoading ? 'Saving...' : submitLabel}
      </Button>
    </form>
  );
}
