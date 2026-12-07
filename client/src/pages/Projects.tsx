import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { dummyProjects } from '../assets/types';
import {
  Loader2,
  Save,
  ArrowBigDown,
  Eye,
  EyeOff,
  Smartphone,
  Tablet,
  Laptop,
  MessageSquare,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import Sidebar from '../components/Sidebar';
import ProjectPreview, { type ProjectPreviewRef } from '../components/ProjectPreview';
import VersionHistory from '../components/VersionHistory';
import { type Project, type Version } from '../types';

// Dummy initial HTML code to test the live iframe preview
const dummyHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://cdn.tailwindcss.com"></script>
  <title>AI Generated Website</title>
</head>
<body class="bg-slate-900 text-white min-h-screen flex flex-col items-center justify-center p-6">
  <div class="max-w-2xl text-center space-y-4">
    <span class="px-3 py-1 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-full text-xs font-semibold">Frontend Preview Mode</span>
    <h1 class="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
      Welcome to Your AI Website
    </h1>
    <p class="text-slate-400 text-sm">
      This is a sample live preview generated completely on the frontend. Click any element to edit its content or styles using the Editor Panel!
    </p>
    <div class="flex justify-center gap-3 pt-4">
      <button class="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-sm transition">
        Get Started
      </button>
      <button class="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium text-sm border border-slate-700 transition">
        Learn More
      </button>
    </div>
  </div>
</body>
</html>`;

// Initial Mock Project State
const mockProjectData: Project = {
  id: 'demo-123',
  name: 'Sample Agency Landing Page',
  initial_prompt: 'Create a modern digital agency landing page',
  current_code: dummyHtml,
  current_version_index: 'v1',
  isPublished: false,
  userId: 'user-1',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  conversation: [
    { id: 'c1', role: 'user', content: 'Create a modern digital agency landing page', timestamp: new Date().toISOString() },
    { id: 'c2', role: 'assistant', content: 'I have generated your landing page.', timestamp: new Date().toISOString() },
  ],
  versions: [
    { id: 'v1', code: dummyHtml, description: 'Initial AI Generation', timestamp: new Date().toISOString() },
  ],
};

const Projects: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  // Local State (Frontend Only)
  // const [project, setProject] = useState<Project | null>(mockProjectData);
  const [project, setProject] = useState<Project | null>(
  () => (dummyProjects.find(p => p.id === projectId) as Project | undefined) ?? mockProjectData
);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [device, setDevice] = useState<'phone' | 'tablet' | 'desktop'>('desktop');
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Ref to access code from ProjectPreview
  const previewRef = useRef<ProjectPreviewRef | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  // Save Function (Mock)
 const saveProject = () => {
  const code = previewRef.current?.getCode();
  if (!code) return;
  setIsSaving(true);
  setTimeout(() => {
    setProject((prev) => {
      if (!prev) return prev;
      const v: Version = { id: `v-${Date.now()}`, code, description: 'Manual save', timestamp: new Date().toISOString() };
      return { ...prev, current_code: code, current_version_index: v.id, versions: [...prev.versions, v] };
    });
    setIsSaving(false);
    toast.success('Saved as a new version');
  }, 600);
};

  // Download Clean Source Code HTML
  const downloadCode = () => {
    const code = previewRef.current?.getCode() || project?.current_code;
    if (!code) return;

    const file = new Blob([code], { type: 'text/html' });
    const element = document.createElement('a');
    element.href = URL.createObjectURL(file);
    element.download = 'index.html';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    toast.success('Downloaded index.html');
  };

  // Toggle Community Publish State
  const togglePublish = () => {
    setProject((prev) =>
      prev ? { ...prev, isPublished: !prev.isPublished } : null
    );
    toast.success(
      !project?.isPublished ? 'Project published to community' : 'Project unpublished'
    );
  };

  if (!project) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-black text-white">
        <p className="text-gray-400 text-lg">No project loaded</p>
      </div>
    );
  }

  const previewVersion = project.versions.find((v) => v.id === previewId);
  const shownProject = previewVersion ? { ...project, current_code: previewVersion.code } : project;

  const restoreVersion = (v: Version) => {
    setProject((prev) => prev && { ...prev, current_code: v.code, current_version_index: v.id });
    setPreviewId(null);
    toast.success('Version restored');
  };



  return (
    <div className="flex flex-col h-screen w-full bg-black text-white overflow-hidden">
      {/* Top Workspace Navigation Bar */}
      <div className="flex items-center justify-between border-b border-gray-800 bg-gray-950 px-4 py-2 text-sm no-scrollbar">
        {/* Left Section: Logo & Title */}
        <div className="flex items-center gap-3 min-w-[180px]">
          <img
            src="/favicon.svg"
            alt="Logo"
            onClick={() => navigate('/')}
            className="h-6 w-auto cursor-pointer"
          />
          <div className="hidden sm:block truncate">
            <p className="font-medium text-white text-xs truncate max-w-[160px]">
              {project.name}
            </p>
            <p className="text-[10px] text-gray-500">Frontend Mock Mode</p>
          </div>

          {/* Mobile Sidebar Toggle */}
          <div className="sm:hidden">
            {!isMenuOpen ? (
              <MessageSquare
                size={20}
                className="cursor-pointer text-gray-400 hover:text-white"
                onClick={() => setIsMenuOpen(true)}
              />
            ) : (
              <X
                size={20}
                className="cursor-pointer text-gray-400 hover:text-white"
                onClick={() => setIsMenuOpen(false)}
              />
            )}
          </div>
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
            onClick={saveProject}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-900 hover:bg-gray-800 border border-gray-800 rounded-lg text-xs font-medium text-white transition disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="animate-spin size-3.5 text-indigo-400" />
            ) : (
              <Save size={14} />
            )}
            <span>Save</span>
          </button>

          <button
            onClick={downloadCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-900 hover:bg-gray-800 border border-gray-800 rounded-lg text-xs font-medium text-white transition cursor-pointer"
          >
            <ArrowBigDown size={14} />
            <span className="hidden md:inline">Download</span>
          </button>

          <button
            onClick={togglePublish}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-medium transition cursor-pointer"
          >
            {project.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{project.isPublished ? 'Unpublish' : 'Publish'}</span>
          </button>
        </div>
      </div>

      {/* Main Builder Workspace Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left AI Chat & History Sidebar */}
        <Sidebar
          isMenuOpen={isMenuOpen}
          project={project}
          setProject={setProject}
          isGenerating={isGenerating}
          setIsGenerating={setIsGenerating}
        />

        {/* Right Live Preview Area */}
        <div className="flex-1 overflow-auto bg-gray-950 p-4 flex items-center justify-center">
          <ProjectPreview
            ref={previewRef}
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
          onRestore={restoreVersion}
        />
      </div>
    </div>
  );
};

export default Projects;
