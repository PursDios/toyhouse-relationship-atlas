import { Heart } from 'lucide-react';

export const HeartMeter: React.FC<{ hearts?: number; color: string }> = ({
  hearts,
  color,
}) => {
  if (!hearts) return null;
  return (
    <div className="flex items-center gap-0.5" title={`Bond strength: ${hearts}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Heart
          key={i}
          className="h-3 w-3"
          style={{
            color: i <= hearts ? color : 'rgba(148,163,184,0.28)',
            fill: i <= hearts ? color : 'transparent',
          }}
        />
      ))}
    </div>
  );
};
