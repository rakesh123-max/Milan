import { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { Store, Tag, Check, X, ShieldAlert } from 'lucide-react';

interface Plan {
  id: string;
  plan_key: string;
  name: string;
  price: number;
  original_price: number | null;
  billing_cycle: string;
  offer_title: string | null;
  is_active: boolean;
}

interface StarPackage {
  id: string;
  name: string;
  stars: number;
  price: number;
  original_price: number | null;
  offer_title: string | null;
  is_active: boolean;
}

export default function StoreManagement() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [stars, setStars] = useState<StarPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [editingStar, setEditingStar] = useState<StarPackage | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: plansData, error: plansErr } = await supabase.from('subscription_plans').select('*').order('sort_order');
      if (plansErr) throw plansErr;
      setPlans(plansData || []);

      const { data: starsData, error: starsErr } = await supabase.from('star_packages').select('*').order('sort_order');
      if (starsErr) throw starsErr;
      setStars(starsData || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const savePlan = async () => {
    if (!editingPlan) return;
    try {
      const { data, error } = await supabase.from('subscription_plans').update({
        price: editingPlan.price,
        original_price: editingPlan.original_price,
        offer_title: editingPlan.offer_title,
        is_active: editingPlan.is_active
      }).eq('id', editingPlan.id).select();
      
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Update failed. Permission denied (RLS blocked the update) or row not found.');
      }
      
      setEditingPlan(null);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const saveStar = async () => {
    if (!editingStar) return;
    try {
      const { data, error } = await supabase.from('star_packages').update({
        price: editingStar.price,
        original_price: editingStar.original_price,
        offer_title: editingStar.offer_title,
        is_active: editingStar.is_active
      }).eq('id', editingStar.id).select();
      
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Update failed. Permission denied (RLS blocked the update) or row not found.');
      }

      setEditingStar(null);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div className="p-8 text-white">Loading Store Config...</div>;
  }

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-background">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Store className="text-primary w-8 h-8" />
            Store & Pricing Management
          </h1>
          <p className="text-gray-400 mt-2">Manage subscription tiers and star packages dynamically.</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg flex items-center gap-2 mb-6">
          <ShieldAlert size={20} />
          {error}
        </div>
      )}

      {/* Subscription Plans Section */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-white mb-6 border-b border-white/10 pb-2">Subscription Plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map(plan => (
            <div key={plan.id} className="bg-surface border border-white/5 rounded-2xl p-6 relative">
              {editingPlan?.id === plan.id ? (
                <div className="flex flex-col gap-4">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                    <button onClick={() => setEditingPlan(null)} className="text-gray-400 hover:text-white"><X size={20}/></button>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-semibold mb-1 block">Price (₹)</label>
                    <input 
                      type="number" 
                      value={editingPlan.price} 
                      onChange={(e) => setEditingPlan({...editingPlan, price: Number(e.target.value)})}
                      className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-semibold mb-1 block">Original Price (₹)</label>
                    <input 
                      type="number" 
                      value={editingPlan.original_price || ''} 
                      onChange={(e) => setEditingPlan({...editingPlan, original_price: e.target.value ? Number(e.target.value) : null})}
                      className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-semibold mb-1 block">Offer Title</label>
                    <input 
                      type="text" 
                      value={editingPlan.offer_title || ''} 
                      onChange={(e) => setEditingPlan({...editingPlan, offer_title: e.target.value})}
                      className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white"
                      placeholder="e.g. Most Popular"
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <input 
                      type="checkbox" 
                      checked={editingPlan.is_active} 
                      onChange={(e) => setEditingPlan({...editingPlan, is_active: e.target.checked})}
                      className="w-4 h-4 rounded text-primary"
                    />
                    <label className="text-sm text-white font-medium">Is Active</label>
                  </div>
                  <button onClick={savePlan} className="mt-4 bg-primary text-white py-2 rounded-lg font-bold hover:bg-primary/90 flex justify-center items-center gap-2">
                    <Check size={18} /> Save Changes
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        {plan.name}
                        {!plan.is_active && <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full font-bold uppercase">Disabled</span>}
                      </h3>
                      <p className="text-sm text-gray-400">{plan.billing_cycle}</p>
                    </div>
                    <button 
                      onClick={() => setEditingPlan(plan)}
                      className="bg-white/5 hover:bg-white/10 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="flex items-baseline gap-2 mb-4">
                    <span className="text-3xl font-black text-white">₹{plan.price}</span>
                    {plan.original_price && <span className="text-sm text-gray-500 line-through">₹{plan.original_price}</span>}
                  </div>
                  {plan.offer_title && (
                    <div className="bg-primary/10 border border-primary/20 text-primary px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-2 inline-flex">
                      <Tag size={16} />
                      {plan.offer_title}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Star Packages Section */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-white mb-6 border-b border-white/10 pb-2">Star Packages</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stars.map(pack => (
            <div key={pack.id} className="bg-surface border border-white/5 rounded-2xl p-6 relative">
              {editingStar?.id === pack.id ? (
                <div className="flex flex-col gap-4">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-lg font-bold text-white">{pack.stars} Stars</h3>
                    <button onClick={() => setEditingStar(null)} className="text-gray-400 hover:text-white"><X size={20}/></button>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-semibold mb-1 block">Price (₹)</label>
                    <input 
                      type="number" 
                      value={editingStar.price} 
                      onChange={(e) => setEditingStar({...editingStar, price: Number(e.target.value)})}
                      className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-semibold mb-1 block">Offer Title</label>
                    <input 
                      type="text" 
                      value={editingStar.offer_title || ''} 
                      onChange={(e) => setEditingStar({...editingStar, offer_title: e.target.value})}
                      className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <input 
                      type="checkbox" 
                      checked={editingStar.is_active} 
                      onChange={(e) => setEditingStar({...editingStar, is_active: e.target.checked})}
                      className="w-4 h-4 rounded text-primary"
                    />
                    <label className="text-sm text-white font-medium">Is Active</label>
                  </div>
                  <button onClick={saveStar} className="mt-4 bg-primary text-white py-2 rounded-lg font-bold hover:bg-primary/90 flex justify-center items-center gap-2">
                    <Check size={18} /> Save
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        {pack.stars} Stars
                        {!pack.is_active && <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full font-bold uppercase">Disabled</span>}
                      </h3>
                    </div>
                    <button 
                      onClick={() => setEditingStar(pack)}
                      className="bg-white/5 hover:bg-white/10 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="flex items-baseline gap-2 mb-4">
                    <span className="text-3xl font-black text-white">₹{pack.price}</span>
                  </div>
                  {pack.offer_title && (
                    <div className="bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-2 inline-flex">
                      <Tag size={16} />
                      {pack.offer_title}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
