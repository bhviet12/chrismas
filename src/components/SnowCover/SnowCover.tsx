import { useEffect, useRef, useState } from 'react';
import { createSnowEngine } from './snowEngine';
import type { SnowEngine } from './snowEngine';
import styles from './SnowCover.module.css';

// Snow covers the page again when nobody touches it for this long
const IDLE_MS = 30_000;
// Moving further than this while pressed is a wipe, not a click
const DRAG_PX = 10;

interface SnowCoverProps {
  /** Holds the snow off, e.g. while a photo, the letter or the video is open */
  paused: boolean;
}

/**
 * Snow that hides the page until it is wiped away and rolled into a ball.
 * Wiped areas can be used right away, without clearing the whole page.
 */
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
    const engine = engineRef.current;
    if (!engine || paused) return;

    let timer = 0;
    let press = { x: 0, y: 0, covered: false };

    const active = () => {
      engine.stopRefill();
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        setCleared(false);
        engine.snowBack();
      }, IDLE_MS);
    };

    const handleDown = (e: PointerEvent) => {
      active();
      // Checked before wiping: a tap on snow only wipes it
      press = { x: e.clientX, y: e.clientY, covered: engine.isCovered(e.clientX, e.clientY) };
      engine.wipe(e.clientX, e.clientY);
    };
    const handleMove = (e: PointerEvent) => {
      active();
      engine.wipe(e.clientX, e.clientY);
    };
    const handleUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') engine.lift();
    };
    const handleOut = (e: PointerEvent) => {
      if (!e.relatedTarget) engine.lift(); // left the window
    };
    const handleClick = (e: MouseEvent) => {
      const dragged = Math.hypot(e.clientX - press.x, e.clientY - press.y) > DRAG_PX;
      const onScene = e.target instanceof HTMLCanvasElement;
      if (onScene && (press.covered || dragged)) e.stopPropagation();
    };
    const handleWheel = (e: WheelEvent) => {
      active();
      // Don't zoom a tree nobody can see
      if (engine.isCovered(e.clientX, e.clientY)) e.stopPropagation();
    };

    active();
    // Capture phase, to act before the scene does
    window.addEventListener('pointerdown', handleDown, true);
    window.addEventListener('pointermove', handleMove, true);
    window.addEventListener('pointerup', handleUp, true);
    window.addEventListener('pointerout', handleOut, true);
    window.addEventListener('click', handleClick, true);
    window.addEventListener('wheel', handleWheel, true);
    window.addEventListener('keydown', active, true);
    return () => {
      clearTimeout(timer);
      engine.lift();
      window.removeEventListener('pointerdown', handleDown, true);
      window.removeEventListener('pointermove', handleMove, true);
      window.removeEventListener('pointerup', handleUp, true);
      window.removeEventListener('pointerout', handleOut, true);
      window.removeEventListener('click', handleClick, true);
      window.removeEventListener('wheel', handleWheel, true);
      window.removeEventListener('keydown', active, true);
    };
  }, [paused]);

  const snowAgain = () => {
    setCleared(false);
    engineRef.current?.restart();
  };

  return (
    <div className={styles.cover}>
      <canvas ref={canvasRef} className={styles.canvas} />
      <p className={`${styles.hint} ${showHint ? styles.hintVisible : ''}`}>
        ❄️ Lau tuyết để xem điều bất ngờ nhé ❄️
      </p>
      {cleared && (
        <button className={styles.ball} aria-label="Cho tuyết phủ lại" onClick={snowAgain} />
      )}
    </div>
  );
}
