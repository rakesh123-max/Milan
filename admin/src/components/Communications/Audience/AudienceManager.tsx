import { Users } from 'lucide-react';

export default function AudienceManager() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Audience Management</h2>
        <p className="text-sm text-gray-400 mt-1">Define segments and filters for your campaigns.</p>
      </div>

      <div className="bg-surface border border-white/5 rounded-2xl p-12 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
          <Users className="w-8 h-8 text-gray-500" />
        </div>
        <h3 className="text-lg font-bold text-white mb-2">Audience Segments (Coming Soon)</h3>
        <p className="text-gray-400 max-w-sm mb-6">Create saved filters based on user properties, subscription status, and activity to target your campaigns.</p>
      </div>
    </div>
  );
}
