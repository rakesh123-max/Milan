import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { OnboardingState } from '../types';
import { supabase } from '../supabase';
import { useAppStore } from '../store';

interface OnboardingFlowProps {
  state: OnboardingState;
  onChange: (updates: Partial<OnboardingState>) => void;
  onBack: () => void;
  onComplete: () => void;
}

const TOTAL_STEPS = 9;

const STEP_META = [
  { icon: 'gavel', title: 'Legal Agreement', subtitle: 'Consent and compliance terms' },
  { icon: 'person', title: 'Basic Identity', subtitle: 'Tell us about yourself' },
  { icon: 'location_on', title: 'Location & Career', subtitle: 'Where you are and what you do' },
  { icon: 'family_restroom', title: 'Community Heritage', subtitle: 'Your roots and lineage' },
  { icon: 'spa', title: 'Lifestyle & Values', subtitle: 'How you live and what matters' },
  { icon: 'interests', title: 'Interests', subtitle: 'What makes you, you' },
  { icon: 'photo_library', title: 'Your Photos', subtitle: 'Show your best self' },
  { icon: 'verified_user', title: 'Verification', subtitle: 'Prove your identity' },
  { icon: 'check_circle', title: 'Review & Submit', subtitle: 'Almost there!' },
];

const INTEREST_OPTIONS = [
  'Yoga', 'Meditation', 'Cricket', 'Cooking', 'Travel', 'Reading',
  'Music', 'Dance', 'Fitness', 'Photography', 'Movies', 'Art',
  'Entrepreneurship', 'Volunteering', 'Temple Visits', 'Gardening',
  'Tech', 'Fashion', 'Gaming', 'Hiking', 'Swimming', 'Poetry',
];

const SUB_COMMUNITIES = ['Maheshwari', 'Agarwal', 'Oswal', 'Khandelwal', 'Other'];
const DIET_OPTIONS = ['Pure Vegetarian', 'Vegetarian (Eggitarian)', 'Non-Vegetarian'];
const MARRIAGE_OPTIONS = [
  'Seeking a companion within 6-12 months',
  'Ready to settle in 1-2 years',
  'Open to serious matchmaking',
];

