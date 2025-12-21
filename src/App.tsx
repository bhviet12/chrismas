import { useState, useRef } from 'react';
import ChristmasScene from './components/ChristmasScene';
import HandTracking from './components/HandTracking';
import { StartButton, StatusBadge, Guide } from './components/UI';
import type { GestureData, SceneState } from './types';
import styles from './App.module.css';

const MUSIC_URL = '/audio.mp3';

function App() {
  const [isStarted, setIsStarted] = useState(false);
  const [state, setState] = useState<SceneState>('TREE');
  const [handX, setHandX] = useState(0.5);
  const [statusText, setStatusText] = useState('🎄 Giang Sinh An Lanh 🎄');
  const [statusColor, setStatusColor] = useState('#FFF');

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleStart = () => {
    setIsStarted(true);

    // Start background music
    if (!audioRef.current) {
      audioRef.current = new Audio(MUSIC_URL);
      audioRef.current.loop = true;
      audioRef.current.volume = 1.0;
    }

    audioRef.current
      .play()
      .catch((e) => console.error('Failed to play audio:', e));
  };

  const handleGestureChange = (data: GestureData) => {
    setState(data.state);
    setHandX(data.handX);
    setStatusText(data.statusText);
    setStatusColor(data.statusColor);
  };

  return (
    <div className={styles.app}>
      <ChristmasScene state={state} handX={handX} isStarted={isStarted} />

      {isStarted && (
        <HandTracking onGestureChange={handleGestureChange} isStarted={isStarted} />
      )}

      <div className={styles.uiLayer}>
        <StatusBadge text={statusText} color={statusColor} />
        <Guide />
        {!isStarted && <StartButton onClick={handleStart} />}
      </div>
    </div>
  );
}

export default App;
