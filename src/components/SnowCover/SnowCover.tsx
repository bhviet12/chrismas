import { useEffect, useRef, useState } from 'react';
import { createSnowEngine } from './snowEngine';
import type { SnowEngine } from './snowEngine';
import styles from './SnowCover.module.css';

// Snow returns when nobody touches the cleared page for this long
const IDLE_MS = 30_000;
const ACTIVITY = ['pointermove', 'pointerdown', 'wheel', 'keydown'];

interface SnowCoverProps {
  /** Holds the snow off, e.g. while a photo, the letter or the video is open */
  paused: boolean;
}

/** Snow that hides the page until it is wiped away and rolled into a ball. */
export default function SnowCover({ paused }: SnowCoverProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SnowEngine | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = createSnowEngine(canvasRef.current, (event) => {
      setShowHint(event === 'covered');
      if (event === 'cleared') setCleared(true);
    });
    engineRef.current = engine;
    return () => engine.destroy();
  }, []);

  useEffect(() => {
    if (!cleared || paused) return;
    let timer = 0;
    const waitForIdle = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        setCleared(false);
        engineRef.current?.snowBack();
      }, IDLE_MS);
    };
    waitForIdle();
    ACTIVITY.forEach((name) => window.addEventListener(name, waitForIdle));
    return () => {
      clearTimeout(timer);
      ACTIVITY.forEach((name) => window.removeEventListener(name, waitForIdle));
    };
  }, [cleared, paused]);

  const snowAgain = () => {
    setCleared(false);
    engineRef.current?.restart();
  };

  return (
    <div
      className={`${styles.cover} ${cleared ? styles.cleared : ''}`}
      onPointerDown={(e) => engineRef.current?.wipe(e.clientX, e.clientY)}
      onPointerMove={(e) => engineRef.current?.wipe(e.clientX, e.clientY)}
      onPointerUp={(e) => {
        if (e.pointerType !== 'mouse') engineRef.current?.lift();
      }}
      onPointerLeave={() => engineRef.current?.lift()}
      onWheel={(e) => {
        // Don't zoom the hidden tree
        if (!cleared) e.stopPropagation();
      }}
    >
      <canvas ref={canvasRef} className={styles.canvas} />
      <p className={`${styles.hint} ${showHint ? styles.hintVisible : ''}`}>
        ❄️ Lau hết tuyết để xem điều bất ngờ nhé ❄️
      </p>
      {cleared && (
        <button className={styles.ball} aria-label="Cho tuyết phủ lại" onClick={snowAgain} />
      )}
    </div>
  );
}
