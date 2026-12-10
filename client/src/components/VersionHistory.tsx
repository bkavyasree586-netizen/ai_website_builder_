import type { Project, Version } from '../types';

interface Props {
  project: Project;
  previewId: string | null;
  onPreview: (id: string | null) => void;
  onRestore: (v: Version) => void;
}

export default function VersionHistory({ project, previewId, onPreview, onRestore }: Props) {
  return (
    <div className="w-64 shrink-0 border-l border-gray-800 bg-gray-900 overflow-y-auto p-3 space-y-2 hidden lg:block">
      <h3 className="text-sm font-semibold">Versions ({project.versions.length})</h3>
      {[...project.versions].reverse().map((v) => (
        <div key={v.id} className={`rounded-lg border p-2 text-xs ${v.id === project.current_version_index ? 'border-indigo-500' : 'border-gray-800'}`}>
          <p className="text-gray-200">{v.description ?? 'Version'}</p>
          <p className="text-gray-500">{new Date(v.timestamp).toLocaleString()}</p>
          <div className="mt-2 flex gap-2">
            <button onClick={() => onPreview(v.id === previewId ? null : v.id)} className="px-2 py-1 bg-gray-800 rounded">
              {v.id === previewId ? 'Exit' : 'Preview'}
            </button>
            {v.id !== project.current_version_index && (
              <button onClick={() => onRestore(v)} className="px-2 py-1 bg-indigo-600 rounded">Restore</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}