import { useEffect, useRef } from 'react';
import ThreeDViewer from './3dViewer';
import { AnimationProvider, useAnimation } from '../contexts/AnimationContext';

const SceneContent = () => {
  const { playHi, playThinking, playIdle } = useAnimation();
  const thinkingTimeoutRef = useRef(null);
  const isAnimatingRef = useRef(false);

  // Custom thinking animation handler with 2-second middle step
  const playThinkingTimed = () => {
    console.log('[Scene] Thinking animation requested, isAnimating:', isAnimatingRef.current);

    // Block if animation is currently playing
    if (isAnimatingRef.current) {
      console.log('[Scene] ❌ Thinking animation REJECTED - animation already in progress');
      return;
    }

    console.log('[Scene] ✅ Thinking animation ACCEPTED - starting sequence');

    // Clear any existing timeout
    if (thinkingTimeoutRef.current) {
      clearTimeout(thinkingTimeoutRef.current);
    }

    isAnimatingRef.current = true;

    // Start thinking animation (thinking_start -> thinking loop)
    playThinking();

    // After 2 seconds, transition to idle (thinking_end -> idle)
    thinkingTimeoutRef.current = setTimeout(() => {
      console.log('[Scene] Thinking → Idle transition starting');
      playIdle();

      // Wait for thinking_end animation to complete (~1 second)
      setTimeout(() => {
        console.log('[Scene] Thinking sequence complete - ready for new animation');
        isAnimatingRef.current = false;
      }, 1000);
    }, 2000);
  };

  const handleHi = () => {
    console.log('[Scene] Hi animation requested, isAnimating:', isAnimatingRef.current);

    // Block if animation is currently playing
    if (isAnimatingRef.current) {
      console.log('[Scene] ❌ Hi animation REJECTED - animation already in progress');
      return;
    }

    console.log('[Scene] ✅ Hi animation ACCEPTED - starting sequence');

    // Clear any thinking timeout
    if (thinkingTimeoutRef.current) {
      clearTimeout(thinkingTimeoutRef.current);
    }

    isAnimatingRef.current = true;

    // Play hi animation (will automatically transition to idle when complete)
    // The 3dViewer.jsx handles the hi -> idle transition via onAnimationGroupEndObservable
    playHi();

    // Hi animation takes ~2 seconds
    setTimeout(() => {
      console.log('[Scene] Hi animation complete - ready for new animation');
      isAnimatingRef.current = false;
    }, 2000);
  };

  useEffect(() => {
    const handleKeyDown = (event) => {
      console.log('[Scene] Key pressed:', event.key);

      if (event.key === '1') {
        console.log('[Scene] Hotkey 1 detected - requesting hi animation');
        handleHi();
      } else if (event.key === '2') {
        console.log('[Scene] Hotkey 2 detected - requesting thinking animation');
        playThinkingTimed();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (thinkingTimeoutRef.current) {
        clearTimeout(thinkingTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="w-full h-screen">
      <div
        className="h-full bg-black bg-opacity-30 backdrop-blur-sm overflow-hidden"
        style={{
          backgroundImage: 'url("/background2.png")',
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <ThreeDViewer />
      </div>
    </div>
  );
};

const Scene = () => {
  return (
    <AnimationProvider>
      <SceneContent />
    </AnimationProvider>
  );
};

export default Scene;
