
import React, { useEffect, useState } from 'react';
import { Circle, Sparkles, Square, Triangle } from 'lucide-react';

const steps = [
  { icon: Sparkles, label: 'Analyzing your prompt request...' },
  { icon: Square, label: 'Generating page layout structure...' },
  { icon: Triangle, label: 'Assembling Tailwind UI components...' },
  { icon: Circle, label: 'Finalizing live preview website...' },
];

const STEP_DURATION = 4000;

const LoaderSteps: React.FC = () => {
  const [current, setCurrent] = useState<number>(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % steps.length);
    }, STEP_DURATION);

    return () => clearInterval(interval);
  }, []);

  const IconComponent = steps[current].icon;

  return (
    <div className="flex flex-col items-center justify-center h-full w-full bg-gray-950 text-white space-y-6 p-6">
      <div className="relative flex items-center justify-center">
        {/* Outer Glow Ring */}
        <div className="absolute size-20 rounded-full bg-indigo-600/20 animate-ping" />

        {/* Animated Icon Box */}
        <div className="p-4 rounded-2xl bg-indigo-600 text-white shadow-xl shadow-indigo-600/30">
          <IconComponent className="size-8 animate-bounce" />
        </div>
      </div>

      {/* Current Step Text */}
      <div className="text-center space-y-2 max-w-sm">
        <p className="text-base font-semibold text-gray-200 animate-fade-in transition-all">
          {steps[current].label}
        </p>
        <p className="text-xs text-gray-500">
          This may take around 30 to 60 seconds...
        </p>
      </div>
    </div>
  );
};

export default LoaderSteps;
