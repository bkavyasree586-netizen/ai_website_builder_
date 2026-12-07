import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
// import { toast } from 'sonner';
// import API from '../config/axios';
import ProjectPreview from '../components/ProjectPreview';
import { type Project } from '../types';

const View: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [code, setCode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  const fetchCode = async () => {
    try {
      setLoading(true);
      const { data } = await API.get(`/api/project/published/${projectId}`);
      if (data?.code) {
        setCode(data.code);
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to load public website');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      fetchCode();
    }
  }, [projectId]);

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
          Public project not found
        </div>
      )}
    </div>
  );
};

export default View;
