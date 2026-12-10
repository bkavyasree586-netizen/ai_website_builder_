import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Footer from '../components/Footer';
import type { Project } from '../types/index.ts';
import { deleteProjectById, getUserProjects } from '../lib/api';
import { getApiErrorMessage } from '../lib/axios';

export default function MyProject() {
  const [loading, setLoading] = useState<boolean>(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getUserProjects();
      setProjects(data);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to fetch your projects');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects]);

  const deleteProject = async (projectId: string) => {
    const confirmDelete = window.confirm('Are you sure you want to delete this project?');
    if (!confirmDelete) return;

    setDeletingId(projectId);
    try {
      const message = await deleteProjectById(projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      toast.success(message || 'Project deleted successfully');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete project'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#080b12] text-white flex flex-col justify-between px-4 sm:px-8 py-8">
      <div className="max-w-7xl mx-auto w-full">
        {loading ? (
          <div className="flex flex-col justify-center items-center min-h-[60vh] gap-3">
            <Loader2 className="animate-spin size-8 text-indigo-500" />
            <p className="text-sm text-gray-400">Loading your projects...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
            <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-6">
              <AlertCircle className="size-8 text-red-400" />
              <h2 className="text-lg font-semibold text-white">Unable to load projects</h2>
              <p className="text-sm text-red-200">{error}</p>
              <div className="mt-2 flex items-center gap-3">
                <button
                  onClick={() => void fetchProjects()}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 cursor-pointer"
                >
                  <RefreshCw size={15} />
                  Retry
                </button>
                <button
                  onClick={() => navigate('/')}
                  className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-gray-200 transition hover:bg-white/10 cursor-pointer"
                >
                  Go Home
                </button>
              </div>
            </div>
          </div>
        ) : projects.length > 0 ? (
          <div className="space-y-8 py-6 min-h-[70vh]">
            {/* Page Header */}
            <div className="flex items-center justify-between">
              <h1 className="text-2xl sm:text-3xl font-bold">My Projects</h1>
              <button
                onClick={() => navigate('/')}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition cursor-pointer"
              >
                <Plus size={18} />
                <span>Create New</span>
              </button>
            </div>

            {/* Project Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => {
                const code = project.current_code;
                const promptText = project.initial_prompt;

                return (
                  <div
                    key={project.id}
                    onClick={() => navigate(`/projects/${project.id}`)}
                    className="group relative bg-[#101722]/80 border border-white/[0.09] rounded-2xl overflow-hidden hover:-translate-y-1 hover:border-indigo-500/50 transition-all duration-300 shadow-xl cursor-pointer"
                  >
                    {/* Delete Button */}
                    <button
                      type="button"
                      disabled={deletingId === project.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        void deleteProject(project.id);
                      }}
                      className="absolute top-3 right-3 z-10 p-2 bg-black/60 hover:bg-red-600/80 text-gray-300 hover:text-white rounded-lg backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                      title="Delete Project"
                    >
                      {deletingId === project.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>

                    {/* Live Thumbnail Preview */}
                    <div className="relative w-full h-48 bg-[#151c28] overflow-hidden border-b border-white/[0.07]">
                      {code ? (
                        <iframe
                          srcDoc={code}
                          title={`${project.name} preview`}
                          className="w-[400%] h-[400%] origin-top-left pointer-events-none border-none bg-white"
                          sandbox="allow-scripts allow-same-origin"
                          style={{ transform: 'scale(0.25)' }}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-500 text-xs gap-1">
                          <span className="text-xl">◇</span>
                          <span>No Preview Available</span>
                        </div>
                      )}

                      <span className="absolute right-3 top-3 rounded-md border border-white/10 bg-black/60 px-2.5 py-1 text-[10px] text-gray-200 backdrop-blur-md">
                        Website
                      </span>
                    </div>

                    {/* Content Details */}
                    <div className="p-5 space-y-3">
                      <h2 className="font-semibold text-white text-base truncate">
                        {project.name}
                      </h2>

                      <p className="text-gray-400 text-xs line-clamp-2 min-h-[32px]">
                        {promptText || 'AI Generated Website'}
                      </p>

                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center justify-between pt-3 border-t border-white/[0.07] text-xs text-gray-400"
                      >
                        <span>
                          {project.createdAt
                            ? new Date(project.createdAt).toLocaleDateString()
                            : new Date().toLocaleDateString()}
                        </span>

                        <div className="flex gap-2">
                          <button
                            onClick={() => navigate(`/preview/${project.id}`)}
                            className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded-md transition"
                          >
                            Preview
                          </button>
                          <button
                            onClick={() => navigate(`/projects/${project.id}`)}
                            className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition"
                          >
                            Open
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Empty State */
          <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
            <h1 className="text-2xl font-bold text-gray-300">You have no projects yet</h1>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition cursor-pointer"
            >
              Create New
            </button>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
