
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface EditorPanelProps {
  selectedElement: {
    tagName: string;
    className: string;
    text: string;
    style: {
      padding: string;
      margin: string;
      fontSize: string;
      backgroundColor: string;
      color: string;
    };
  } | null;
  onUpdate: (updates: any) => void;
  onClose: () => void;
}

const EditorPanel: React.FC<EditorPanelProps> = ({
  selectedElement,
  onUpdate,
  onClose,
}) => {
  const [values, setValues] = useState<any>(selectedElement);

  useEffect(() => {
    setValues(selectedElement);
  }, [selectedElement]);

  if (!selectedElement || !values) return null;

  const handleChange = (field: string, value: string) => {
    const updated = { ...values, [field]: value };
    setValues(updated);
    onUpdate({ [field]: value });
  };

  const handleStyleChange = (styleName: string, value: string) => {
    const updatedStyles = { ...values.style, [styleName]: value };
    const updated = { ...values, style: updatedStyles };
    setValues(updated);
    onUpdate({ style: updatedStyles });
  };

  return (
    <div className="absolute right-4 top-4 z-50 w-80 bg-gray-900/95 backdrop-blur-md border border-gray-800 rounded-xl p-4 shadow-2xl space-y-4 animate-in fade-in duration-200 text-xs text-white">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-800 pb-2">
        <h3 className="font-semibold text-sm text-gray-200">Edit Element</h3>
        <button
          onClick={onClose}
          className="p-1 text-gray-400 hover:text-white rounded-lg transition"
        >
          <X size={16} />
        </button>
      </div>

      {/* Inputs Form */}
      <div className="space-y-3">
        {/* Text Content Input */}
        <div className="space-y-1">
          <label className="text-gray-400 font-medium">Text Content</label>
          <textarea
            rows={2}
            value={values.text || ''}
            onChange={(e) => handleChange('text', e.target.value)}
            className="w-full p-2 bg-gray-950 border border-gray-800 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
          />
        </div>

        {/* Classes Input */}
        <div className="space-y-1">
          <label className="text-gray-400 font-medium">Tailwind Classes</label>
          <input
            type="text"
            value={values.className || ''}
            onChange={(e) => handleChange('className', e.target.value)}
            className="w-full p-2 bg-gray-950 border border-gray-800 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Style Controls Grid */}
        <div className="grid grid-cols-2 gap-2">
          {/* Padding */}
          <div className="space-y-1">
            <label className="text-gray-400">Padding</label>
            <input
              type="text"
              value={values.style?.padding || ''}
              onChange={(e) => handleStyleChange('padding', e.target.value)}
              className="w-full p-2 bg-gray-950 border border-gray-800 rounded-lg text-white"
            />
          </div>

          {/* Margin */}
          <div className="space-y-1">
            <label className="text-gray-400">Margin</label>
            <input
              type="text"
              value={values.style?.margin || ''}
              onChange={(e) => handleStyleChange('margin', e.target.value)}
              className="w-full p-2 bg-gray-950 border border-gray-800 rounded-lg text-white"
            />
          </div>
        </div>

        {/* Font Size */}
        <div className="space-y-1">
          <label className="text-gray-400">Font Size</label>
          <input
            type="text"
            value={values.style?.fontSize || ''}
            onChange={(e) => handleStyleChange('fontSize', e.target.value)}
            className="w-full p-2 bg-gray-950 border border-gray-800 rounded-lg text-white"
          />
        </div>

        {/* Colors Pickers */}
        <div className="grid grid-cols-2 gap-2 pt-2">
          {/* Background Color */}
          <div className="space-y-1">
            <label className="text-gray-400 block">Background</label>
            <input
              type="color"
              value={values.style?.backgroundColor || '#000000'}
              onChange={(e) => handleStyleChange('backgroundColor', e.target.value)}
              className="w-full h-8 bg-gray-950 border border-gray-800 rounded-lg cursor-pointer"
            />
          </div>

          {/* Text Color */}
          <div className="space-y-1">
            <label className="text-gray-400 block">Text Color</label>
            <input
              type="color"
              value={values.style?.color || '#ffffff'}
              onChange={(e) => handleStyleChange('color', e.target.value)}
              className="w-full h-8 bg-gray-950 border border-gray-800 rounded-lg cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditorPanel;
