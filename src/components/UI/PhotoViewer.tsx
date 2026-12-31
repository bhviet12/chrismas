import { useEffect, useState } from 'react';
import type { MouseEvent, WheelEvent } from 'react';
import styles from './UI.module.css';

interface PhotoViewerProps {
  photos: string[];
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}

const MAX_ZOOM = 3;

export default function PhotoViewer({ photos, index, onChange, onClose }: PhotoViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [origin, setOrigin] = useState('50% 50%');

  useEffect(() => {
    const step = (by: number) => {
      setZoom(1);
      onChange((index + by + photos.length) % photos.length);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [index, photos.length, onChange, onClose]);

  const go = (e: MouseEvent, by: number) => {
    e.stopPropagation();
    setZoom(1);
    onChange((index + by + photos.length) % photos.length);
  };

  // Zoom around the point under the cursor
  const aim = (e: MouseEvent<HTMLImageElement>) => {
    const rect = e.currentTarget.parentElement!.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setOrigin(`${x}% ${y}%`);
  };

  const handleWheel = (e: WheelEvent) => {
    // Zoom the photo, not the tree behind it
    e.stopPropagation();
    const step = e.deltaY < 0 ? 0.25 : -0.25;
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(1, z + step)));
  };

  return (
    <div
      className={styles.viewer}
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh"
      onClick={onClose}
      onWheel={handleWheel}
    >
      <div key={index} className={styles.photoFrame} onClick={(e) => e.stopPropagation()}>
        <img
          className={styles.photo}
          src={photos[index]}
          alt={`Ảnh ${index + 1}`}
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: origin,
            cursor: zoom > 1 ? 'zoom-out' : 'zoom-in',
          }}
          onMouseMove={aim}
          onClick={(e) => {
            aim(e);
            setZoom((z) => (z > 1 ? 1 : 2));
          }}
        />
      </div>
      <button className={`${styles.viewerButton} ${styles.prev}`} aria-label="Ảnh trước" onClick={(e) => go(e, -1)}>
        ‹
      </button>
      <button className={`${styles.viewerButton} ${styles.next}`} aria-label="Ảnh sau" onClick={(e) => go(e, 1)}>
        ›
      </button>
      <button className={`${styles.viewerButton} ${styles.close}`} aria-label="Đóng" onClick={onClose}>
        ×
      </button>
    </div>
  );
}
