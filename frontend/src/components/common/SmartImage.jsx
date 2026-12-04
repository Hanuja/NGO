import { useState } from 'react';
import { HandHeart } from 'lucide-react';

const GRADIENTS = [
  'from-navy via-royal to-navy-800',
  'from-royal via-navy to-navy-900',
  'from-navy-800 via-navy to-royal',
];

/**
 * Image with a branded fallback: when no image is set (or it fails to load) a soft
 * gradient panel with an icon is shown, so layouts never break.
 */
export default function SmartImage({ src, alt = '', className = '', icon: Icon = HandHeart, seed = 0, children }) {
  const [failed, setFailed] = useState(false);
  const showImage = src && !failed;
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {showImage ? (
        <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      ) : (
        <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${GRADIENTS[Math.abs(seed) % GRADIENTS.length]}`} role="img" aria-label={alt}>
          <div className="absolute inset-0 bg-grid opacity-40" />
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-care-gold/20 blur-2xl" />
          <Icon className="relative h-14 w-14 text-white/80" strokeWidth={1.4} />
        </div>
      )}
      {children}
    </div>
  );
}
