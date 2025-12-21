import { useEffect, useRef, useCallback } from 'react';
import { Hands } from '@mediapipe/hands';
import type { Results } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';
import type { GestureData } from '../../types';

interface HandTrackingProps {
  onGestureChange: (data: GestureData) => void;
  isStarted: boolean;
}

export default function HandTracking({ onGestureChange, isStarted }: HandTrackingProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const cameraRef = useRef<Camera | null>(null);
  const frameCountRef = useRef(0);
  const onGestureChangeRef = useRef(onGestureChange);

  // Keep the callback ref updated
  useEffect(() => {
    onGestureChangeRef.current = onGestureChange;
  }, [onGestureChange]);

  const processResults = useCallback((results: Results) => {
    if (!canvasRef.current) return;

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    try {
      // Draw camera preview
      ctx.clearRect(0, 0, 120, 90);
      ctx.drawImage(results.image, 0, 0, 120, 90);

      // Check for two-hand heart gesture first
      if (results.multiHandLandmarks && results.multiHandLandmarks.length === 2) {
        const h1 = results.multiHandLandmarks[0];
        const h2 = results.multiHandLandmarks[1];
        const distIndex = Math.hypot(h1[8].x - h2[8].x, h1[8].y - h2[8].y);
        const distThumb = Math.hypot(h1[4].x - h2[4].x, h1[4].y - h2[4].y);

        if (distIndex < 0.15 && distThumb < 0.15) {
          // Heart gesture detected
          onGestureChangeRef.current({
            state: 'HEART',
            handX: 0.5,
            statusText: '🫶 Anh Yêu Em',
            statusColor: '#FF69B4',
          });
          return;
        }
      }

      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const lm = results.multiHandLandmarks[0];
        const handX = lm[9].x;

        // Calculate hand openness
        const tips = [8, 12, 16, 20];
        const wrist = lm[0];
        let openDist = 0;

        tips.forEach((i) => {
          openDist += Math.hypot(lm[i].x - wrist.x, lm[i].y - wrist.y);
        });

        const avgDist = openDist / 4;
        const pinchDist = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y);

        // Determine gesture
        let gestureData: GestureData;

        if (avgDist < 0.25) {
          // Fist - close to tree
          gestureData = {
            state: 'TREE',
            handX,
            statusText: '✊ Thu Cây Thông',
            statusColor: '#FFD700',
          };
        } else if (pinchDist < 0.05) {
          // Pinch - view photo
          gestureData = {
            state: 'PHOTO',
            handX,
            statusText: '👌 Xem Ảnh',
            statusColor: '#00FFFF',
          };
        } else {
          // Open hand - explode
          gestureData = {
            state: 'EXPLODE',
            handX,
            statusText: '🖐 Bung Quà & Ảnh',
            statusColor: '#FFA500',
          };
        }

        onGestureChangeRef.current(gestureData);
      } else {
        // No hand detected - default to tree
        onGestureChangeRef.current({
          state: 'TREE',
          handX: 0.5,
          statusText: '🎄 Giang Sinh An Lanh 🎄',
          statusColor: '#FFF',
        });
      }
    } catch (error) {
      console.error('Error processing hand tracking results:', error);
    }
  }, []);

  useEffect(() => {
    if (!isStarted || !videoRef.current) return;

    let isCleanedUp = false;

    // Initialize MediaPipe Hands
    const hands = new Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    hands.onResults(processResults);
    handsRef.current = hands;

    // Initialize camera
    const camera = new Camera(videoRef.current, {
      onFrame: async () => {
        if (isCleanedUp) return;
        frameCountRef.current++;
        // Process every 2nd frame to improve performance
        if (frameCountRef.current % 2 !== 0) return;
        if (videoRef.current && handsRef.current) {
          try {
            await handsRef.current.send({ image: videoRef.current });
          } catch (error) {
            console.error('Error sending frame to MediaPipe:', error);
          }
        }
      },
      width: 320,
      height: 240,
    });

    camera.start().catch((error) => {
      console.error('Error starting camera:', error);
    });
    cameraRef.current = camera;

    // Cleanup
    return () => {
      isCleanedUp = true;
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
      if (handsRef.current) {
        handsRef.current.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStarted]);

  return (
    <>
      <video ref={videoRef} className="input_video" style={{ display: 'none' }} />
      <canvas
        ref={canvasRef}
        width={120}
        height={90}
        style={{
          position: 'absolute',
          top: '15px',
          right: '15px',
          border: '2px solid rgba(255, 0, 0, 0.5)',
          transform: 'scaleX(-1)',
          opacity: 0.6,
          borderRadius: '8px',
        }}
      />
    </>
  );
}
