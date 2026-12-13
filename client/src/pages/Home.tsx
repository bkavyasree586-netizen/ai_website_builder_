import { useNavigate } from 'react-router-dom';
import { Loader2, ArrowRight, WandSparkles, AlertCircle } from 'lucide-react';
import React, { useState } from "react";
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import LoaderSteps from '../components/LoaderSteps';
import { createProject } from '../lib/api';
import { getApiErrorMessage, getStoredToken, isAuthError } from '../lib/axios';

function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const promptFromAuth = (location.state as { prompt?: string } | null)?.prompt ?? '';
  const [text, setText] = useState<string>(promptFromAuth);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onSubmitHandler = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = text.trim();
    if (!prompt) {
      const msg = 'Please describe the website you want to create.';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    if (!getStoredToken()) {
      navigate('/auth', { state: { from: '/', prompt, mode: 'sign-in' } });
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const { projectId, message } = await createProject(prompt);
      toast.success(message || 'Project created successfully');
      setText('');
      window.dispatchEvent(new Event('auth-changed'));
      navigate(`/projects/${projectId}`);
    } catch (error) {
      if (isAuthError(error)) return;
      const msg = getApiErrorMessage(error, 'Failed to create project');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const brands = [
    "Framer",
    "HUAWEI",
    "Instagram",
    "Microsoft",
    "Walmart",
  ];

  return (
    <div>
      {/* Smooth Background Gradient */}
      <div className="pointer-events-none absolute inset-0
        bg-[radial-gradient(ellipse_at_50%_35%,rgba(37,99,235,0.19)_0%,rgba(14,35,75,0.10)_50%,transparent_72%)]" />

      {/* Subtle Blue Ambient Glow */}
      <div className="pointer-events-none absolute left-1/2 top-40
        h-[350px] w-[350px] -translate-x-1/2 rounded-full
        bg-blue-500/[0.08] blur-[120px]
        sm:h-[500px] sm:w-[500px]" />

      {/* Hero Section */}
      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-76px)]
        max-w-7xl flex-col items-center justify-center
        px-5 pb-20 pt-16 text-center
        sm:px-8 sm:pt-20 lg:pt-24">

        {/* Announcement Badge */}
        <button
          type="button"
          onClick={() =>
            navigate(getStoredToken() ? '/projects' : '/auth', {
              state: getStoredToken()
                ? undefined
                : { from: '/projects', mode: 'sign-up' },
            })
          }
          className="mb-8 inline-flex items-center gap-2
            rounded-full border border-blue-400/20
            bg-blue-500/[0.08] px-3 py-2
            text-xs text-gray-300 transition
            hover:border-blue-400/40
            hover:bg-blue-500/15 sm:text-sm">

          <span className="rounded-full bg-blue-500
            px-2 py-1 text-[10px] font-semibold text-white">
            NEW
          </span>

          <span>Try 30 days free trial</span>

          <ArrowRight size={14} />
        </button>

        {/* Main Heading */}
        <h1 className="max-w-4xl text-[36px]
          font-semibold leading-[1.18] tracking-[-0.04em]
          text-white sm:text-5xl md:text-[58px]
          lg:text-[64px]">

          Your ideas deserve
          <span className="block bg-gradient-to-r
            from-blue-300 via-white to-cyan-300
            bg-clip-text text-transparent">
            beautiful websites.
          </span>
        </h1>

        {/* Description */}
        <p className="mt-6 max-w-lg text-sm
          leading-7 text-gray-400 sm:text-base">
          Create, customize and launch stunning websites
          in minutes. Just describe your vision,
          and let AI do the magic.
        </p>

        {/* Prompt Input */}
        <form
          onSubmit={onSubmitHandler}
          className="mt-9 w-full max-w-[620px]
            rounded-2xl border border-white/[0.12]
            bg-[#111a29]/80 p-3 text-left
            shadow-[0_15px_60px_rgba(0,0,0,0.25)]
            backdrop-blur-2xl
            transition-all duration-300
            focus-within:border-blue-400/40
            focus-within:shadow-[0_0_35px_rgba(59,130,246,0.10)]"
        >
          <textarea
            placeholder="Describe the website you want to create..."
            rows={3}
            value={text}
            disabled={loading}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
              setText(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            className="min-h-[90px] w-full resize-none
              bg-transparent p-3 text-sm leading-6
              text-white outline-none
              placeholder:text-gray-500 disabled:opacity-60 sm:min-h-[105px]"
          />

          <div className="flex items-center justify-between
            border-t border-white/[0.07] px-2 pt-3">

            <span className="hidden items-center gap-2
              text-xs text-gray-500 sm:flex">
              <WandSparkles size={15} />
              AI-powered website generation
            </span>

            <button
              type="submit"
              disabled={loading}
              className="ml-auto inline-flex min-h-10 cursor-pointer
                items-center gap-2 rounded-xl
                bg-blue-500 px-5 py-2.5
                text-sm font-medium text-white
                shadow-lg shadow-blue-500/20
                transition-all duration-200
                hover:-translate-y-0.5
                hover:bg-blue-400
                hover:shadow-blue-500/30
                active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {!loading ? (
                <span>Create with AI</span>
              ) : (
                <>
                  <span>Creating</span>
                  <Loader2 className="animate-spin size-5 text-white" />
                </>
              )}
            </button>
          </div>
        </form>

        {loading && (
          <div className="mt-6 w-full max-w-[620px]">
            <LoaderSteps />
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 flex w-full max-w-[620px] items-center gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-left text-xs text-red-200 sm:text-sm"
          >
            <AlertCircle className="size-4 shrink-0 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Trusted Brands */}
        <div className="mt-16 w-full max-w-4xl">
          <p className="mb-7 text-[10px]
            font-semibold uppercase tracking-[0.2em]
            text-gray-500 sm:text-xs">
            Inspired by the world's leading brands
          </p>

          <div className="flex flex-wrap items-center
            justify-center gap-x-8 gap-y-6
            sm:gap-x-12 md:gap-x-14">

            {brands.map((brand) => (
              <span
                key={brand}
                className="cursor-default text-base
                  font-semibold tracking-tight
                  text-gray-500 transition duration-300
                  hover:text-white sm:text-lg"
              >
                {brand}
              </span>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export default Home;
