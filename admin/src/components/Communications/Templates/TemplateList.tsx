import { useState, useEffect } from 'react';
import { supabase } from '../../../supabase';
import { Plus, LayoutTemplate, Edit2, Copy, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import TemplateEditor from './TemplateEditor';

export default function TemplateList() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);

  useEffect(() => {
    loadTemplates();
  }, []);

  async function loadTemplates() {
    setLoading(true);
    const { data, error } = await supabase
      .from('comm_templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTemplates(data);
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (confirm('Are you sure you want to delete this template?')) {
      await supabase.from('comm_templates').delete().eq('id', id);
      loadTemplates();
    }
  }

  if (isEditing) {
    return (
      <TemplateEditor
        template={editingTemplate}
        onBack={() => {
          setIsEditing(false);
          loadTemplates();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-white">Email Templates</h2>
          <p className="text-sm text-gray-400 mt-1">Manage reusable email designs.</p>
        </div>
        <button
          onClick={() => {
            setEditingTemplate(null);
            setIsEditing(true);
          }}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
        >
          <Plus size={18} /> New Template
        </button>
      </div>

      {loading ? (
        <div className="text-gray-400 py-10 text-center">Loading templates...</div>
      ) : templates.length === 0 ? (
        <div className="bg-surface border border-white/5 rounded-2xl p-12 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
            <LayoutTemplate className="w-8 h-8 text-gray-500" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">No templates yet</h3>
          <p className="text-gray-400 max-w-sm mb-6">Create your first email template to use in your campaigns.</p>
          <button
            onClick={() => {
              setEditingTemplate(null);
              setIsEditing(true);
            }}
            className="flex items-center gap-2 bg-white/10 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-white/20 transition-colors"
          >
            <Plus size={18} /> Create Template
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((tpl) => (
            <motion.div
              key={tpl.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-surface border border-white/5 rounded-2xl overflow-hidden group hover:border-primary/50 transition-colors"
            >
              <div className="aspect-[4/3] bg-black/50 p-4 border-b border-white/5 relative flex flex-col items-center justify-center overflow-hidden">
                 {/* Fake Preview */}
                 <div className="w-full max-w-[200px] h-full bg-white rounded shadow-sm opacity-50 p-2 text-[8px] text-black/50 pointer-events-none" dangerouslySetInnerHTML={{ __html: tpl.html_content || '' }} />
                 <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-sm">
                   <button onClick={() => { setEditingTemplate(tpl); setIsEditing(true); }} className="p-2 bg-primary text-white rounded-full hover:scale-110 transition-transform">
                     <Edit2 size={16} />
                   </button>
                   <button onClick={() => handleDelete(tpl.id)} className="p-2 bg-red-500 text-white rounded-full hover:scale-110 transition-transform">
                     <Trash2 size={16} />
                   </button>
                 </div>
              </div>
              <div className="p-4">
                <h3 className="text-white font-bold text-sm truncate">{tpl.name}</h3>
                <p className="text-xs text-gray-500 mt-1 capitalize">{tpl.type} Template</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
