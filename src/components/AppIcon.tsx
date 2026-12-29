import { useState } from 'react';
import { Package } from 'lucide-react';

interface AppIconProps {
  src?: string;
  alt: string;
  sizeClass?: string;
  roundedClass?: string;
  className?: string;
}

const ICON_ZOOM_CLASSES: { match: string; cls: string }[] = [
  { match: 'icon_action_game_', cls: 'scale-[1.46]' },
  { match: 'icon_photo_editor_', cls: 'scale-[1.66]' },
];

export function AppIcon({
  src,
  alt,
  sizeClass = 'w-14 h-14',
  roundedClass = 'rounded-[22%]',
  className = '',
}: AppIconProps) {
  const [failed, setFailed] = useState(false);
  const zoomClass = src ? ICON_ZOOM_CLASSES.find((item) => src.includes(item.match))?.cls ?? '' : '';

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} ${className} shrink-0 bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-600 flex items-center justify-center text-white shadow-sm`}
        aria-label={alt}
      >
        <Package className="w-1/2 h-1/2 opacity-90" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${roundedClass} ${className} shrink-0 overflow-hidden bg-slate-100 shadow-sm ring-1 ring-black/5`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${zoomClass}`}
      />
    </div>
  );
}
