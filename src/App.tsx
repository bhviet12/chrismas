import { useCallback, useState, useRef } from 'react';
import ChristmasScene from './components/ChristmasScene';
import SnowCover from './components/SnowCover';
import { GiftViewer, PhotoViewer, StartButton, StatusBadge } from './components/UI';
import type { GiftContent, SceneItem } from './types';
import { PHOTOS } from './utils/photoRing';
import { GIFT_COUNT } from './utils/winterScene';
import styles from './App.module.css';

const MUSIC_URL = '/audio.mp3';

/** Hides the letter and the video in two random boxes */
function hideGifts(): GiftContent[] {
  const contents: GiftContent[] = Array(GIFT_COUNT).fill('empty');
  const letter = Math.floor(Math.random() * GIFT_COUNT);
  const video = (letter + 1 + Math.floor(Math.random() * (GIFT_COUNT - 1))) % GIFT_COUNT;
  contents[letter] = 'letter';
  contents[video] = 'video';
  return contents;
}

function App() {
  const [isStarted, setIsStarted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [openItem, setOpenItem] = useState<SceneItem | null>(null);

  const [giftContents] = useState(hideGifts);
  const [found, setFound] = useState<GiftContent[]>([]);

  const playMusic = useCallback(() => {
    audioRef.current?.play().catch((e) => console.error('Failed to play audio:', e));
  }, []);

  const handleItemClick = useCallback((item: SceneItem) => {
    setOpenItem(item);
    if (item.kind !== 'gift') return;

    const content = giftContents[item.index];
    // The video has its own sound
    if (content === 'video') audioRef.current?.pause();
    if (content !== 'empty') {
      setFound((prev) => (prev.includes(content) ? prev : [...prev, content]));
    }
  }, [giftContents]);

  const showPhoto = useCallback((index: number) => setOpenItem({ kind: 'photo', index }), []);

  const closeItem = useCallback(() => {
    setOpenItem(null);
    if (audioRef.current?.paused) playMusic();
  }, [playMusic]);

  const handleStart = () => {
    setIsStarted(true);

    // Start background music
    if (!audioRef.current) {
      audioRef.current = new Audio(MUSIC_URL);
      audioRef.current.loop = true;
      audioRef.current.volume = 1.0;
    }

    playMusic();
  };

  const statusText =
    isStarted && found.length < 2
      ? `🎁 Tìm 2 món quà bí mật trong ${GIFT_COUNT} hộp: ${found.length}/2`
      : '🎄 Giang Sinh An Lanh 🎄';

  return (
    <div className={styles.app}>
      <ChristmasScene
        isStarted={isStarted}
        paused={openItem !== null}
        onItemClick={handleItemClick}
      />

      <div className={styles.uiLayer}>
        <StatusBadge text={statusText} color={isStarted ? '#3b4a6b' : '#FFF'} />
        {!isStarted && <StartButton onClick={handleStart} />}
      </div>

      {isStarted && <SnowCover paused={openItem !== null} />}

      {openItem?.kind === 'photo' && (
        <PhotoViewer
          photos={PHOTOS}
          index={openItem.index}
          onChange={showPhoto}
          onClose={closeItem}
        />
      )}
      {openItem?.kind === 'gift' && (
        <GiftViewer
          content={giftContents[openItem.index]}
          index={openItem.index}
          onClose={closeItem}
        />
      )}
    </div>
  );
}

export default App;
