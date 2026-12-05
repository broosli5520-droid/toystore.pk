import { Package } from 'lucide-react';
import { useState } from 'react';

interface ToyVisualProps {
  src?: string;
  alt: string;
  className?: string;
  accentColor?: string;
  mediaType?: 'image' | 'video';
  controls?: boolean;
  poster?: string;
}

export function isVideoUrl(url?: string, explicitType?: 'image' | 'video'): boolean {
  if (explicitType === 'video') return true;
  if (!url) return false;
  const clean = url.split('?')[0].toLowerCase();
  return (
    clean.endsWith('.mp4') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.m4v') ||
    clean.endsWith('.ogg')
  );
}

export function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  );
  if (match?.[1]) {
    return `https://www.youtube.com/embed/${match[1]}?autoplay=1&mute=1&loop=1&playlist=${match[1]}&rel=0`;
  }
  return null;
}

export function ToyVisual({
  src,
  alt,
  className = 'w-full h-full object-cover',
  accentColor = '#1D4ED8',
  mediaType,
  controls = false,
  poster,
}: ToyVisualProps) {
  const [failed, setFailed] = useState(false);

  const ytEmbed = getYouTubeEmbedUrl(src);
  if (ytEmbed) {
    return (
      <iframe
        src={ytEmbed}
        title={alt}
        className={className}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  }

  if (src && isVideoUrl(src, mediaType) && !failed) {
    return (
      <video
        src={src}
        poster={poster}
        aria-label={alt}
        autoPlay
        muted={!controls}
        loop
        playsInline
        controls={controls}
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-4 text-center select-none ${className}`}
        style={{
          background: `radial-gradient(circle at 30% 25%, ${accentColor}1E, transparent 60%), linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 100%)`,
        }}
      >
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center mb-2 shadow-sm"
          style={{ backgroundColor: `${accentColor}1A`, color: accentColor }}
        >
          <Package className="w-6 h-6" />
        </div>
        <span className="text-xs font-medium text-slate-600 line-clamp-2 max-w-[160px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
