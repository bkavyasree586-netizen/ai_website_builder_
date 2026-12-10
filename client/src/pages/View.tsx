import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import ProjectPreview from '../components/ProjectPreview';
import type { Project } from '../types';
import { getPublishedProjectCode } from '../lib/api';
import { getApiErrorMessage, isNotFoundError } from '../lib/axios';

export default function View() {
  const { projectId } = useParams<{ projectId: string }>();
  const [code, setCode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPublished = useCallback(async () => {
    if (!projectId) {
      setError('Public project not found');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const html = await getPublishedProjectCode(projectId);
      setCode(html);
    } catch (err) {
      const msg = isNotFoundError(err)
        ? 'Public project not found'
        : getApiErrorMessage(err, 'Failed to load public project');
      setError(msg);
      if (!isNotFoundError(err)) {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void fetchPublished();
  }, [fetchPublished]);

  if (loading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-black text-white">
        <Loader2 className="size-8 animate-spin text-blue-400" />
        <p className="text-sm text-gray-400">Loading published website...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#080b12] px-4 text-white">
        <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
          <AlertCircle className="size-8 text-gray-400" />
          <p className="text-sm text-gray-300">{error}</p>
          <button
            onClick={() => void fetchPublished()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-500 px-4 py-2 text-xs font-medium text-white transition hover:bg-blue-400 cursor-pointer"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-black overflow-hidden">
      {code ? (
        <ProjectPreview
          project={{ current_code: code } as Project}
          isGenerating={false}
        />
      ) : (
        <div className="flex h-full items-center justify-center text-gray-400">
          Public project not found
        </div>
      )}
    </div>
  );
}
