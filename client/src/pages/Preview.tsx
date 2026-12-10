import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import ProjectPreview from '../components/ProjectPreview';
import type { Project } from '../types';
import { getProject } from '../lib/api';
import { getApiErrorMessage } from '../lib/axios';

export default function Preview() {
  const { projectId, versionId } = useParams<{ projectId: string; versionId?: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPreview = useCallback(async () => {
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
      const msg = getApiErrorMessage(err, 'Failed to load project preview');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void fetchPreview();
  }, [fetchPreview]);

  if (loading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-black text-white">
        <Loader2 className="size-8 animate-spin text-indigo-500" />
        <p className="text-sm text-gray-400">Loading preview...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#080b12] px-4 text-white">
        <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
          <AlertCircle className="size-8 text-red-400" />
          <h2 className="text-lg font-semibold text-white">Preview unavailable</h2>
          <p className="text-sm text-red-200">{error}</p>
          <div className="mt-2 flex items-center gap-3">
            <button
              onClick={() => void fetchPreview()}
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

  const code = project?.versions.find((v) => v.id === versionId)?.code ?? project?.current_code;

  return (
    <div className="h-screen w-full bg-black overflow-hidden">
      {code ? (
        <ProjectPreview
          project={{ current_code: code } as Project}
          isGenerating={false}
        />
      ) : (
        <div className="flex h-full items-center justify-center text-gray-400">
          No preview code available
        </div>
      )}
    </div>
  );
}
