import { useEffect, useState } from "react";

interface LoadingScreenProps {
  onComplete?: () => void;
  minDuration?: number;
}

export function LoadingScreen({ onComplete, minDuration = 2000 }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          onComplete?.();
          return 100;
        }
        return prev + 2;
      });
    }, minDuration / 50);

    return () => clearInterval(interval);
  }, [minDuration, onComplete]);

  return (
    <div className="fixed inset-0 bg-background flex flex-col items-center justify-center z-50">
      {/* Logo */}
      <div className="mb-8 animate-fade-in">
        <div className="flex items-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg animate-pulse-glow">
            <span className="text-3xl font-bold text-primary-foreground">R</span>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">Regix Academy</h1>
            <p className="text-sm text-muted-foreground">Master Video Editing</p>
          </div>
        </div>
      </div>

      {/* Loading spinner */}
      <div className="relative mb-6">
        <div className="loading-spinner" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-medium text-primary">{progress}%</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-64 h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-100 ease-out rounded-full"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Loading text */}
      <p className="mt-4 text-sm text-muted-foreground animate-pulse">
        Loading your learning experience...
      </p>
    </div>
  );
}
