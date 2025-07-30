import { BusinessProfile } from '@/types/businessProfile';

interface BusinessProfileCardProps {
  profile: BusinessProfile;
  onEdit?: () => void;
  onArchive?: () => void;
  onDelete?: () => void;
  isActive?: boolean;
}

export function BusinessProfileCard({ profile, onEdit, onArchive, onDelete, isActive }: BusinessProfileCardProps) {
  return (
    <div className={`border rounded-lg p-4 bg-card ${isActive ? 'border-primary' : 'border-border'}`}>
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-lg font-semibold text-foreground">{profile.company_name}</h3>
        {onEdit && (
          <button className="text-primary text-sm underline" onClick={onEdit}>Edit</button>
        )}
      </div>
      <div className="text-sm text-muted-foreground mb-2">{profile.industry}</div>
      <div className="mb-2">{profile.company_description}</div>
      <div className="text-xs text-muted-foreground mb-2">
        <span className="font-medium">Target:</span> {profile.target_audience}
      </div>
      {profile.preferred_niches.length > 0 && (
        <div className="text-xs text-muted-foreground mb-2">
          <span className="font-medium">Niches:</span> {profile.preferred_niches.join(', ')}
        </div>
      )}
      <div className="flex gap-2 mt-2">
        {onArchive && (
          <button className="text-xs text-yellow-600 underline" onClick={onArchive}>Archive</button>
        )}
        {onDelete && (
          <button className="text-xs text-destructive underline" onClick={onDelete}>Delete</button>
        )}
      </div>
    </div>
  );
}