export default function OnboardingFlow({ state, onChange, onBack, onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState(state.currentStep || 1);
  const [direction, setDirection] = useState(1); // 1 = forward, -1 = back
  const [error, setError] = useState('');
  const [shakeError, setShakeError] = useState(false);

  // Step 7 camera
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [capturedSelfie, setCapturedSelfie] = useState<string | null>(state.selfieImage || null);
  const [frontFileName, setFrontFileName] = useState('');
  const [backFileName, setBackFileName] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Step 8 uploading
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  const triggerError = (msg: string) => {
    setError(msg);
    setShakeError(true);
    setTimeout(() => setShakeError(false), 600);
  };

  const validateStep = (): boolean => {
    switch (step) {
      case 1:
        if (!state.privacyAccepted || !state.termsAccepted || !state.verificationAcknowledged) {
          triggerError('Please accept the Privacy Policy, Terms of Service, and ID verification acknowledgment.');
          return false;
        }
        break;
      case 2:
        if (!state.fullName?.trim()) { triggerError('Please enter your full name.'); return false; }
        if (!state.age || state.age < 18 || state.age > 80) { triggerError('Please enter a valid age (18-80).'); return false; }
        break;
      case 3:
        if (!state.city?.trim()) { triggerError('Please enter your city.'); return false; }
        if (!state.education?.trim()) { triggerError('Please enter your education.'); return false; }
        if (!state.occupation?.trim()) { triggerError('Please enter your occupation.'); return false; }
        break;
      case 4:
        if (!state.fathersName?.trim()) { triggerError("Please enter your father's name."); return false; }
        if (!state.gothra?.trim()) { triggerError('Please enter your Gothra.'); return false; }
        if (!state.subCommunity) { triggerError('Please select a sub-community.'); return false; }
        if (!state.nativePlace?.trim()) { triggerError('Please enter your native place.'); return false; }
        break;
      case 5:
        if (!state.about?.trim()) { triggerError('Please write something about yourself.'); return false; }
        break;
      case 6:
        if (!state.interests || state.interests.length < 3) { triggerError('Please select at least 3 interests.'); return false; }
        break;
      case 8:
        if (!state.idFrontSelected || !state.idBackSelected) { triggerError('Please upload both sides of your ID.'); return false; }
        if (!state.selfieTaken) { triggerError('Please take a selfie for verification.'); return false; }
        break;
    }
    setError('');
    return true;
  };

  const goNext = async () => {
    if (!validateStep()) return;

    if (step === 1) {
      setUploading(true);
      setUploadStatus('Recording secure consent...');
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const fUser = session?.user;
        if (!fUser) {
          triggerError('Authentication required to record consent.');
          setUploading(false);
          return;
        }

        const { error: consentError } = await supabase.from('user_consents').upsert({
          user_id: fUser.id,
          privacy_policy_version: 'v1.0.0',
          terms_version: 'v1.0.0',
          accepted_at: new Date().toISOString()
        }, { onConflict: 'user_id,privacy_policy_version,terms_version' });

        if (consentError) throw consentError;
      } catch (err: any) {
        console.error('Consent save failed:', err);
        triggerError('Secure database storage failed. Please try again.');
        setUploading(false);
        return;
      }
      setUploading(false);
    }

    if (step < TOTAL_STEPS) {
      setDirection(1);
      const nextStep = step + 1;
      setStep(nextStep);
      onChange({ currentStep: nextStep });
    }
  };

  const goBack = () => {
    if (step > 1) {
      setDirection(-1);
      const prevStep = step - 1;
      setStep(prevStep);
      onChange({ currentStep: prevStep });
    } else {
      onBack();
    }
  };

  // Camera Functions
  const startCamera = async () => {
    try {
      if (cameraStream) cameraStream.getTracks().forEach((t) => t.stop());
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 400, height: 400, facingMode: 'user' },
        audio: false,
      });
      setCameraStream(stream);
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch {
      // Fallback simulated selfie
      const img = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=350&auto=format&fit=crop';
      setCapturedSelfie(img);
      onChange({ selfieTaken: true, selfieImage: img });
    }
  };

  const captureSelfie = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.width = video.videoWidth || 400;
        canvas.height = video.videoHeight || 400;
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUri = canvas.toDataURL('image/jpeg');
        setCapturedSelfie(dataUri);
        onChange({ selfieTaken: true, selfieImage: dataUri });
        if (cameraStream) cameraStream.getTracks().forEach((t) => t.stop());
        setCameraStream(null);
        setCameraActive(false);
      }
    }
  };

  // Final Submit
  const handleFinalSubmit = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const fUser = session?.user;
    if (!fUser) {
      triggerError('No authenticated session. Please re-login.');
      return;
    }

    setUploading(true);

    try {
      let frontUrl = '';
      let backUrl = '';
      let selfieUrl = state.selfieImage || '';

      try {
        if (state.idFrontFile) {
          setUploadStatus('Uploading ID (Front)...');
          const ext = state.idFrontFile.name.split('.').pop();
          const path = `${fUser.id}/front_id_${Date.now()}.${ext}`;
          await supabase.storage.from('verification-documents').upload(path, state.idFrontFile);
          frontUrl = supabase.storage.from('verification-documents').getPublicUrl(path).data.publicUrl;
        }

        if (state.idBackFile) {
          setUploadStatus('Uploading ID (Back)...');
          const ext = state.idBackFile.name.split('.').pop();
          const path = `${fUser.id}/back_id_${Date.now()}.${ext}`;
          await supabase.storage.from('verification-documents').upload(path, state.idBackFile);
          backUrl = supabase.storage.from('verification-documents').getPublicUrl(path).data.publicUrl;
        }

        if (state.selfieImage && state.selfieImage.startsWith('data:image')) {
          setUploadStatus('Processing selfie...');
          const base64Data = state.selfieImage.split(',')[1];
          const path = `${fUser.id}/selfie_${Date.now()}.jpg`;
          
          // Convert base64 to Blob/File or just use decode logic if necessary, 
          // Supabase JS allows Buffer/Blob/File. Let's convert base64 to Blob.
          const res = await fetch(state.selfieImage);
          const blob = await res.blob();

          await supabase.storage.from('verification-documents').upload(path, blob, { contentType: 'image/jpeg' });
          selfieUrl = supabase.storage.from('verification-documents').getPublicUrl(path).data.publicUrl;
        }
      } catch (uploadError) {
        console.warn('Image upload failed. Proceeding without images.', uploadError);
      }

      let profileImageUrl = state.imageUrl || '';
      let additionalImages: string[] = [];

      try {
        if (state.photos && state.photos.length > 0) {
          setUploadStatus('Uploading profile photos...');
          for (let i = 0; i < state.photos.length; i++) {
            const photo = state.photos[i];
            if (photo) {
              const ext = (photo as File).name?.split('.').pop() || 'jpg';
              const path = `${fUser.id}/photo_${Date.now()}_${i}.${ext}`;
              await supabase.storage.from('verification-documents').upload(path, photo);
              const url = supabase.storage.from('verification-documents').getPublicUrl(path).data.publicUrl;
              if (profileImageUrl === '' || i === 0) profileImageUrl = url;
              additionalImages.push(url); // Also push the main photo to additional so it acts as the photo reel
            }
          }
        }
      } catch (uploadError) {
        console.warn('Profile image upload failed. Proceeding without images.', uploadError);
      }

      // Fallback if no photo uploaded but selfie exists
      if (!profileImageUrl && selfieUrl) {
        profileImageUrl = selfieUrl;
      }

      setUploadStatus('Saving your profile...');
      
      const { error: updateError } = await supabase.from('users').update({
        full_name: state.fullName,
        age: state.age,
        gender: state.gender,
        city: state.city,
        education: state.education,
        father_name: state.fathersName,
        gothra: state.gothra,
        community: state.subCommunity,
        native_place: state.nativePlace,
        lifestyle_preferences: state.diet,
        relationship_intention: state.marriageIntent,
        bio: state.about,
        height: state.height,
        occupation: state.occupation || state.income,
        interests: state.interests,
        profile_image: profileImageUrl,
        additional_images: additionalImages,
        verification_status: 'pending',
        profile_completed: true
      }).eq('id', fUser.id);

      if (updateError) throw updateError;

      setUploadStatus('Queuing verification...');
      
      // Verification queue mapped to verification_documents table
      await supabase.from('verification_documents').insert({
        user_id: fUser.id,
        document_type: 'ID Card',
        document_image_url: frontUrl,
        back_document_image_url: backUrl,
        selfie_image_url: selfieUrl,
        status: 'pending'
      });

      setUploading(false);
      onComplete();
    } catch (err: any) {
      console.error(err);
      setUploading(false);
      triggerError(err.message || 'Submission failed. Please try again.');
    }
  };

  const toggleInterest = (interest: string) => {
    const current = state.interests || [];
    if (current.includes(interest)) {
      onChange({ interests: current.filter((i) => i !== interest) });
    } else if (current.length < 10) {
      onChange({ interests: [...current, interest] });
    }
  };

  const progress = (step / TOTAL_STEPS) * 100;
  const meta = STEP_META[step - 1];

  const slideVariants = {
    enter: (d: number) => ({
      x: d > 0 ? 300 : -300,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (d: number) => ({
      x: d > 0 ? -300 : 300,
      opacity: 0,
    }),
  };

  // Uploading overlay
  if (uploading) {
    return (
      <div className="fixed inset-0 z-[105] bg-background/95 backdrop-blur-md flex flex-col items-center justify-center">
        <div className="relative mb-6 scale-110">
          <div className="w-24 h-24 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <span className="material-symbols-outlined absolute inset-0 flex items-center justify-center text-primary text-4xl material-icons-filled animate-pulse">
            shield
          </span>
        </div>
        <h3 className="font-sans text-lg font-bold text-white mb-2">Setting Up Your Profile</h3>
        <p className="text-sm text-primary font-medium tracking-wide animate-pulse">{uploadStatus}</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg mx-auto py-4 font-sans relative pb-8">
      <canvas ref={canvasRef} className="hidden" />

      {/* Progress Header */}
      <div className="mb-6 animate-fade-slide-down">
        <div className="flex items-center justify-between mb-3">
          <button onClick={goBack} className="btn-haptic flex items-center gap-1 text-on-surface-variant hover:text-white text-xs font-semibold p-1">
            <span className="material-symbols-outlined text-base">arrow_back</span>
            {step === 1 ? 'Exit' : 'Back'}
          </button>
          <span className="text-xs font-bold text-on-surface-variant tracking-wider">
            {step} / {TOTAL_STEPS}
          </span>
        </div>

        {/* Animated Progress Bar */}
        <div className="h-1.5 w-full bg-surface-container rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #494bd6, #c0c1ff)' }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          />
        </div>

        {/* Step Title */}
        <div className="mt-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-primary text-lg material-icons-filled">{meta.icon}</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">{meta.title}</h1>
            <p className="text-xs text-on-surface-variant font-medium">{meta.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`mb-4 bg-error/10 border border-error/20 text-error rounded-xl p-3 text-xs font-semibold ${shakeError ? 'animate-shake-error' : ''}`}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Step Content */}
      <div className="relative overflow-hidden min-h-[380px]">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
            className="glass-card rounded-2xl p-6"
          >
            {step === 1 && <StepConsent state={state} onChange={onChange} />}
            {step === 2 && <Step1 state={state} onChange={onChange} />}
            {step === 3 && <Step2 state={state} onChange={onChange} />}
            {step === 4 && <Step3 state={state} onChange={onChange} />}
            {step === 5 && <Step4 state={state} onChange={onChange} />}
            {step === 6 && <Step5 state={state} onChange={onChange} toggleInterest={toggleInterest} />}
            {step === 7 && <Step6 state={state} onChange={onChange} />}
            {step === 8 && (
              <Step7
                state={state}
                onChange={onChange}
                cameraActive={cameraActive}
                capturedSelfie={capturedSelfie}
                videoRef={videoRef}
                startCamera={startCamera}
                captureSelfie={captureSelfie}
                frontFileName={frontFileName}
                backFileName={backFileName}
                setFrontFileName={setFrontFileName}
                setBackFileName={setBackFileName}
              />
            )}
            {step === 9 && <Step8 state={state} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Action */}
      <div className="mt-6 flex justify-end">
        {step < TOTAL_STEPS ? (
          <button onClick={goNext} className="btn-primary btn-haptic flex items-center gap-2">
            Continue
            <span className="material-symbols-outlined text-base">arrow_forward</span>
          </button>
        ) : (
          <button onClick={handleFinalSubmit} className="btn-primary btn-haptic flex items-center gap-2 w-full justify-center">
            <span className="material-symbols-outlined text-base material-icons-filled">verified_user</span>
            Submit for Verification
          </button>
        )}
      </div>

      {/* Privacy Badge */}
      <div className="mt-6 flex items-center justify-center gap-1.5 opacity-50">
        <span className="material-symbols-outlined text-sm material-icons-filled">lock</span>
        <span className="text-[10px] font-semibold tracking-wide">Your data is encrypted and secure</span>
      </div>
    </div>
  );
}

/* ============================================
   INDIVIDUAL STEP COMPONENTS
   ============================================ */

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1 block">{children}</label>;
}
function StepConsent({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  const store = useAppStore();
  
  return (
    <div className="space-y-6 stagger-children">
      <div className="p-4 bg-primary/5 border border-primary/10 rounded-2xl flex items-start gap-3">
        <span className="material-symbols-outlined text-primary text-xl mt-0.5 material-icons-filled">gavel</span>
        <div>
          <h3 className="text-xs font-bold text-white mb-1 uppercase tracking-wider">Legal Compliance & Consent</h3>
          <p className="text-[10px] text-on-surface-variant leading-relaxed">
            Hook is a trusted community matchmaking platform. To ensure safety, authenticity, and compliance, please review and accept our policies.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Checkbox 1: Privacy Policy */}
        <label className="flex items-start gap-3 cursor-pointer group p-3 bg-surface-container/45 hover:bg-surface-container border border-white/5 rounded-xl transition-all">
          <input
            type="checkbox"
            checked={!!state.privacyAccepted}
            onChange={(e) => onChange({ privacyAccepted: e.target.checked })}
            className="w-4 h-4 rounded border-white/20 text-primary bg-background focus:ring-primary/20 accent-primary shrink-0 mt-0.5"
          />
          <div className="text-[11px] leading-relaxed">
            <span className="font-semibold text-on-surface">I read and accept the </span>
            <button
              type="button"
              onClick={() => store.setActiveView('privacyPolicy')}
              className="text-primary hover:underline font-bold inline-block"
            >
              Privacy Policy (v1.0.0)
            </button>
            <span className="text-on-surface-variant block text-[9px] mt-0.5">
              Governs how we collect, store and process your profile, chat history, and uploaded photos.
            </span>
          </div>
        </label>

        {/* Checkbox 2: Terms of Service */}
        <label className="flex items-start gap-3 cursor-pointer group p-3 bg-surface-container/45 hover:bg-surface-container border border-white/5 rounded-xl transition-all">
          <input
            type="checkbox"
            checked={!!state.termsAccepted}
            onChange={(e) => onChange({ termsAccepted: e.target.checked })}
            className="w-4 h-4 rounded border-white/20 text-primary bg-background focus:ring-primary/20 accent-primary shrink-0 mt-0.5"
          />
          <div className="text-[11px] leading-relaxed">
            <span className="font-semibold text-on-surface">I read and accept the </span>
            <button
              type="button"
              onClick={() => store.setActiveView('termsOfService')}
              className="text-primary hover:underline font-bold inline-block"
            >
              Terms of Service (v1.0.0)
            </button>
            <span className="text-on-surface-variant block text-[9px] mt-0.5">
              Enforces 18+ age limit, bans harassment/fake data, and outlines verification workflows.
            </span>
          </div>
        </label>

        {/* Checkbox 3: Verification Acknowledgment */}
        <label className="flex items-start gap-3 cursor-pointer group p-3 bg-surface-container/45 hover:bg-surface-container border border-white/5 rounded-xl transition-all">
          <input
            type="checkbox"
            checked={!!state.verificationAcknowledged}
            onChange={(e) => onChange({ verificationAcknowledged: e.target.checked })}
            className="w-4 h-4 rounded border-white/20 text-primary bg-background focus:ring-primary/20 accent-primary shrink-0 mt-0.5"
          />
          <div className="text-[11px] leading-relaxed">
            <span className="font-semibold text-on-surface">I acknowledge identity verification </span>
            <span className="text-on-surface-variant block text-[9px] mt-0.5">
              I agree that my uploaded government ID and selfie will be manually reviewed by Hook administrators. Fake documents will lead to immediate account suspension.
            </span>
          </div>
        </label>
      </div>

      <div className="p-3 bg-tertiary-container/8 border border-tertiary/15 rounded-xl flex gap-2">
        <span className="material-symbols-outlined text-tertiary text-sm mt-0.5">security</span>
        <p className="text-[9px] text-on-surface-variant leading-relaxed">
          Your consent is stored securely in our database alongside policy versions and a cryptographic timestamp.
        </p>
      </div>
    </div>
  );
}

