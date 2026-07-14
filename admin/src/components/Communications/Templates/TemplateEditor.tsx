import { useState } from 'react';
import { supabase } from '../../../supabase';
import { ArrowLeft, Save, Code } from 'lucide-react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';

export default function TemplateEditor({ template, onBack }: { template?: any, onBack: () => void }) {
  const [name, setName] = useState(template?.name || '');
  const [htmlMode, setHtmlMode] = useState(false);
  const [rawHtml, setRawHtml] = useState(template?.html_content || '');
  const [saving, setSaving] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
    ],
    content: template?.html_content || '<p>Start designing your email...</p>',
    onUpdate: ({ editor }) => {
      setRawHtml(editor.getHTML());
    }
  });

  async function handleSave() {
    if (!name.trim()) return alert('Please enter a template name.');
    
    setSaving(true);
    const payload = {
      name,
      html_content: rawHtml,
      type: 'email'
    };

    if (template?.id) {
      await supabase.from('comm_templates').update(payload).eq('id', template.id);
    } else {
      await supabase.from('comm_templates').insert([payload]);
    }
    
    setSaving(false);
    onBack();
  }

  return (
    <div className="h-full flex flex-col -mx-8 -my-8 bg-background">
      {/* Editor Header */}
      <div className="h-16 shrink-0 border-b border-white/5 bg-surface/50 px-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
            <ArrowLeft size={18} />
          </button>
          <input
            type="text"
            placeholder="Template Name (e.g. Beta Invite)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-transparent border-none text-lg font-bold text-white placeholder-gray-500 focus:outline-none focus:ring-0 w-[300px]"
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (htmlMode && editor) {
                editor.commands.setContent(rawHtml);
              }
              setHtmlMode(!htmlMode);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 text-gray-300 text-sm font-semibold hover:bg-white/10 transition-colors"
          >
            <Code size={16} />
            {htmlMode ? 'Visual Editor' : 'HTML Code'}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 bg-primary text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20 disabled:opacity-50"
          >
            <Save size={16} />
            {saving ? 'Saving...' : 'Save Template'}
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Editor */}
        <div className="flex-1 overflow-y-auto p-8">
          {htmlMode ? (
            <textarea
              value={rawHtml}
              onChange={(e) => setRawHtml(e.target.value)}
              className="w-full h-full bg-[#1e1e1e] text-[#d4d4d4] font-mono p-6 rounded-xl border border-white/10 focus:outline-none focus:border-primary/50 resize-none"
              placeholder="<html><body>...</body></html>"
            />
          ) : (
            <div className="max-w-[600px] mx-auto bg-white min-h-[500px] rounded border border-gray-200 text-black p-8 shadow-xl">
              <EditorContent editor={editor} className="prose max-w-none focus:outline-none" />
            </div>
          )}
        </div>

        {/* Sidebar / Variables */}
        <div className="w-[300px] bg-surface border-l border-white/5 shrink-0 p-6 overflow-y-auto">
          <h3 className="text-white font-bold mb-4">Variables</h3>
          <p className="text-xs text-gray-400 mb-6">Click to copy variables to use in your template.</p>
          
          <div className="space-y-2">
            {['{{first_name}}', '{{last_name}}', '{{email}}', '{{unsubscribe_link}}'].map((v) => (
              <button
                key={v}
                onClick={() => {
                  navigator.clipboard.writeText(v);
                  alert(`Copied ${v}`);
                }}
                className="w-full text-left px-3 py-2 rounded-lg bg-black/20 hover:bg-black/40 border border-white/5 text-primary text-sm font-mono transition-colors"
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
