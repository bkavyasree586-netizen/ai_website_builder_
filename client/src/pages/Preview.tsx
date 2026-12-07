import { useParams } from 'react-router-dom';
import ProjectPreview from '../components/ProjectPreview';
import { dummyProjects } from '../assets/types';
import type { Project } from '../types';

export default function Preview() {
  const { projectId, versionId } = useParams<{ projectId: string; versionId?: string }>();
  const project = dummyProjects.find((p) => p.id === projectId) as Project | undefined;
  const code = project?.versions.find((v) => v.id === versionId)?.code ?? project?.current_code;

  return (
    <div className="h-screen w-full bg-black overflow-hidden">
      {code ? (
        <ProjectPreview
          project={{ current_code: code } as Project}
          isGenerating={false}
          showEditorPanel={false}
        />
      ) : (
        <div className="flex h-full items-center justify-center text-gray-400">
          No preview code available
        </div>
      )}
    </div>
  );
}
