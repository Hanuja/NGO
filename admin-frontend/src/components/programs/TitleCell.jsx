import { Star } from 'lucide-react';

export default function TitleCell({ image, title, subtitle, featured }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-navy to-royal">
        {image && <img src={image} alt="" className="h-full w-full object-cover" />}
      </span>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 font-semibold">
          {title} {featured && <Star className="h-3.5 w-3.5 shrink-0 fill-care-gold text-care-gold" aria-label="Featured" />}
        </p>
        {subtitle && <p className="max-w-md truncate text-xs text-muted">{subtitle}</p>}
      </div>
    </div>
  );
}
