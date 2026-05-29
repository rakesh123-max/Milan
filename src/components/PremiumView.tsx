import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface PremiumViewProps {
  onUpgradeSuccess: (packageName: string) => void;
}

export default function PremiumView({ onUpgradeSuccess }: PremiumViewProps) {
  const [isYearly, setIsYearly] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('');
  const [showConfetti, setShowConfetti] = useState(false);

  const pricingPlans = [
    {
      name: 'Classic',
      monthly: 2499,
      yearly: 1999,
      tagline: 'Essential tools for serious seekers.',
      features: [
        { text: 'Basic AI Matching', active: true },
        { text: 'Profile Verification', active: true },
        { text: '5 Deep Insights / week', active: true },
        { text: '24/7 Concierge Support', active: false },
        { text: 'Profile Analytics', active: false },
      ],
      featured: false,
    },
    {
      name: 'Elite',
      monthly: 7999,
      yearly: 6399,
      tagline: 'The gold standard in Marwadi matchmaking.',
      features: [
        { text: 'Elite AI Matching', active: true, highlighted: true },
        { text: 'Priority Verification', active: true, highlighted: true },
        { text: 'Unlimited Deep Insights', active: true, highlighted: true },
        { text: '24/7 Concierge Support', active: true, highlighted: true },
        { text: 'Profile Analytics', active: true, highlighted: true },
      ],
      featured: true,
    },
    {
      name: 'Gold',
      monthly: 4999,
      yearly: 3999,
      tagline: 'Advanced features for faster results.',
      features: [
        { text: 'Advanced AI Matching', active: true },
        { text: 'Standard Verification', active: true },
        { text: '25 Deep Insights / week', active: true },
        { text: 'Email Concierge', active: true },
        { text: 'Profile Analytics', active: false },
      ],
      featured: false,
    },
  ];

  const handleCheckout = (planName: string) => {
    setSelectedPlan(planName);
    setTimeout(() => {
      setShowConfetti(true);
      setTimeout(() => {
        onUpgradeSuccess(planName);
        setSelectedPlan('');
      }, 2000);
    }, 1200);
  };

  return (
    <div className="w-full max-w-7xl mx-auto py-4 font-sans animate-fade-in relative z-10 pb-24 overflow-x-hidden">
      
      {/* Confetti Celebration */}
      <AnimatePresence>
        {showConfetti && (
          <div className="fixed inset-0 pointer-events-none z-[100] flex justify-center items-start pt-20">
            {Array.from({ length: 40 }).map((_, i) => (
              <motion.div
                key={i}
                initial={{ y: 0, opacity: 1, scale: 0, rotate: 0 }}
                animate={{ 
                  y: window.innerHeight, 
                  opacity: 0, 
                  scale: Math.random() * 1 + 0.5,
                  rotate: Math.random() * 360 + 360
                }}
                transition={{ duration: 2 + Math.random() * 2, ease: "easeIn" }}
                className="absolute w-3 h-3 rounded-sm"
                style={{
                  left: `${50 + (Math.random() - 0.5) * 80}%`,
                  backgroundColor: ['#c0c1ff', '#89ceff', '#dbb8ff', '#4ade80', '#ffb4ab'][Math.floor(Math.random() * 5)],
                }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      <motion.section 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10 max-w-2xl mx-auto px-4 mt-8"
      >
        <div className="w-16 h-16 mx-auto bg-gradient-to-br from-primary/30 to-secondary/30 rounded-2xl flex items-center justify-center mb-6 border border-primary/20 shadow-[0_0_30px_rgba(192,193,255,0.15)]">
          <span className="material-symbols-outlined text-3xl text-primary material-icons-filled">workspace_premium</span>
        </div>
        <h2 className="text-3xl md:text-4xl font-black text-white mb-3 tracking-tight">
          Choose Your Journey
        </h2>
        <p className="text-sm md:text-base text-on-surface-variant leading-relaxed opacity-95">
          Elevate your search for a life partner with our premium circles, designed
          exclusively for the discerning Marwadi community.
        </p>
      </motion.section>

      {/* Toggle */}
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
        className="flex items-center justify-center gap-3 mb-12"
      >
        <span className={`text-xs font-bold transition-colors ${!isYearly ? 'text-white' : 'text-on-surface-variant'}`}>
          Monthly
        </span>

        <button
          onClick={() => setIsYearly(!isYearly)}
          className={`relative w-14 h-7 rounded-full p-1 transition-colors duration-300 focus:outline-none cursor-pointer select-none ${
            isYearly ? 'bg-primary' : 'bg-surface-container-high'
          }`}
        >
          <div className={`w-5 h-5 rounded-full shadow-md bg-white transition-transform duration-300 ${
            isYearly ? 'translate-x-7 bg-on-primary-fixed' : 'translate-x-0 bg-primary'
          }`} />
        </button>

        <div className="flex items-center gap-1.5">
          <span className={`text-xs font-bold transition-colors ${isYearly ? 'text-white' : 'text-on-surface-variant'}`}>
            Yearly
          </span>
          <span className="bg-primary/20 border border-primary/30 text-primary text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full select-none animate-pulse">
            Save 20%
          </span>
        </div>
      </motion.div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-stretch px-4 max-w-6xl mx-auto stagger-children">
        {pricingPlans.map((plan, idx) => {
          const currentPrice = isYearly ? plan.yearly : plan.monthly;
          const loadingThisPlan = selectedPlan === plan.name;

          return (
            <div
              key={plan.name}
              className={`rounded-3xl p-7 flex flex-col justify-between h-full relative transition-all duration-300 ${
                plan.featured
                  ? 'gradient-border md:scale-[1.02] shadow-[0_20px_40px_rgba(192,193,255,0.08)] z-10'
                  : 'glass-card border border-white/5 hover:border-primary/20'
              }`}
            >
              {plan.featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-primary to-secondary text-on-primary-fixed font-black text-[10px] px-4 py-1.5 rounded-full tracking-widest uppercase shadow-lg shadow-primary/20">
                  Most Popular
                </div>
              )}

              <div>
                <h3 className={`text-2xl font-black mb-2 ${plan.featured ? 'bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent' : 'text-white'}`}>
                  {plan.name}
                </h3>
                <p className="text-xs text-on-surface-variant font-medium opacity-90 leading-relaxed min-h-[40px]">
                  {plan.tagline}
                </p>

                <div className="flex items-baseline gap-1 mt-6 mb-8 border-b border-white/10 pb-6">
                  <span className="text-4xl font-black text-white">₹{currentPrice.toLocaleString('en-IN')}</span>
                  <span className="text-xs text-on-surface-variant font-semibold">/month</span>
                </div>

                <div className="space-y-4 mb-8">
                  {plan.features.map((feature, fIdx) => (
                    <div key={fIdx} className={`flex items-start gap-3 transition-all text-xs font-sans ${feature.active ? 'opacity-100' : 'opacity-30'}`}>
                      <span className={`material-symbols-outlined text-[20px] shrink-0 ${!feature.active ? 'text-on-surface-variant' : feature.highlighted ? 'text-primary material-icons-filled' : 'text-primary/75'}`}>
                        {feature.active ? 'check_circle' : 'cancel'}
                      </span>
                      <span className={`font-semibold pt-0.5 leading-tight ${feature.highlighted ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
                        {feature.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                disabled={!!selectedPlan}
                onClick={() => handleCheckout(plan.name)}
                className={`w-full py-4 rounded-xl text-xs font-extrabold tracking-widest uppercase flex justify-center items-center h-14 btn-haptic transition-all ${
                  plan.featured
                    ? 'btn-primary'
                    : 'bg-surface-container border border-white/10 hover:border-primary/30 text-white hover:bg-white/5'
                } disabled:opacity-50`}
              >
                {loadingThisPlan ? (
                  <span className="material-symbols-outlined animate-spin text-xl">progress_activity</span>
                ) : plan.featured ? (
                  'Upgrade Now'
                ) : (
                  'Get Started'
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
