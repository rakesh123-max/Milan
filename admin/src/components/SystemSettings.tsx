import { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { Save, AlertTriangle, Smartphone, Percent } from 'lucide-react';
import { motion } from 'motion/react';

export default function SystemSettings() {
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Config States
  const [systemAlert, setSystemAlert] = useState({ show: false, type: 'warning', message: '' });
  const [forceUpdate, setForceUpdate] = useState({ required_version: '1.2.0', message: 'Please update to the latest version to continue.' });
  const [dynamicDiscounts, setDynamicDiscounts] = useState({ women_discount_percent: 30 });

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('app_config').select('*').in('config_key', ['system_alert', 'force_update', 'dynamic_discounts']);
      if (error) throw error;
      
      data?.forEach(row => {
        if (row.config_key === 'system_alert') setSystemAlert(row.config_value);
        if (row.config_key === 'force_update') setForceUpdate(row.config_value);
        if (row.config_key === 'dynamic_discounts') setDynamicDiscounts(row.config_value);
      });
    } catch (err: any) {
      setError(err.message || 'Failed to load configs');
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async (key: string, value: any) => {
    setSaving(true);
    try {
      const { error } = await supabase.from('app_config').upsert({ config_key: key, config_value: value });
      if (error) throw error;
      setToast(`Saved ${key.replace('_', ' ')} successfully!`);
      setTimeout(() => setToast(''), 3000);
    } catch (err: any) {
      setError(err.message || `Failed to save ${key}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-8 max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">System Settings</h1>
          <p className="text-gray-400">Manage OTA updates, live banners, and dynamic pricing rules.</p>
        </div>
      </div>

      {loading && (
        <div className="mb-6 bg-blue-500/10 border border-blue-500/20 text-blue-400 px-4 py-3 rounded-xl font-medium text-sm text-center">
          Loading configuration...
        </div>
      )}

      {error && (
        <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl font-medium text-sm text-center">
          {error}
        </div>
      )}

      {toast && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-xl font-medium text-sm text-center">
          {toast}
        </motion.div>
      )}

      <div className="grid gap-6">
        
        {/* Live Banner Settings */}
        <div className="bg-surface border border-white/5 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-yellow-500/10 rounded-lg"><AlertTriangle className="text-yellow-400 w-5 h-5" /></div>
            <h2 className="text-xl font-bold text-white">Live System Banner</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
              <div>
                <p className="text-white font-medium">Show Banner</p>
                <p className="text-sm text-gray-400">Display an alert banner to all active users</p>
              </div>
              <button onClick={() => setSystemAlert({ ...systemAlert, show: !systemAlert.show })} className={`w-12 h-6 rounded-full transition-colors relative ${systemAlert.show ? 'bg-primary' : 'bg-gray-600'}`}>
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${systemAlert.show ? 'left-7' : 'left-1'}`} />
              </button>
            </div>
            {systemAlert.show && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-4">
                <div>
                  <label className="text-sm font-semibold text-gray-400 mb-2 block">Alert Type</label>
                  <select value={systemAlert.type} onChange={(e) => setSystemAlert({ ...systemAlert, type: e.target.value })} className="w-full bg-background border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary">
                    <option value="info">Info (Blue)</option>
                    <option value="warning">Warning (Yellow)</option>
                    <option value="error">Error (Red)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-400 mb-2 block">Message</label>
                  <input type="text" value={systemAlert.message} onChange={(e) => setSystemAlert({ ...systemAlert, message: e.target.value })} placeholder="e.g. We are facing technical issues, try again later." className="w-full bg-background border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary" />
                </div>
              </motion.div>
            )}
            <button onClick={() => saveConfig('system_alert', systemAlert)} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-white font-medium transition-colors border border-white/5 text-sm ml-auto mt-4">
              <Save size={16} /> Save Banner Config
            </button>
          </div>
        </div>

        {/* OTA Update Settings */}
        <div className="bg-surface border border-white/5 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-500/10 rounded-lg"><Smartphone className="text-blue-400 w-5 h-5" /></div>
            <h2 className="text-xl font-bold text-white">OTA Force Update</h2>
          </div>
          <div className="space-y-4">
            <p className="text-sm text-gray-400 mb-4">Users with app versions lower than the required version will be blocked until they update.</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-400 mb-2 block">Required Version</label>
                <input type="text" value={forceUpdate.required_version} onChange={(e) => setForceUpdate({ ...forceUpdate, required_version: e.target.value })} placeholder="e.g. 1.2.0" className="w-full bg-background border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary" />
              </div>
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-400 mb-2 block">Update Message</label>
              <textarea value={forceUpdate.message} onChange={(e) => setForceUpdate({ ...forceUpdate, message: e.target.value })} placeholder="Please update to the latest version..." rows={3} className="w-full bg-background border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary resize-none" />
            </div>
            <button onClick={() => saveConfig('force_update', forceUpdate)} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-white font-medium transition-colors border border-white/5 text-sm ml-auto mt-4">
              <Save size={16} /> Save OTA Rules
            </button>
          </div>
        </div>

        {/* Dynamic Pricing */}
        <div className="bg-surface border border-white/5 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-pink-500/10 rounded-lg"><Percent className="text-pink-400 w-5 h-5" /></div>
            <h2 className="text-xl font-bold text-white">Dynamic Discounts</h2>
          </div>
          <div className="space-y-4">
            <p className="text-sm text-gray-400 mb-4">Automatically apply discounts for specific user groups during checkout.</p>
            <div>
              <label className="text-sm font-semibold text-gray-400 mb-2 block">Women's Discount Percentage (%)</label>
              <div className="flex items-center gap-4">
                <input type="number" min="0" max="100" value={dynamicDiscounts.women_discount_percent} onChange={(e) => setDynamicDiscounts({ ...dynamicDiscounts, women_discount_percent: parseInt(e.target.value) || 0 })} className="w-32 bg-background border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary" />
                <span className="text-gray-400 text-sm">Off all premium plans and star packages</span>
              </div>
            </div>
            <button onClick={() => saveConfig('dynamic_discounts', dynamicDiscounts)} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-white font-medium transition-colors border border-white/5 text-sm ml-auto mt-4">
              <Save size={16} /> Save Discount Config
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
