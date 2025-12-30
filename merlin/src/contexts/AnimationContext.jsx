import { createContext, useContext, useState } from 'react';

const AnimationContext = createContext();

export const useAnimation = () => {
  const context = useContext(AnimationContext);
  if (!context) {
    throw new Error('useAnimation must be used within AnimationProvider');
  }
  return context;
};

export const AnimationProvider = ({ children }) => {
  const [currentAnimation, setCurrentAnimation] = useState('idle');

  const playThinking = () => {
    setCurrentAnimation('thinking');
  };

  const playIdle = () => {
    setCurrentAnimation('idle');
  };

  const playHi = () => {
    setCurrentAnimation('hi');
  };

  return (
    <AnimationContext.Provider
      value={{
        currentAnimation,
        playThinking,
        playIdle,
        playHi,
      }}
    >
      {children}
    </AnimationContext.Provider>
  );
};
