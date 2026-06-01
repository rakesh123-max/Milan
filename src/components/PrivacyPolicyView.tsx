import { useAppStore } from '../store';

export default function PrivacyPolicyView() {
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
      icon: 'person_outline',
      title: 'Profile Information Collected',
      content: 'We collect personal profile details necessary for authentic community matchmaking. This includes your full name, gender, age, date of birth, current city, native place/village, father\'s name, Gothra, sub-community (e.g., Maheshwari, Agarwal, Oswal, Khandelwal), education background, occupation details, annual income, height, diet preferences, interests, and relationship goals. Sensitive contact details such as your phone number and email address are encrypted and kept strictly confidential—they are never publicly exposed or shared with other profiles.'
    },
    {
      icon: 'photo_camera',
      title: 'Uploaded Photos & Media',
      content: 'Any profile photos you choose to upload are stored in our secure, public-facing cloud storage bucket ("profile-images") to help represent your profile. By uploading photos, you grant Thaaro the right to display them to other verified members of our community. You can modify, replace, or delete these photos at any time via your profile settings.'
    },
    {
      icon: 'badge',
      title: 'Verification Documents',
      content: 'To maintain the absolute integrity of our community, we require all users to upload a clear scan/photo of a government-issued ID card (Front & Back) along with a matching live selfie. These document files are transmitted securely and stored in a private, encrypted storage bucket ("verification-documents"). They are only visible to authorized Thaaro administrators for manual audit reviews and are strictly hidden from all other users.'
    },
    {
      icon: 'chat_bubble_outline',
      title: 'Chat Messages & History',
      content: 'When you mutually match with another member, we enable real-time messaging. Your chat messages, images, and voice prompts are stored securely in our database to ensure reliable, persistent message delivery. Messages are only accessible to the two participants of the match and are protected by robust Row Level Security (RLS) policies.'
    },
    {
      icon: 'insights',
      title: 'Analytics & Platform Usage',
      content: 'We use anonymized platform telemetry and behavioral interactions (such as likes, dislikes, and screen views) to refine our matchmaking algorithms, monitor server health, and optimize discovery features. This data is collected in a fully aggregated, non-identifying format.'
    },
    {
      icon: 'delete_forever',
      title: 'Account Deletion & Data Purge',
      content: 'You retain full ownership of your data. You can request a complete deletion of your account at any time through the in-app settings or support line. Upon receiving an account deletion request, all your profile details, uploaded photos, chat messages, matches, and government verification files will be permanently purged and wiped from our active databases and storage buckets within 30 days.'
    },
    {
      icon: 'lock',
      title: 'Database Security Measures',
      content: 'Thaaro implements state-of-the-art security practices to protect your data. All database connections are encrypted, and we enforce strict Postgres Row Level Security (RLS) policies to prevent unauthorized access at the database level. Access keys are stored securely, and we maintain an audit-friendly backend log of administrative actions.'
    },
    {
      icon: 'update',
      title: 'Data Retention Rules',
      content: 'We retain your personal data only for as long as your account remains active. If your account is suspended or banned due to policy violations, we may retain your email, phone number, and a hash of your verification ID strictly for audit and fraud prevention purposes to prevent re-registration.'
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
            <span className="material-symbols-outlined text-primary text-2xl material-icons-filled">shield</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight mb-2">Privacy Policy</h1>
          <p className="text-xs text-on-surface-variant max-w-md mx-auto leading-relaxed">
            Your trust is our sacred bond. Learn how we handle, safeguard, and respect your privacy on Thaaro.
          </p>
        </div>

        {/* Policy Sections */}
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

        {/* Legal Disclaimer */}
        <div className="mt-8 p-4 bg-tertiary-container/5 border border-tertiary/15 rounded-2xl flex gap-3.5">
          <span className="material-symbols-outlined text-tertiary text-xl mt-0.5">info</span>
          <div className="text-[10px] leading-relaxed text-on-surface-variant font-medium">
            <span className="font-bold text-white block mb-0.5">Consent Acknowledgment</span>
            By registering an account and using the Thaaro matching platform, you explicitly consent to the collection, storage, and Manual Audit of your identity documents and profile details under these terms.
          </div>
        </div>
      </div>
    </div>
  );
}
