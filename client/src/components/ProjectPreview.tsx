import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import EditorPanel from './EditorPanel';
import LoaderSteps from './LoaderSteps';
import { iframeScript } from '../assets/types.ts';
import {type Project } from '../types';

export interface ProjectPreviewRef {
  getCode: () => string | undefined;
}

interface ProjectPreviewProps {
  project: Project | null;
  isGenerating: boolean;
  device?: 'phone' | 'tablet' | 'desktop';
  showEditorPanel?: boolean;
}

const ProjectPreview = forwardRef<ProjectPreviewRef, ProjectPreviewProps>(
  ({ project, isGenerating, device = 'desktop', showEditorPanel = true }, ref) => {
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const [selectedElement, setSelectedElement] = useState<any>(null);

    const resolutions = {
      phone: 'max-w-[412px]',
      tablet: 'max-w-[768px]',
      desktop: 'w-full',
    };

    // Inject editor helper script into the project preview code
    const injectPreview = (html: string | undefined) => {
      if (!html) return '';
      if (!showEditorPanel) return html;

      if (html.includes('</body>')) {
        return html.replace('</body>', `${iframeScript}</body>`);
      }
      return html + iframeScript;
    };

    // Expose getCode method via imperative handle for downloading clean HTML
    useImperativeHandle(ref, () => ({
      getCode: () => {
        const doc = iframeRef.current?.contentDocument;
        if (!doc) return undefined;

        // 1. Remove element selection outlines and data attributes
        const selectedElements = doc.querySelectorAll(
          '.ai-selected-element, [data-ai-selected]'
        );
        selectedElements.forEach((el) => {
          el.classList.remove('ai-selected-element');
          el.removeAttribute('data-ai-selected');
          (el as HTMLElement).style.outline = '';
        });

        // 2. Remove injected style and editor scripts
        const previewStyle = doc.getElementById('ai-preview-style');
        if (previewStyle) previewStyle.remove();

        const previewScript = doc.getElementById('ai-preview-script');
        if (previewScript) previewScript.remove();

        // 3. Serialize and return clean HTML document string
        return doc.documentElement.outerHTML;
      },
    }));

    // Listen for iframe element clicks & postMessage events
    useEffect(() => {
      const handleMessage = (event: MessageEvent) => {
        if (event.data?.type === 'elementSelected') {
          setSelectedElement(event.data.payload);
        } else if (event.data?.type === 'clearSelection') {
          setSelectedElement(null);
        }
      };

      window.addEventListener('message', handleMessage);
      return () => window.removeEventListener('message', handleMessage);
    }, []);

    // Send update payload to iframe window
    const handleUpdate = (updates: any) => {
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          { type: 'updateElement', payload: updates },
          '*'
        );
      }
    };

    // Send clear selection event to iframe
    const handleCloseEditor = () => {
      setSelectedElement(null);
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          { type: 'clearSelectionRequest' },
          '*'
        );
      }
    };

    return (
      <div className="relative flex-1 h-full w-full flex items-center justify-center overflow-hidden bg-gray-950">
        {project?.current_code ? (
          <div className="relative w-full h-full flex items-center justify-center">
            <iframe
              ref={iframeRef}
              title="Project Live Preview"
              srcDoc={injectPreview(project.current_code)}
              className={`h-full border-none shadow-2xl transition-all duration-300 mx-auto bg-white ${resolutions[device]}`}
              sandbox="allow-scripts allow-same-origin"
            />

            {/* Visual Element Style Editor Overlay Panel */}
            {showEditorPanel && selectedElement && (
              <EditorPanel
                selectedElement={selectedElement}
                onUpdate={handleUpdate}
                onClose={handleCloseEditor}
              />
            )}
          </div>
        ) : isGenerating ? (
          <LoaderSteps />
        ) : (
          <div className="text-gray-500 text-sm">No code generated yet</div>
        )}
      </div>
    );
  }
);

ProjectPreview.displayName = 'ProjectPreview';
export default ProjectPreview;
