
import React, { useEffect, useState } from 'react';
import { CheckCircle2, Code2, Layout, Palette, Sparkles } from 'lucide-react';

const steps = [
  { icon: Layout, label: 'Planning the page layout...' },
  { icon: Code2, label: 'Generating responsive HTML...' },
  { icon: Palette, label: 'Applying the visual style...' },
  { icon: Sparkles, label: 'Preparing your live preview...' },
];

const STEP_DURATION = 5000;

const LoaderSteps: React.FC = () => {
  const [current, setCurrent] = useState<number>(0);
  const [progress, setProgress] = useState<number>(12);

  useEffect(() => {
    const stepInterval = setInterval(() => {
      setCurrent((prev) => Math.min(prev + 1, steps.length - 1));
    }, STEP_DURATION);
    const progressInterval = setInterval(() => {
      setProgress((prev) => Math.min(prev + 4, 90));
    }, 900);

    return () => {
      clearInterval(stepInterval);
      clearInterval(progressInterval);
    };
  }, []);

  return (
    <section
      aria-busy="true"
      aria-label="Generating your website"
      className="flex w-full flex-col items-center justify-center gap-5 rounded-2xl border border-white/10 bg-[#111a29]/95 p-6 text-white shadow-xl backdrop-blur-xl sm:p-8"
    >
      <div className="relative">
        <div className="absolute -inset-1 rounded-full bg-blue-500/40 blur-md animate-pulse" />
        <div className="relative rounded-full border border-blue-400/20 bg-[#0b1220] p-4">
          <Sparkles className="size-7 text-blue-300 animate-pulse" />
        </div>
      </div>

      <div className="text-center">
        <h2 className="text-lg font-semibold text-white">Building your website</h2>
        <p className="mt-1 text-xs text-gray-400">
          Generation can take up to about 25 seconds. Please keep this page open.
        </p>
      </div>

      <ol className="w-full max-w-md space-y-2.5" aria-live="polite">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isDone = index < current;
          const isCurrent = index === current;

          return (
            <li
              key={step.label}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                isCurrent
                  ? 'border-blue-400/30 bg-blue-500/10 text-white'
                  : 'border-white/5 bg-black/10 text-gray-500'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
              ) : (
                <Icon
                  className={`size-4 shrink-0 ${
                    isCurrent ? 'text-blue-300 animate-pulse' : 'text-gray-600'
                  }`}
                />
              )}
              <span>{step.label}</span>
            </li>
          );
        })}
      </ol>

      <div
        className="h-2 w-full max-w-md overflow-hidden rounded-full bg-gray-800"
        role="progressbar"
        aria-label="Estimated generation progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-400 to-cyan-300 transition-[width] duration-700 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </section>
  );
};

export default LoaderSteps;
