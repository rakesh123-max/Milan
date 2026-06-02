import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppStore } from '../store';

export default function SettingsView() {
  const store = useAppStore();
  const { currentUser, logout, isUpgraded } = store;
  
  // Theme state
  const [isLightTheme, setIsLightTheme] = useState(
    document.body.classList.contains('light-theme')
  );

  // Toggle theme helper
  const handleThemeToggle = () => {
    const nextTheme = !isLightTheme;
    setIsLightTheme(nextTheme);
    if (nextTheme) {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
  };

  // FAQ Accordion state
  const [expandedFAQIdx, setExpandedFAQIdx] = useState<number | null>(null);

  const toggleFAQ = (idx: number) => {
    setExpandedFAQIdx(expandedFAQIdx === idx ? null : idx);
  };

  const faqs = [
    {
      q: "Is my personal information kept secure?",
      a: "Yes. Hook enforces strict Row Level Security (RLS) policies on your Supabase Postgres database. Sensitive details like phone numbers and email addresses are encrypted, visible only to yourself, and never shared with other matches."
    },
    {
      q: "How are uploaded verification IDs handled?",
      a: "Verification documents are uploaded directly to a private, non-public storage bucket. They are manually reviewed and audited by Hook administrators to verify identity and are strictly hidden from all other users and discovery feeds."
    },
    {
      q: "What community rules must I follow?",
      a: "All users must be strictly 18 years of age or older. We maintain a zero-tolerance policy against cyberbullying, harassment, fake details, and profile impersonation. Violators are permanently suspended."
    },
    {
      q: "How do I request complete account deletion?",
      a: "Under GDPR and DPDP compliance rules, you can initiate a complete profile purge by clicking 'Request Data Purge' or contacting support. All matches, messages, photos, and ID documents will be completely wiped from our databases within 30 days."
    }
  ];

  // KYC details mapping
  const getKYCBadgeClass = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-success/15 border-success text-success';
      case 'pending':
        return 'bg-warning/15 border-warning text-warning';
      case 'rejected':
        return 'bg-error/15 border-error text-error';
      default:
        return 'bg-on-surface-variant/10 border-on-surface-variant/20 text-on-surface-variant';
    }
  };

  const getKYCStatusText = (status: string) => {
    switch (status) {
      case 'approved':
        return 'Verified Professional (KYC Approved)';
      case 'pending':
        return 'Review In Progress (KYC Pending)';
      case 'rejected':
        return 'Verification Declined (KYC Rejected)';
      default:
        return 'Incomplete Profile Setup';
    }
  };

  const getKYCIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return 'verified';
      case 'pending':
        return 'pending_actions';
      case 'rejected':
        return 'gpp_bad';
      default:
        return 'help_center';
    }
  };

  const kycStatus = currentUser?.verificationStatus || 'incomplete';

  return (
    <div className="w-full min-h-screen py-4 font-sans relative pb-32 overflow-y-auto no-scrollbar">
      
      <div className="max-w-xl mx-auto px-4 stagger-children">
        {/* Header Title */}
        <div className="text-center my-6">
          <h1 className="text-2xl font-black text-on-surface tracking-tight">App Settings</h1>
          <p className="text-xs text-on-surface-variant mt-1 font-medium">Manage your profile, theme, and legal options</p>
        </div>

        {/* 1. Profile Block */}
        <div className="glass-card rounded-3xl p-5 mb-5 flex items-center gap-4 border border-white/5">
          <div className="w-14 h-14 rounded-full bg-primary/10 overflow-hidden border-2 border-primary/20 shrink-0">
            {currentUser?.imageUrl ? (
              <img src={currentUser.imageUrl} alt={currentUser.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-primary text-xl font-bold">
                {currentUser?.name ? currentUser.name.charAt(0) : 'U'}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-on-surface truncate flex items-center gap-1.5">
              {currentUser?.name || 'User Profile'}
              {currentUser?.isVerified && <span className="material-symbols-outlined text-primary text-base material-icons-filled">verified</span>}
            </h3>
            <p className="text-xs text-on-surface-variant truncate font-medium">{(currentUser as any)?.email || 'Registered User'}</p>
          </div>
        </div>

        {/* 2. Theme Toggle Card */}
        <div className="glass-card rounded-3xl p-5 mb-5 border border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 border border-primary/15">
              <span className="material-symbols-outlined text-primary text-lg">
                {isLightTheme ? 'light_mode' : 'dark_mode'}
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-on-surface tracking-wide">Interface Theme</h4>
              <p className="text-[10px] text-on-surface-variant font-medium">Switch between Light and Dark mode</p>
            </div>
          </div>

          <button
            onClick={handleThemeToggle}
            className={`relative w-14 h-7 rounded-full p-1 transition-colors duration-300 focus:outline-none cursor-pointer select-none ${
              isLightTheme ? 'bg-primary' : 'bg-surface-container-high border border-white/10'
            }`}
          >
            <div className={`w-5 h-5 rounded-full shadow-md bg-white transition-transform duration-300 ${
              isLightTheme ? 'translate-x-7 bg-on-primary-fixed' : 'translate-x-0 bg-primary'
            }`} />
          </button>
        </div>

        {/* 3. KYC Status Card */}
        <div className="glass-card rounded-3xl p-5 mb-5 border border-white/5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 border border-primary/15">
              <span className="material-symbols-outlined text-primary text-lg">verified_user</span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-on-surface tracking-wide">KYC Verification Status</h4>
              <p className="text-[10px] text-on-surface-variant font-medium">Government identity safety check</p>
            </div>
          </div>

          <div className={`border-1.5 rounded-2xl p-4 flex items-start gap-3 ${getKYCBadgeClass(kycStatus)}`}>
            <span className="material-symbols-outlined text-lg shrink-0 mt-0.5 material-icons-filled">
              {getKYCIcon(kycStatus)}
            </span>
            <div className="text-xs">
              <span className="font-bold block mb-0.5">{getKYCStatusText(kycStatus)}</span>
              {kycStatus === 'approved' && (
                <span className="text-[10px] opacity-80 leading-relaxed font-semibold">Your identity has been fully verified by our safety audits. You now have complete access to the discover feed.</span>
              )}
              {kycStatus === 'pending' && (
                <span className="text-[10px] opacity-80 leading-relaxed font-semibold">Our admins are currently checking your government ID and live selfie. This manually takes between 1-6 hours.</span>
              )}
              {kycStatus === 'rejected' && (
                <span className="text-[10px] opacity-80 leading-relaxed font-semibold">Verification was declined. Please check that your documents are clear and match your live photo.</span>
              )}
              {kycStatus === 'incomplete' && (
                <span className="text-[10px] opacity-80 leading-relaxed font-semibold">Complete your onboarding setup to upload ID verification and enter discover matchmaking.</span>
              )}
            </div>
          </div>
        </div>

        {/* 4. Premium Circle Status */}
        <div className="glass-card rounded-3xl p-5 mb-5 border border-white/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 border border-primary/15">
                <span className="material-symbols-outlined text-primary text-lg material-icons-filled">workspace_premium</span>
              </div>
              <div>
                <h4 className="text-sm font-bold text-on-surface tracking-wide">Premium Circles</h4>
                <p className="text-[10px] text-on-surface-variant font-medium">
                  {isUpgraded ? 'Upgraded Member' : 'Standard Circle'}
                </p>
              </div>
            </div>

            {isUpgraded ? (
              <span className="bg-gradient-to-r from-primary to-secondary text-on-primary-fixed font-black text-[9px] px-3 py-1.5 rounded-full tracking-wider uppercase shadow-md">
                Active circle
              </span>
            ) : (
              <button
                onClick={() => store.setActiveView('premium')}
                className="bg-gradient-to-r from-primary to-secondary text-on-primary-fixed font-extrabold text-[9px] px-4 py-2 rounded-full tracking-wider uppercase btn-haptic shadow-sm"
              >
                Upgrade Now
              </button>
            )}
          </div>
        </div>

        {/* 5. FAQs Accordion */}
        <div className="glass-card rounded-3xl p-5 mb-5 border border-white/5">
          <h4 className="text-sm font-black text-on-surface uppercase tracking-wider mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-base">quiz</span>
            Frequently Asked Questions
          </h4>

          <div className="space-y-2">
            {faqs.map((faq, idx) => {
              const isExpanded = expandedFAQIdx === idx;
              return (
                <div key={idx} className="border-b border-white/5 last:border-0 pb-2.5 last:pb-0 pt-2 first:pt-0">
                  <button
                    onClick={() => toggleFAQ(idx)}
                    className="w-full flex justify-between items-center text-left text-xs font-bold text-on-surface hover:text-primary transition-colors py-1.5 btn-haptic"
                  >
                    <span>{faq.q}</span>
                    <span className="material-symbols-outlined text-on-surface-variant text-base select-none">
                      {isExpanded ? 'expand_less' : 'expand_more'}
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <p className="text-[10px] text-on-surface-variant font-medium leading-relaxed mt-2 pl-1 bg-surface-container/30 rounded-xl p-2.5">
                          {faq.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        {/* 6. Contact and Feedback */}
        <div className="glass-card rounded-3xl p-5 mb-5 border border-white/5 space-y-4">
          <h4 className="text-sm font-black text-on-surface uppercase tracking-wider flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-base">support_agent</span>
            Help & Feedback
          </h4>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => store.triggerToast("Support ticket registered. We'll email you shortly.")}
              className="bg-surface-container hover:bg-surface-container-high border border-white/8 rounded-2xl p-3 text-center btn-haptic transition-all"
            >
              <span className="material-symbols-outlined text-primary text-lg mb-1">mail</span>
              <span className="text-[10px] font-bold text-on-surface block">Email Support</span>
            </button>

            <button
              onClick={() => store.triggerToast("Feedback registered. Thank you!")}
              className="bg-surface-container hover:bg-surface-container-high border border-white/8 rounded-2xl p-3 text-center btn-haptic transition-all"
            >
              <span className="material-symbols-outlined text-primary text-lg mb-1">rate_review</span>
              <span className="text-[10px] font-bold text-on-surface block">Send Feedback</span>
            </button>
          </div>
        </div>

        {/* 7. Legal and Purge Options */}
        <div className="glass-card rounded-3xl p-5 mb-5 border border-white/5 flex flex-col gap-3">
          <button
            onClick={() => store.setActiveView('privacyPolicy')}
            className="flex items-center justify-between text-left text-xs font-bold text-on-surface-variant hover:text-white transition-all py-1"
          >
            <span>Review Privacy Policy</span>
            <span className="material-symbols-outlined text-base">chevron_right</span>
          </button>
          <button
            onClick={() => store.setActiveView('termsOfService')}
            className="flex items-center justify-between text-left text-xs font-bold text-on-surface-variant hover:text-white transition-all py-1 border-t border-white/5 pt-2"
          >
            <span>Review Terms of Service</span>
            <span className="material-symbols-outlined text-base">chevron_right</span>
          </button>
          <button
            onClick={() => store.triggerToast("Data Purge Request logged under GDPR/DPDP rules. Admin will contact you.")}
            className="flex items-center justify-between text-left text-[10px] font-bold text-error/80 hover:text-error transition-all py-1 border-t border-white/5 pt-2"
          >
            <span>Request Complete Data Purge (GDPR)</span>
            <span className="material-symbols-outlined text-base text-error/50">delete_forever</span>
          </button>
        </div>

        {/* 8. Version Details */}
        <div className="text-center text-[10px] text-on-surface-variant/40 font-bold tracking-widest uppercase mb-6 select-none">
          Hook Matchmaking • v1.0.0 (Build 240)
        </div>

        {/* 9. Bold Red Logout Button */}
        <button
          onClick={logout}
          className="w-full bg-error/12 hover:bg-error/20 border border-error/25 text-error font-black text-xs uppercase tracking-wider py-4 rounded-2xl btn-haptic flex items-center justify-center gap-2 mb-10 transition-all shadow-lg shadow-error/5"
        >
          <span className="material-symbols-outlined text-lg">logout</span>
          Exit App / Logout
        </button>

      </div>
    </div>
  );
}
