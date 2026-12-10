import React from 'react';
import LoaderSteps from './LoaderSteps';
import { type Project } from '../types';

interface ProjectPreviewProps {
  project: Project | null;
  isGenerating: boolean;
  device?: 'phone' | 'tablet' | 'desktop';
}

const widths = {
  phone: 'max-w-[412px]',
  tablet: 'max-w-[768px]',
  desktop: 'w-full',
};

const ProjectPreview: React.FC<ProjectPreviewProps> = ({ project, isGenerating, device = 'desktop' }) => {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gray-950">
      {project?.current_code ? (
        <iframe
          title="Project Live Preview"
          srcDoc={project.current_code}
          className={`mx-auto h-full border-none bg-white shadow-2xl transition-all duration-300 ${widths[device]}`}
          sandbox="allow-scripts allow-same-origin"
        />
      ) : isGenerating ? (
        <LoaderSteps />
      ) : (
        <div className="text-sm text-gray-500">No code generated yet</div>
      )}
      {/* Overlay while the AI is working on a revision */}
      {isGenerating && project?.current_code && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <LoaderSteps />
        </div>
      )}
    </div>
  );
};

export default ProjectPreview;
