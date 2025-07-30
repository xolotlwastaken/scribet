import { BusinessProfile } from '@/types/businessProfile';
import { BusinessProfileCard } from './BusinessProfileCard';

interface BusinessProfileListProps {
  profiles: BusinessProfile[];
  activeProfileId?: string;
  onSelect?: (id: string) => void;
  onEdit?: (id: string) => void;
  onArchive?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export function BusinessProfileList({ profiles, activeProfileId, onSelect, onEdit, onArchive, onDelete }: BusinessProfileListProps) {
  if (!profiles.length) return <div className="text-muted-foreground">No business profiles found.</div>;
  return (
    <div className="grid gap-4">
      {profiles.map(profile => (
        <div key={profile.id} onClick={() => onSelect?.(profile.id)} className="cursor-pointer">
          <BusinessProfileCard
            profile={profile}
            isActive={profile.id === activeProfileId}
            onEdit={onEdit ? () => onEdit(profile.id) : undefined}
            onArchive={onArchive ? () => onArchive(profile.id) : undefined}
            onDelete={onDelete ? () => onDelete(profile.id) : undefined}
          />
        </div>
      ))}
    </div>
  );
}
