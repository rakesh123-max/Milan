import { useState, useEffect } from 'react';
import { supabase } from '../../../supabase';
import { Plus, Mail, Calendar, Play, Trash2, StopCircle } from 'lucide-react';
import { motion } from 'motion/react';
import CampaignEditor from './CampaignEditor';

export default function CampaignList() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<any>(null);

  useEffect(() => {
    loadCampaigns();
  }, []);

  async function loadCampaigns() {
    setLoading(true);
    const { data, error } = await supabase
      .from('comm_campaigns')
      .select('*, comm_templates(name)')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setCampaigns(data);
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (confirm('Are you sure you want to delete this campaign?')) {
      await supabase.from('comm_campaigns').delete().eq('id', id);
      loadCampaigns();
    }
  }

  if (isEditing) {
    return (
      <CampaignEditor
        campaign={editingCampaign}
        onBack={() => {
          setIsEditing(false);
          loadCampaigns();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-white">Campaigns</h2>
          <p className="text-sm text-gray-400 mt-1">Create and manage your email sends.</p>
        </div>
        <button
          onClick={() => {
            setEditingCampaign(null);
            setIsEditing(true);
          }}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
        >
          <Plus size={18} /> New Campaign
        </button>
      </div>

      {loading ? (
        <div className="text-gray-400 py-10 text-center">Loading campaigns...</div>
      ) : campaigns.length === 0 ? (
        <div className="bg-surface border border-white/5 rounded-2xl p-12 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
            <Mail className="w-8 h-8 text-gray-500" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">No campaigns yet</h3>
          <p className="text-gray-400 max-w-sm mb-6">Start communicating with your users by creating a campaign.</p>
          <button
            onClick={() => {
              setEditingCampaign(null);
              setIsEditing(true);
            }}
            className="flex items-center gap-2 bg-white/10 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-white/20 transition-colors"
          >
            <Plus size={18} /> Create Campaign
          </button>
        </div>
      ) : (
        <div className="bg-surface border border-white/5 rounded-2xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-black/20">
                <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Name</th>
                <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Subject</th>
                <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((camp) => (
                <tr key={camp.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                  <td className="p-4">
                    <div className="font-semibold text-white">{camp.name}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{new Date(camp.created_at).toLocaleDateString()}</div>
                  </td>
                  <td className="p-4">
                    <div className="text-gray-300 text-sm truncate max-w-[300px]">{camp.subject || 'No subject'}</div>
                  </td>
                  <td className="p-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-bold ${
                      camp.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' :
                      camp.status === 'sending' ? 'bg-blue-500/10 text-blue-400' :
                      camp.status === 'scheduled' ? 'bg-purple-500/10 text-purple-400' :
                      'bg-gray-500/10 text-gray-400'
                    }`}>
                      {camp.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {camp.status === 'draft' && (
                        <button onClick={() => { setEditingCampaign(camp); setIsEditing(true); }} className="p-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-colors">
                          <Play size={16} />
                        </button>
                      )}
                      <button onClick={() => handleDelete(camp.id)} className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
