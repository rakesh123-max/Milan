import { useState } from 'react';
import { Store, Tag, Check, X, ShieldAlert, BarChart3, CreditCard, Gift, Ticket, ReceiptText } from 'lucide-react';
import { supabase } from '../supabase';

// Placeholders for each tab component to keep it modular
function PricingTab() {
  return <div className="text-white mt-4 text-center py-10 opacity-60">Pricing Management (Migrated from StoreManagement)</div>;
}

function TransactionsTab() {
  return <div className="text-white mt-4 text-center py-10 opacity-60">Transaction History and Logs</div>;
}

function OffersTab() {
  return <div className="text-white mt-4 text-center py-10 opacity-60">Offers Management</div>;
}

function CouponsTab() {
  return <div className="text-white mt-4 text-center py-10 opacity-60">Coupons Management</div>;
}

function AnalyticsTab() {
  return <div className="text-white mt-4 text-center py-10 opacity-60">Revenue Analytics and Charts</div>;
}

export default function MonetizationDashboard() {
  const [activeTab, setActiveTab] = useState('analytics');

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-background">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Store className="text-primary w-8 h-8" />
            Monetization Dashboard
          </h1>
          <p className="text-gray-400 mt-2">Manage revenue, subscriptions, pricing, and offers.</p>
        </div>
      </div>

      <div className="flex border-b border-white/10 mb-6 space-x-6">
        <TabButton id="analytics" label="Analytics" icon={<BarChart3 size={18} />} current={activeTab} set={setActiveTab} />
        <TabButton id="pricing" label="Pricing" icon={<CreditCard size={18} />} current={activeTab} set={setActiveTab} />
        <TabButton id="transactions" label="Transactions" icon={<ReceiptText size={18} />} current={activeTab} set={setActiveTab} />
        <TabButton id="offers" label="Offers" icon={<Gift size={18} />} current={activeTab} set={setActiveTab} />
        <TabButton id="coupons" label="Coupons" icon={<Ticket size={18} />} current={activeTab} set={setActiveTab} />
      </div>

      <div>
        {activeTab === 'analytics' && <AnalyticsTab />}
        {activeTab === 'pricing' && <PricingTab />}
        {activeTab === 'transactions' && <TransactionsTab />}
        {activeTab === 'offers' && <OffersTab />}
        {activeTab === 'coupons' && <CouponsTab />}
      </div>
    </div>
  );
}

function TabButton({ id, label, icon, current, set }: any) {
  const isActive = current === id;
  return (
    <button
      onClick={() => set(id)}
      className={`flex items-center gap-2 py-3 px-2 border-b-2 transition-colors ${
        isActive ? 'border-primary text-primary font-bold' : 'border-transparent text-gray-400 hover:text-white'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
