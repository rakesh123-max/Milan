import { useAppStore } from '../store';

export default function TermsOfServiceView() {
  const store = useAppStore();

  const handleBack = () => {
    const sUser = store.supabaseUser;
    const current = store.currentUser;
    if (!sUser) {
      store.setActiveView('splash');
    } else if (current && (current.verificationStatus === 'incomplete' || !current.profileCompleted)) {
      store.setActiveView('onboarding');
    } else {
      store.setActiveView('discover');
    }
  };

  const sections = [
    {
      icon: 'date_range',
      title: 'Minimum Age Requirement (18+)',
      content: 'Thaaro is designed exclusively for marriage matchmaking and mature relationship discovery. You must be strictly 18 years of age or older to register an account, utilize the app, or swipe on profiles. By signing up, you represent and warrant that you meet this requirement. Any account discovered to be operated by a minor will be immediately deleted.'
    },
    {
      icon: 'gavel',
      title: 'Fake Information Prohibition',
      content: 'All profile fields (including Gothra, sub-community, career, and income) must be accurate, truthful, and representative of your real-world identity. Providing intentionally misleading, exaggerated, or false information is strictly prohibited. Falsified details compromise community trust and will lead to an immediate ban.'
    },
    {
      icon: 'person_search',
      title: 'Impersonation & Catfishing Ban',
      content: 'Impersonating another person, creating fake accounts, or engaging in "catfishing" (using photos that are not of yourself or fabricating an identity) is an absolute violation of our community standards. We enforce strict live selfie comparison logic to ensure you match your uploaded documentation.'
    },
    {
      icon: 'block',
      title: 'Harassment & Abuse Policy',
      content: 'Thaaro maintains a zero-tolerance policy against cyberbullying, harassment, hate speech, stalking, unsolicited offensive media, threats, or abuse of any kind. You must treat all matched partners with absolute respect. Reporting a user for abusive behavior initiates a swift review, and verified harassment will result in permanent banishment.'
    },
    {
      icon: 'verified_user',
      title: 'Identity Verification Requirements',
      content: 'To unlock discover feeds, mutual matching, and messaging, all users are required to submit a valid government ID (Front & Back) and a live webcam selfie. Feeds are only accessible to accounts whose identities have been manually reviewed and verified by Thaaro administrators. This ensures an authentic, secure environment.'
    },
    {
      icon: 'sentiment_very_dissatisfied',
      title: 'Account Suspension & Bans',
      content: 'Thaaro reserves the absolute right to suspend, terminate, or permanently disable your account at any time if you violate these Terms of Service. If an account is suspended or banned for severe safety breaches (such as harassment or identity fraud), the user will be blacklisted from re-signing up, and all match associations will be permanently dissolved.'
    },
    {
      icon: 'admin_panel_settings',
      title: 'Moderation & Administrative Rights',
      content: 'Thaaro administrators reserve full executive rights to audit, review, hide, or delete profiles that fail to meet our community standard. We reserve the right to reject submitted verification documents if they are blurry, suspicious, or do not match the live selfie, with or without notice.'
    },
    {
      icon: 'copyright',
      title: 'Platform Ownership',
      content: 'The Thaaro application, codebase, visual designs, brand names, and platform services are the sole property of our company. You agree not to copy, reverse-engineer, scrape, or maliciously flood the API endpoints of our services.'
    }
  ];

  return (
    <div className="w-full min-h-screen bg-background text-on-background py-8 px-4 font-sans relative overflow-y-auto no-scrollbar pb-32">
      {/* Background decoration */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-[400px] bg-gradient-to-b from-primary/10 to-transparent pointer-events-none blur-3xl z-0" />

      <div className="relative z-10 w-full max-w-2xl mx-auto stagger-children">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={handleBack}
            className="btn-haptic flex items-center gap-1.5 text-on-surface-variant hover:text-white text-xs font-bold bg-surface-container/60 hover:bg-surface-container border border-white/5 px-4 py-2.5 rounded-xl transition-all"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Back
          </button>
          <span className="text-[10px] font-bold text-primary uppercase tracking-widest bg-primary/10 border border-primary/20 px-3 py-1 rounded-full">
            Version 1.0.0
          </span>
        </div>

        {/* Title Section */}
        <div className="text-center mb-10">
          <div className="w-14 h-14 mx-auto bg-primary/10 rounded-2xl flex items-center justify-center mb-4 border border-primary/20 shadow-lg shadow-primary/5">
            <span className="material-symbols-outlined text-primary text-2xl material-icons-filled">gavel</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight mb-2">Terms of Service</h1>
          <p className="text-xs text-on-surface-variant max-w-md mx-auto leading-relaxed">
            By accessing Thaaro, you join a sacred community. These terms outline our mutual agreement and community rules.
          </p>
        </div>

        {/* TOS Sections */}
        <div className="space-y-4">
          {sections.map((section, index) => (
            <div key={index} className="glass-card rounded-2xl p-5 border border-white/5 transition-all duration-300 hover:border-primary/15 hover:bg-surface-container/20">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 border border-primary/15">
                  <span className="material-symbols-outlined text-primary text-lg">{section.icon}</span>
                </div>
                <h3 className="text-sm font-bold text-white tracking-wide">{section.title}</h3>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed font-medium pl-11">
                {section.content}
              </p>
            </div>
          ))}
        </div>

        {/* Legal Acknowledgment */}
        <div className="mt-8 p-4 bg-tertiary-container/5 border border-tertiary/15 rounded-2xl flex gap-3.5">
          <span className="material-symbols-outlined text-tertiary text-xl mt-0.5">policy</span>
          <div className="text-[10px] leading-relaxed text-on-surface-variant font-medium">
            <span className="font-bold text-white block mb-0.5">Enforceable Legal Agreement</span>
            These Terms of Service constitute a legally binding agreement between you and Thaaro. Failing to comply with these rules constitutes a breach of contract and will result in immediate, irreversible suspension.
          </div>
        </div>
      </div>
    </div>
  );
}
