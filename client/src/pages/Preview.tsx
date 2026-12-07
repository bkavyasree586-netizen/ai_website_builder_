import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
// import { toast } from 'sonner';
// import API from '../config/axios';
// import { authClient } from '../lib/authclient';
import ProjectPreview from '../components/ProjectPreview';
import type { Project, Version } from '../types';

const Preview: React.FC = () => {
  const { projectId, versionId } = useParams<{ projectId: string; versionId?: string }>();
  const [code, setCode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const { data: session, isPending } = authClient.useSession();

  const fetchCode = async () => {
    try {
      setLoading(true);
      const { data } = await API.get(`/api/project/preview/${projectId}`);
      if (data?.project) {
        let targetCode = data.project.currentCode;

        // If a specific version ID is passed in the URL, load that version's code
        if (versionId && data.project.versions) {
          const matchedVersion = data.project.versions.find(
            (v: Version) => v.id === versionId
          );
          if (matchedVersion) {
            targetCode = matchedVersion.code;
          }
        }
        setCode(targetCode);
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to load preview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isPending && session?.user) {
      fetchCode();
    }
  }, [session, isPending, projectId, versionId]);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-black">
        <Loader2 className="animate-spin size-8 text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-black overflow-hidden">
      {code ? (
        <ProjectPreview
          project={{ current_code: code } as Project}
          isGenerating={false}
          showEditorPanel={false}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-gray-400">
          No preview code available
        </div>
      )}
    </div>
  );
};

export default Preview;
