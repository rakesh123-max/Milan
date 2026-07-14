import { useState, useEffect } from 'react';
import { supabase } from '../../../supabase';
import { ArrowLeft, Send, Save, Eye, TestTube } from 'lucide-react';
import { motion } from 'motion/react';

export default function CampaignEditor({ campaign, onBack }: { campaign?: any, onBack: () => void }) {
  const [formData, setFormData] = useState({
    name: campaign?.name || '',
    subject: campaign?.subject || '',
    sender_name: campaign?.sender_name || 'Milan Team',
    sender_email: campaign?.sender_email || 'support@milanapp.com', // Replace with user's verified sender
    template_id: campaign?.template_id || '',
    audience_filter: campaign?.audience_filter ? JSON.stringify(campaign.audience_filter) : '{"type": "all"}',
  });
  
  const [templates, setTemplates] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    supabase.from('comm_templates').select('id, name').then(({ data }) => {
      if (data) setTemplates(data);
    });
  }, []);

  async function handleSave(status: 'draft' | 'sending' | 'scheduled' = 'draft') {
    if (!formData.name) return alert('Campaign name is required.');
    
    setSaving(true);
    let html_content = '';
    
    // Fetch template content if template is selected
    if (formData.template_id) {
      const { data } = await supabase.from('comm_templates').select('html_content').eq('id', formData.template_id).single();
      if (data) html_content = data.html_content;
    }

    const payload = {
      name: formData.name,
      subject: formData.subject,
      sender_name: formData.sender_name,
      sender_email: formData.sender_email,
      template_id: formData.template_id || null,
      audience_filter: JSON.parse(formData.audience_filter),
      status,
      html_content
    };

    let resultId = campaign?.id;

    if (campaign?.id) {
      await supabase.from('comm_campaigns').update(payload).eq('id', campaign.id);
    } else {
      const { data } = await supabase.from('comm_campaigns').insert([payload]).select().single();
      if (data) resultId = data.id;
    }
    
    if (status === 'sending' && resultId) {
       // Logic to push audience to queue
       // In a real scenario, this would be an Edge Function call to avoid loading 10k users in the browser
       alert('Campaign is queued for sending. Ensure the Edge Function is running to process it.');
    }

    setSaving(false);
    onBack();
  }

  async function handleTestEmail() {
    if (!testEmail || !formData.subject || !formData.template_id) {
      return alert('Please enter test email, subject, and select a template.');
    }
    
    setSendingTest(true);
    const { data: tpl } = await supabase.from('comm_templates').select('html_content').eq('id', formData.template_id).single();
    
    if (tpl) {
       const { data, error } = await supabase.functions.invoke('comm-send-test', {
         body: {
           to: testEmail,
           subject: "[TEST] " + formData.subject,
           html: tpl.html_content,
           sender_name: formData.sender_name,
           sender_email: formData.sender_email,
           variables: { first_name: "Test User" }
         }
       });
       
       if (error) alert('Error sending test: ' + error.message);
       else alert('Test email sent successfully!');
    }
    setSendingTest(false);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center gap-4 border-b border-white/5 pb-6">
        <button onClick={onBack} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 className="text-xl font-bold text-white">{campaign ? 'Edit Campaign' : 'New Campaign'}</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Settings */}
        <div className="space-y-6">
          <div className="bg-surface p-6 rounded-2xl border border-white/5 space-y-4">
             <h3 className="text-lg font-bold text-white mb-2">Campaign Details</h3>
             
             <div>
               <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Internal Name</label>
               <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors" placeholder="e.g. Summer Launch 2026" />
             </div>
             
             <div>
               <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Subject Line</label>
               <input type="text" value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors" placeholder="Check out our latest update!" />
             </div>
             
             <div className="grid grid-cols-2 gap-4">
               <div>
                 <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Sender Name</label>
                 <input type="text" value={formData.sender_name} onChange={e => setFormData({...formData, sender_name: e.target.value})} className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors" />
               </div>
               <div>
                 <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Sender Email</label>
                 <input type="email" value={formData.sender_email} onChange={e => setFormData({...formData, sender_email: e.target.value})} className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors" />
               </div>
             </div>
          </div>
          
          <div className="bg-surface p-6 rounded-2xl border border-white/5 space-y-4">
             <h3 className="text-lg font-bold text-white mb-2">Content & Audience</h3>
             
             <div>
               <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Select Template</label>
               <select value={formData.template_id} onChange={e => setFormData({...formData, template_id: e.target.value})} className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors appearance-none">
                 <option value="">Select a template...</option>
                 {templates.map(t => (
                   <option key={t.id} value={t.id}>{t.name}</option>
                 ))}
               </select>
             </div>
             
             <div>
               <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Audience Filter JSON</label>
               <textarea value={formData.audience_filter} onChange={e => setFormData({...formData, audience_filter: e.target.value})} className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors font-mono text-xs" rows={3}></textarea>
             </div>
          </div>
        </div>
        
        {/* Testing & Actions */}
        <div className="space-y-6">
           <div className="bg-primary/5 border border-primary/20 p-6 rounded-2xl space-y-4">
             <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2"><TestTube size={20} className="text-primary" /> Test Email</h3>
             <p className="text-sm text-gray-400">Send a test version of this campaign to your inbox.</p>
             
             <div className="flex gap-2">
               <input type="email" value={testEmail} onChange={e => setTestEmail(e.target.value)} placeholder="your@email.com" className="flex-1 bg-black/20 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary/50 transition-colors text-sm" />
               <button onClick={handleTestEmail} disabled={sendingTest} className="px-4 py-2.5 bg-primary/20 text-primary font-bold rounded-xl hover:bg-primary/30 transition-colors disabled:opacity-50 text-sm">
                 {sendingTest ? 'Sending...' : 'Send Test'}
               </button>
             </div>
           </div>
           
           <div className="bg-surface p-6 rounded-2xl border border-white/5 space-y-4">
             <h3 className="text-lg font-bold text-white mb-4">Actions</h3>
             
             <button onClick={() => handleSave('draft')} disabled={saving} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/5 text-white font-bold hover:bg-white/10 transition-colors border border-white/10 disabled:opacity-50">
               <Save size={18} /> Save as Draft
             </button>
             
             <button onClick={() => handleSave('sending')} disabled={saving || !formData.template_id} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20 disabled:opacity-50 disabled:bg-primary/50">
               <Send size={18} /> Send Now
             </button>
           </div>
        </div>
      </div>
    </div>
  );
}
