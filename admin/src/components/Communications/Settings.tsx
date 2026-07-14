import { Settings } from 'lucide-react';

export default function CommunicationsSettings() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Settings</h2>
        <p className="text-sm text-gray-400 mt-1">Configure your email sender details and limits.</p>
      </div>

      <div className="bg-surface border border-white/5 rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">Sender Identities</h3>
        <p className="text-sm text-gray-400 mb-4">
          Make sure your sender domains and email addresses are verified in Amazon SES before sending.
        </p>
        
        <div className="p-4 bg-black/20 rounded-xl border border-white/5 flex items-center justify-between">
           <div>
             <p className="font-bold text-white">support@milanapp.com</p>
             <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1">● Verified in AWS SES</p>
           </div>
           <button className="text-xs font-bold px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors">Edit</button>
        </div>
      </div>
    </div>
  );
}
