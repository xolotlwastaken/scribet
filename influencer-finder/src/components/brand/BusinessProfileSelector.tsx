import { BusinessProfile } from '@/types/businessProfile';

interface BusinessProfileSelectorProps {
  profiles: BusinessProfile[];
  selectedProfileId?: string;
  onSelect: (id: string) => void;
}

export function BusinessProfileSelector({ profiles, selectedProfileId, onSelect }: BusinessProfileSelectorProps) {
  return (
    <div className="flex gap-2 flex-wrap">
      {profiles.map(profile => (
        <button
          key={profile.id}
          className={`px-3 py-1 rounded border text-sm ${profile.id === selectedProfileId ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:bg-muted'}`}
          onClick={() => onSelect(profile.id)}
        >
          {profile.company_name}
        </button>
      ))}
    </div>
  );
}