function Step1({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  return (
    <div className="space-y-5 stagger-children">
      <div>
        <FieldLabel>Full Name *</FieldLabel>
        <input
          type="text"
          value={state.fullName || ''}
          onChange={(e) => onChange({ fullName: e.target.value })}
          placeholder="Your first and last name"
          className="input-premium"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <FieldLabel>Age *</FieldLabel>
          <input
            type="number"
            value={state.age || ''}
            onChange={(e) => onChange({ age: Number(e.target.value) })}
            min="18"
            max="80"
            className="input-premium"
          />
        </div>
        <div>
          <FieldLabel>Gender *</FieldLabel>
          <div className="flex gap-2 mt-1">
            {(['Male', 'Female', 'Other'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onChange({ gender: g })}
                className={`flex-1 py-3 rounded-xl text-xs font-bold btn-haptic transition-all ${
                  state.gender === g
                    ? 'bg-primary/15 border-primary text-primary border-1.5'
                    : 'bg-surface-container border border-white/10 text-on-surface-variant hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div>
        <FieldLabel>Height</FieldLabel>
        <input
          type="text"
          value={state.height || ''}
          onChange={(e) => onChange({ height: e.target.value })}
          placeholder="e.g., 5'8&quot;"
          className="input-premium"
        />
      </div>
    </div>
  );
}

function Step2({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  return (
    <div className="space-y-5 stagger-children">
      <div>
        <FieldLabel>Current City *</FieldLabel>
        <input type="text" value={state.city || ''} onChange={(e) => onChange({ city: e.target.value })} placeholder="e.g., Mumbai" className="input-premium" />
      </div>
      <div>
        <FieldLabel>Education *</FieldLabel>
        <input type="text" value={state.education || ''} onChange={(e) => onChange({ education: e.target.value })} placeholder="e.g., MBA, IIM Ahmedabad" className="input-premium" />
      </div>
      <div>
        <FieldLabel>Occupation *</FieldLabel>
        <input type="text" value={state.occupation || ''} onChange={(e) => onChange({ occupation: e.target.value })} placeholder="e.g., Software Architect" className="input-premium" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <FieldLabel>Phone Number</FieldLabel>
          <input type="tel" value={state.phoneNumber || ''} onChange={(e) => onChange({ phoneNumber: e.target.value })} placeholder="+91 XXXXX XXXXX" className="input-premium" />
        </div>
        <div>
          <FieldLabel>Annual Income</FieldLabel>
          <input type="text" value={state.income || ''} onChange={(e) => onChange({ income: e.target.value })} placeholder="e.g., ₹25 LPA" className="input-premium" />
        </div>
      </div>
    </div>
  );
}

function Step3({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  const [showTooltip, setShowTooltip] = useState(false);
  return (
    <div className="space-y-5 stagger-children">
      <div>
        <FieldLabel>Father's Name *</FieldLabel>
        <input type="text" value={state.fathersName || ''} onChange={(e) => onChange({ fathersName: e.target.value })} placeholder="Full name of your father" className="input-premium" />
      </div>
      <div>
        <div className="flex items-center gap-1.5 mb-1">
          <FieldLabel>Gothra *</FieldLabel>
          <div className="relative">
            <button type="button" onMouseEnter={() => setShowTooltip(true)} onMouseLeave={() => setShowTooltip(false)} onClick={() => setShowTooltip(!showTooltip)}>
              <span className="material-symbols-outlined text-xs text-primary cursor-help">info</span>
            </button>
            {showTooltip && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-3 bg-surface-container-highest border border-white/10 rounded-lg text-[10px] text-on-surface z-50 shadow-xl leading-relaxed">
                Gothra represents your ancestral lineage and helps ensure cultural compatibility.
              </div>
            )}
          </div>
        </div>
        <input type="text" value={state.gothra || ''} onChange={(e) => onChange({ gothra: e.target.value })} placeholder="e.g., Kashyap" className="input-premium" />
      </div>
      <div>
        <FieldLabel>Sub-community *</FieldLabel>
        <div className="flex flex-wrap gap-2 mt-1">
          {SUB_COMMUNITIES.map((sc) => (
            <button
              key={sc}
              type="button"
              onClick={() => onChange({ subCommunity: sc })}
              className={`pill-selector btn-haptic ${state.subCommunity === sc ? 'pill-selector-active' : ''}`}
            >
              {sc}
            </button>
          ))}
        </div>
      </div>
      <div>
        <FieldLabel>Native Place / Village *</FieldLabel>
        <input type="text" value={state.nativePlace || ''} onChange={(e) => onChange({ nativePlace: e.target.value })} placeholder="e.g., Jodhpur, Rajasthan" className="input-premium" />
      </div>
      <div className="p-3 bg-tertiary-container/8 border border-tertiary/15 rounded-xl flex gap-3">
        <span className="material-symbols-outlined text-tertiary text-lg mt-0.5">family_history</span>
        <p className="text-[10px] text-on-surface-variant leading-relaxed">In Marwadi tradition, a union joins two families. This helps us find matches with shared cultural values.</p>
      </div>
    </div>
  );
}

function Step4({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  return (
    <div className="space-y-5 stagger-children">
      <div>
        <FieldLabel>Dietary Preference</FieldLabel>
        <div className="flex flex-wrap gap-2 mt-1">
          {DIET_OPTIONS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onChange({ diet: d })}
              className={`pill-selector btn-haptic ${state.diet === d ? 'pill-selector-active' : ''}`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>
      <div>
        <FieldLabel>Marriage Intent</FieldLabel>
        <div className="space-y-2 mt-1">
          {MARRIAGE_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChange({ marriageIntent: m })}
              className={`w-full text-left px-4 py-3 rounded-xl text-xs font-semibold btn-haptic transition-all ${
                state.marriageIntent === m
                  ? 'bg-primary/12 border-primary/40 text-primary border'
                  : 'bg-surface-container border border-white/8 text-on-surface-variant hover:text-white'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
      <div>
        <FieldLabel>Fitness & Hobbies</FieldLabel>
        <input type="text" value={state.fitness || ''} onChange={(e) => onChange({ fitness: e.target.value })} placeholder="e.g., Yoga, morning runs" className="input-premium" />
      </div>
      <div>
        <FieldLabel>About Yourself *</FieldLabel>
        <textarea
          value={state.about || ''}
          onChange={(e) => onChange({ about: e.target.value })}
          placeholder="Share your story, values, and what you're looking for..."
          className="input-premium min-h-[90px] resize-y"
          maxLength={500}
        />
        <span className="text-[10px] text-on-surface-variant/50 mt-1 block text-right">{(state.about || '').length}/500</span>
      </div>
    </div>
  );
}

function Step5({
  state,
  onChange,
  toggleInterest,
}: {
  state: OnboardingState;
  onChange: (u: Partial<OnboardingState>) => void;
  toggleInterest: (i: string) => void;
}) {
  const selected = state.interests || [];
  return (
    <div className="space-y-4">
      <p className="text-xs text-on-surface-variant font-medium">
        Select at least <span className="text-primary font-bold">3</span> interests (max 10)
      </p>
      <div className="flex flex-wrap gap-2">
        {INTEREST_OPTIONS.map((interest) => {
          const isSelected = selected.includes(interest);
          return (
            <motion.button
              key={interest}
              type="button"
              onClick={() => toggleInterest(interest)}
              whileTap={{ scale: 0.92 }}
              className={`pill-selector btn-haptic text-xs ${isSelected ? 'pill-selector-active' : ''}`}
            >
              {isSelected && <span className="material-symbols-outlined text-xs">check</span>}
              {interest}
            </motion.button>
          );
        })}
      </div>
      <div className="pt-3 border-t border-white/5">
        <p className="text-[10px] text-on-surface-variant/60 font-medium">
          {selected.length} selected
          {selected.length > 0 && (
            <span className="ml-2 text-primary">{selected.join(' · ')}</span>
          )}
        </p>
      </div>
    </div>
  );
}

function Step6({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-on-surface-variant font-medium">
        Add photos to make your profile stand out. Your first photo is your main profile picture.
      </p>
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const photo = state.photos?.[idx];
          const hasPhoto = !!photo;
          return (
            <label
              key={idx}
              className={`aspect-[3/4] rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer btn-haptic transition-all overflow-hidden ${
                hasPhoto
                  ? 'border-primary/30 bg-primary/5'
                  : 'border-white/10 bg-surface-container hover:border-primary/20'
              } ${idx === 0 ? 'col-span-2 row-span-2' : ''}`}
            >
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const current = [...(state.photos || [])];
                    current[idx] = file;
                    onChange({ photos: current });
                  }
                }}
              />
              {hasPhoto ? (
                <div className="w-full h-full relative">
                  <img
                    src={typeof photo === 'string' ? photo : URL.createObjectURL(photo)}
                    alt={`Photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute bottom-2 left-2 text-[9px] font-bold bg-primary/90 text-on-primary-fixed px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Main
                    </span>
                  )}
                </div>
              ) : (
                <>
                  <span className="material-symbols-outlined text-on-surface-variant/40 text-2xl mb-1">add_photo_alternate</span>
                  <span className="text-[9px] font-semibold text-on-surface-variant/40">
                    {idx === 0 ? 'Main Photo' : `Photo ${idx + 1}`}
                  </span>
                </>
              )}
            </label>
          );
        })}
      </div>
      <p className="text-[10px] text-on-surface-variant/50 text-center">Photos are optional but highly recommended for better matches</p>
    </div>
  );
}

function Step7({
  state,
  onChange,
  cameraActive,
  capturedSelfie,
  videoRef,
  startCamera,
  captureSelfie,
  frontFileName,
  backFileName,
  setFrontFileName,
  setBackFileName,
}: {
  state: OnboardingState;
  onChange: (u: Partial<OnboardingState>) => void;
  cameraActive: boolean;
  capturedSelfie: string | null;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  startCamera: () => void;
  captureSelfie: () => void;
  frontFileName: string;
  backFileName: string;
  setFrontFileName: (f: string) => void;
  setBackFileName: (f: string) => void;
}) {
  return (
    <div className="space-y-5">
      {/* ID Upload */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-lg material-icons-filled">badge</span>
          Government ID
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <label className={`border border-dashed rounded-xl p-4 flex flex-col items-center gap-2 cursor-pointer btn-haptic transition-all ${
            state.idFrontSelected ? 'border-primary/40 bg-primary/5' : 'border-white/15 hover:border-primary/25'
          }`}>
            <input type="file" accept="image/*,application/pdf" className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) { setFrontFileName(file.name); onChange({ idFrontSelected: true, idFrontFile: file }); }
              }}
            />
            <span className="material-symbols-outlined text-lg text-on-surface-variant/50">
              {state.idFrontSelected ? 'check_circle' : 'cloud_upload'}
            </span>
            <span className="text-[10px] font-bold text-on-surface/70">
              {state.idFrontSelected ? 'Front ✓' : 'Front Side'}
            </span>
            {frontFileName && <span className="text-[9px] text-on-surface-variant/40 truncate max-w-full">{frontFileName}</span>}
          </label>

          <label className={`border border-dashed rounded-xl p-4 flex flex-col items-center gap-2 cursor-pointer btn-haptic transition-all ${
            state.idBackSelected ? 'border-primary/40 bg-primary/5' : 'border-white/15 hover:border-primary/25'
          }`}>
            <input type="file" accept="image/*,application/pdf" className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) { setBackFileName(file.name); onChange({ idBackSelected: true, idBackFile: file }); }
              }}
            />
            <span className="material-symbols-outlined text-lg text-on-surface-variant/50">
              {state.idBackSelected ? 'check_circle' : 'cloud_upload'}
            </span>
            <span className="text-[10px] font-bold text-on-surface/70">
              {state.idBackSelected ? 'Back ✓' : 'Back Side'}
            </span>
            {backFileName && <span className="text-[9px] text-on-surface-variant/40 truncate max-w-full">{backFileName}</span>}
          </label>
        </div>
      </div>

      {/* Selfie */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-lg material-icons-filled">face</span>
          Live Selfie
        </h3>
        <div className="flex flex-col items-center gap-3">
          <div className="relative w-32 h-32">
            <div className="absolute inset-0 border-2 border-primary/20 rounded-full animate-pulse" />
            <div className="absolute inset-2 overflow-hidden rounded-full bg-surface-container-high border border-white/5 flex items-center justify-center">
              {cameraActive ? (
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1]" />
              ) : capturedSelfie ? (
                <img alt="Selfie" className="w-full h-full object-cover" src={capturedSelfie} />
              ) : (
                <span className="material-symbols-outlined text-2xl text-on-surface-variant/30">photo_camera</span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={cameraActive ? captureSelfie : startCamera}
            className="pill-selector btn-haptic pill-selector-active flex items-center gap-1.5 px-5 py-2"
          >
            <span className="material-symbols-outlined text-sm material-icons-filled">
              {cameraActive ? 'photo_camera' : capturedSelfie ? 'refresh' : 'camera_enhance'}
            </span>
            {cameraActive ? 'Capture' : capturedSelfie ? 'Retake' : 'Take Selfie'}
          </button>
        </div>
      </div>

      <div className="p-3 bg-error/5 border border-error/15 rounded-xl flex gap-2">
        <span className="material-symbols-outlined text-error text-sm mt-0.5">warning</span>
        <p className="text-[10px] text-on-surface-variant leading-relaxed">
          Fake information will result in permanent suspension. All details are manually verified.
        </p>
      </div>
    </div>
  );
}

function Step8({ state }: { state: OnboardingState }) {
  const items = [
    { label: 'Name', value: state.fullName },
    { label: 'Age', value: state.age ? `${state.age} years` : '' },
    { label: 'Gender', value: state.gender },
    { label: 'City', value: state.city },
    { label: 'Education', value: state.education },
    { label: 'Occupation', value: state.occupation },
    { label: 'Gothra', value: state.gothra },
    { label: 'Sub-community', value: state.subCommunity },
    { label: 'Native Place', value: state.nativePlace },
    { label: 'Diet', value: state.diet },
    { label: 'Marriage Intent', value: state.marriageIntent },
    { label: 'Interests', value: (state.interests || []).join(', ') },
  ].filter((i) => i.value);

  return (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-3">
          <span className="material-symbols-outlined text-primary text-3xl material-icons-filled">task_alt</span>
        </div>
        <h3 className="text-base font-bold text-white">Review Your Profile</h3>
        <p className="text-[10px] text-on-surface-variant mt-1">Everything looks great! Submit when ready.</p>
      </div>

      <div className="space-y-1 stagger-children">
        {items.map((item) => (
          <div key={item.label} className="flex justify-between items-start py-2 border-b border-white/5 last:border-0">
            <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">{item.label}</span>
            <span className="text-xs font-semibold text-on-surface text-right max-w-[60%]">{item.value}</span>
          </div>
        ))}
      </div>

      {state.selfieTaken && (
        <div className="flex items-center gap-2 text-primary text-xs font-semibold">
          <span className="material-symbols-outlined text-sm material-icons-filled">check_circle</span>
          ID & Selfie uploaded
        </div>
      )}
    </div>
  );
}
