import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowBigDown,
  Eye,
  EyeOff,
  Loader2,
  Code2,
  Save,
  X,
  Smartphone,
  Tablet,
  Laptop,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import Sidebar from '../components/Sidebar';
import ProjectPreview from '../components/ProjectPreview';
import VersionHistory from '../components/VersionHistory';
import { type Project, type Version } from '../types';
import {
  getProject,
  rollbackProjectVersion,
  saveProjectCode,
  togglePublishProject,
} from '../lib/api';
import { getApiErrorMessage } from '../lib/axios';

const Projects: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [isRestoring, setIsRestoring] = useState<boolean>(false);
  const [isCodeEditorOpen, setIsCodeEditorOpen] = useState(false);
  const [draftCode, setDraftCode] = useState('');
  const [isSavingCode, setIsSavingCode] = useState(false);
  const [device, setDevice] = useState<'phone' | 'tablet' | 'desktop'>('desktop');
  const [isChatOpen, setIsChatOpen] = useState<boolean>(() => window.innerWidth >= 640);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const fetchProject = useCallback(async () => {
    if (!projectId) {
      setError('Invalid project ID');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getProject(projectId);
      setProject(data);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to load project');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void fetchProject();
    });
    return () => {
      active = false;
    };
  }, [fetchProject]);

  // Download Clean Source Code HTML
  const downloadCode = () => {
    const code = project?.current_code;
    if (!code) {
      toast.error('No code available to download');
      return;
    }

    const file = new Blob([code], { type: 'text/html' });
    const element = document.createElement('a');
    const url = URL.createObjectURL(file);
    element.href = url;
    element.download = 'index.html';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    URL.revokeObjectURL(url);
    toast.success('Downloaded index.html');
  };

  const openCodeEditor = () => {
    setDraftCode(project?.current_code ?? '');
    setIsCodeEditorOpen(true);
  };

  const saveCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!project || isSavingCode) return;

    setIsSavingCode(true);
    try {
      const result = await saveProjectCode(project.id, draftCode);
      setProject((previous) =>
        previous
          ? {
              ...previous,
              current_code: draftCode,
              current_version_index: result.version.id,
              versions: [...previous.versions, result.version],
            }
          : previous
      );
      setIsCodeEditorOpen(false);
      toast.success(result.message);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not save your website code.'));
    } finally {
      setIsSavingCode(false);
    }
  };

  // Toggle Community Publish State
  const togglePublish = async () => {
    if (!project || isPublishing) return;

    setIsPublishing(true);
    try {
      const res = await togglePublishProject(project.id);
      setProject((prev) =>
        prev ? { ...prev, isPublished: res.isPublished } : null
      );
      toast.success(
        res.message ||
          (res.isPublished
            ? 'Project published to community'
            : 'Project unpublished')
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update publish status'));
    } finally {
      setIsPublishing(false);
    }
  };

  const restoreVersion = async (v: Version) => {
    if (!project || isRestoring) return;

    setIsRestoring(true);
    try {
      const res = await rollbackProjectVersion(project.id, v.id);
      setProject((prev) =>
        prev
          ? {
              ...prev,
              current_code: res.project.current_code || v.code,
              current_version_index:
                res.project.current_version_index || v.id,
            }
          : null
      );
      setPreviewId(null);
      toast.success(res.message || 'Version restored');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to restore version'));
    } finally {
      setIsRestoring(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-black text-white">
        <Loader2 className="size-8 animate-spin text-indigo-500" />
        <p className="text-sm text-gray-400">Loading project workspace...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#080b12] px-4 text-white">
        <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
          <AlertCircle className="size-8 text-red-400" />
          <h2 className="text-lg font-semibold text-white">Unable to open project</h2>
          <p className="text-sm text-red-200">{error || 'Project not found'}</p>
          <div className="mt-2 flex items-center gap-3">
            <button
              onClick={() => void fetchProject()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 cursor-pointer"
            >
              <RefreshCw size={15} />
              Retry
            </button>
            <button
              onClick={() => navigate('/projects')}
              className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-gray-200 transition hover:bg-white/10 cursor-pointer"
            >
              Back to Projects
            </button>
          </div>
        </div>
      </div>
    );
  }

  const previewVersion = project.versions.find((v) => v.id === previewId);
  const shownProject = previewVersion
    ? { ...project, current_code: previewVersion.code }
    : project;

  return (
    <div className="flex flex-col h-screen w-full bg-black text-white overflow-hidden">
      {/* Top Workspace Navigation Bar */}
      <div className="flex items-center justify-between border-b border-gray-800 bg-gray-950 px-4 py-2 text-sm no-scrollbar">
        {/* Left Section: Chat Toggle, Logo & Title */}
        <div className="flex min-w-[180px] items-center gap-3">
          <button
            onClick={() => setIsChatOpen((o) => !o)}
            title={isChatOpen ? 'Hide chat' : 'Show chat'}
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-800 hover:text-white"
          >
            {isChatOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
          <img
            src="/favicon.svg"
            alt="Logo"
            onClick={() => navigate('/')}
            className="h-6 w-auto cursor-pointer"
          />
          <p className="hidden max-w-[160px] truncate text-xs font-medium sm:block">
            {project.name}
          </p>
        </div>

        {/* Middle Section: Device View Switcher */}
        <div className="flex items-center gap-1 rounded-lg bg-gray-900 p-1 border border-gray-800">
          <button
            onClick={() => setDevice('phone')}
            className={`p-1.5 rounded-md transition ${
              device === 'phone'
                ? 'bg-gray-800 text-indigo-400'
                : 'text-gray-400 hover:text-white'
            }`}
            title="Mobile View"
          >
            <Smartphone size={16} />
          </button>
          <button
            onClick={() => setDevice('tablet')}
            className={`p-1.5 rounded-md transition ${
              device === 'tablet'
                ? 'bg-gray-800 text-indigo-400'
                : 'text-gray-400 hover:text-white'
            }`}
            title="Tablet View"
          >
            <Tablet size={16} />
          </button>
          <button
            onClick={() => setDevice('desktop')}
            className={`p-1.5 rounded-md transition ${
              device === 'desktop'
                ? 'bg-gray-800 text-indigo-400'
                : 'text-gray-400 hover:text-white'
            }`}
            title="Desktop View"
          >
            <Laptop size={16} />
          </button>
        </div>

        {/* Right Section: Action Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCodeEditor}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-800 bg-gray-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-gray-800"
          >
            <Code2 size={14} />
            <span className="hidden md:inline">Edit code</span>
          </button>
          <button
            onClick={downloadCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-900 hover:bg-gray-800 border border-gray-800 rounded-lg text-xs font-medium text-white transition cursor-pointer"
          >
            <ArrowBigDown size={14} />
            <span className="hidden md:inline">Download</span>
          </button>

          <button
            onClick={() => void togglePublish()}
            disabled={isPublishing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50"
          >
            {isPublishing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : project.isPublished ? (
              <EyeOff size={14} />
            ) : (
              <Eye size={14} />
            )}
            <span>{project.isPublished ? 'Unpublish' : 'Publish'}</span>
          </button>
        </div>
      </div>

      {/* Main Builder Workspace Body */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* Left AI Chat & History Sidebar */}
        <Sidebar
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          project={project}
          setProject={setProject}
          isGenerating={isGenerating}
          setIsGenerating={setIsGenerating}
        />

        {/* Right Live Preview Area */}
        <div className="flex-1 overflow-hidden bg-gray-950">
          <ProjectPreview
            project={shownProject}
            isGenerating={isGenerating}
            device={device}
          />
        </div>

        {/* Version History Panel */}
        <VersionHistory
          project={project}
          previewId={previewId}
          onPreview={setPreviewId}
          onRestore={(v) => void restoreVersion(v)}
        />
      </div>

      {isCodeEditorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSavingCode) {
              setIsCodeEditorOpen(false);
            }
          }}
        >
          <form
            onSubmit={(event) => void saveCode(event)}
            className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#101722] shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="code-editor-title"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h2 id="code-editor-title" className="font-semibold">Edit website HTML</h2>
                <p className="mt-1 text-xs text-gray-400">Saving creates a new version snapshot.</p>
              </div>
              <button
                type="button"
                disabled={isSavingCode}
                onClick={() => setIsCodeEditorOpen(false)}
                aria-label="Close code editor"
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <textarea
              autoFocus
              spellCheck={false}
              aria-label="Website HTML source"
              value={draftCode}
              onChange={(event) => setDraftCode(event.target.value)}
              className="min-h-[50vh] flex-1 resize-y bg-[#080b12] p-5 font-mono text-xs leading-6 text-gray-200 outline-none focus:ring-1 focus:ring-inset focus:ring-blue-500/40"
            />
            <div className="flex justify-end gap-3 border-t border-white/10 px-5 py-4">
              <button
                type="button"
                disabled={isSavingCode}
                onClick={() => setIsCodeEditorOpen(false)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingCode}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-400 disabled:opacity-60"
              >
                {isSavingCode ? <Loader2 className="size-4 animate-spin" /> : <Save size={15} />}
                Save version
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Projects;
