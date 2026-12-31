import { useEffect } from 'react';
import type { GiftContent } from '../../types';
import styles from './UI.module.css';

interface GiftViewerProps {
  content: GiftContent;
  /** Which box was opened, picks the message for empty ones */
  index: number;
  onClose: () => void;
}

const LABELS: Record<GiftContent, string> = {
  letter: 'Bức thư',
  video: 'Video',
  empty: 'Hộp trống',
};

const EMPTY_MESSAGES = [
  'Ơ, hộp này trống rồi!',
  'Chưa đúng hộp rồi!',
  'Hụt mất rồi!',
  'Trong này chỉ có tuyết thôi!',
];

const VIDEO_URL = '/gift-video.mp4';

export default function GiftViewer({ content, index, onClose }: GiftViewerProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className={styles.viewer}
      role="dialog"
      aria-modal="true"
      aria-label={LABELS[content]}
      onClick={onClose}
      onWheel={(e) => e.stopPropagation()}
    >
      {content === 'empty' && (
        <div className={`${styles.letter} ${styles.empty}`} onClick={(e) => e.stopPropagation()}>
          <h2>{EMPTY_MESSAGES[index % EMPTY_MESSAGES.length]}</h2>
          <p>Tìm tiếp ở hộp khác nhé 🎁</p>
          <button className={styles.startButton} onClick={onClose}>
            TÌM TIẾP
          </button>
        </div>
      )}
      {content === 'letter' && (
        <article className={styles.letter} onClick={(e) => e.stopPropagation()}>
          <h2>Xin chào vợ thúi,</h2>
          <p>
            Giáng sinh năm nay là lần thứ 2 chúng ta ở bên nhau rồi, chúc vợ thúi 1 giáng sinh thật
            vui vẻ, thật xinh gái hơn nhé.
          </p>
          <p className={styles.signature}>Anh yêu em ❤️</p>
        </article>
      )}
      {content === 'video' && (
        <div className={styles.photoFrame} onClick={(e) => e.stopPropagation()}>
          <video className={styles.photo} src={VIDEO_URL} controls autoPlay playsInline />
        </div>
      )}
      <button className={`${styles.viewerButton} ${styles.close}`} aria-label="Đóng" onClick={onClose}>
        ×
      </button>
    </div>
  );
}
