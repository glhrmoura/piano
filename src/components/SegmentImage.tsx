import React, { useCallback, useEffect, useRef } from 'react';
import { STAGE_WIDTH, type RiveSegment } from '@/utils/pianoLayout';

interface SegmentImageProps {
  segment: RiveSegment;
  onLoad: (id: string) => void;
}

export const SegmentImage: React.FC<SegmentImageProps> = ({ segment, onLoad }) => {
  const imageRef = useRef<HTMLImageElement | null>(null);

  const handleLoad = useCallback(() => onLoad(segment.id), [onLoad, segment.id]);

  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth > 0) handleLoad();
  }, [handleLoad]);

  return (
    <img
      ref={imageRef}
      src={segment.image}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      fetchPriority="high"
      onLoad={handleLoad}
      className="pointer-events-none absolute top-0 h-full select-none"
      style={{
        left: `${(segment.left / STAGE_WIDTH) * 100}%`,
        width: `${((segment.right - segment.left) / STAGE_WIDTH) * 100}%`,
        clipPath: segment.clipPath,
      }}
    />
  );
};
