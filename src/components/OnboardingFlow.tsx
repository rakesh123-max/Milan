import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image, ActivityIndicator, KeyboardAvoidingView, Platform, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { OnboardingState } from '../types';
import { supabase } from '../supabase';
import { useTheme } from '../theme';

interface OnboardingFlowProps {
  state: OnboardingState;
  onChange: (updates: Partial<OnboardingState>) => void;
  onBack: () => void;
  onComplete: () => void;
}

const TOTAL_STEPS = 9;

const STEP_META = [
  { icon: 'document-text', title: 'Legal Agreement', subtitle: 'Consent and compliance terms' },
  { icon: 'person', title: 'Basic Identity', subtitle: 'Tell us about yourself' },
  { icon: 'location', title: 'Location & Career', subtitle: 'Where you are and what you do' },
  { icon: 'people', title: 'Community Heritage', subtitle: 'Your roots and lineage' },
  { icon: 'leaf', title: 'Lifestyle & Values', subtitle: 'How you live and what matters' },
  { icon: 'heart', title: 'Interests', subtitle: 'What makes you, you' },
  { icon: 'images', title: 'Your Photos', subtitle: 'Show your best self' },
  { icon: 'shield-checkmark', title: 'Verification', subtitle: 'Prove your identity' },
  { icon: 'checkmark-circle', title: 'Review & Submit', subtitle: 'Almost there!' },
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
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const [step, setStep] = useState(state.currentStep || 1);
  const [error, setError] = useState('');
  
  // Step 8 uploading
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');

  const triggerError = (msg: string) => {
    setError(msg);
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
      const nextStep = step + 1;
      setStep(nextStep);
      onChange({ currentStep: nextStep });
    }
  };

  const goBackStep = () => {
    if (step > 1) {
      const prevStep = step - 1;
      setStep(prevStep);
      onChange({ currentStep: prevStep });
    } else {
      onBack();
    }
  };

  const uploadLocalFile = async (uri: string, path: string) => {
    const res = await fetch(uri);
    const blob = await res.blob();
    const { error } = await supabase.storage.from('verification-documents').upload(path, blob, { contentType: blob.type || 'image/jpeg' });
    if (error) throw error;
    return supabase.storage.from('verification-documents').getPublicUrl(path).data.publicUrl;
  };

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
          frontUrl = await uploadLocalFile(state.idFrontFile as any, `${fUser.id}/front_id_${Date.now()}.jpg`);
        }

        if (state.idBackFile) {
          setUploadStatus('Uploading ID (Back)...');
          backUrl = await uploadLocalFile(state.idBackFile as any, `${fUser.id}/back_id_${Date.now()}.jpg`);
        }

        if (state.selfieImage) {
          setUploadStatus('Processing selfie...');
          selfieUrl = await uploadLocalFile(state.selfieImage, `${fUser.id}/selfie_${Date.now()}.jpg`);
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
            const photoUri = state.photos[i] as any;
            if (photoUri) {
              const url = await uploadLocalFile(photoUri, `${fUser.id}/photo_${Date.now()}_${i}.jpg`);
              if (profileImageUrl === '' || i === 0) profileImageUrl = url;
              additionalImages.push(url);
            }
          }
        }
      } catch (uploadError) {
        console.warn('Profile image upload failed. Proceeding without images.', uploadError);
      }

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

  const meta = STEP_META[step - 1];

  if (uploading) {
    return (
      <View style={s.uploadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={s.uploadingTitle}>Setting Up Your Profile</Text>
        <Text style={s.uploadingStatus}>{uploadStatus}</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={s.container}
    >
      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent}>
        
        {/* Progress Header */}
        <View style={s.header}>
          <View style={s.headerTop}>
            <TouchableOpacity onPress={goBackStep} style={s.backBtn}>
              <Ionicons name="arrow-back" size={20} color={colors.onSurfaceVariant} />
              <Text style={s.backText}>{step === 1 ? 'Exit' : 'Back'}</Text>
            </TouchableOpacity>
            <Text style={s.progressText}>{step} / {TOTAL_STEPS}</Text>
          </View>

          <View style={s.progressBar}>
            <View style={[s.progressFill, { width: `${(step / TOTAL_STEPS) * 100}%` }]} />
          </View>

          <View style={s.stepMeta}>
            <View style={s.stepIconBox}>
              <Ionicons name={meta.icon as any} size={24} color={colors.primary} />
            </View>
            <View style={s.stepMetaTexts}>
              <Text style={s.stepTitle}>{meta.title}</Text>
              <Text style={s.stepSubtitle}>{meta.subtitle}</Text>
            </View>
          </View>
        </View>

        {error ? (
          <View style={s.errorBox}>
            <Text style={s.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={s.card}>
          {step === 1 && <StepConsent state={state} onChange={onChange} />}
          {step === 2 && <Step1 state={state} onChange={onChange} />}
          {step === 3 && <Step2 state={state} onChange={onChange} />}
          {step === 4 && <Step3 state={state} onChange={onChange} />}
          {step === 5 && <Step4 state={state} onChange={onChange} />}
          {step === 6 && <Step5 state={state} onChange={onChange} toggleInterest={toggleInterest} />}
          {step === 7 && <Step6 state={state} onChange={onChange} />}
          {step === 8 && <Step7 state={state} onChange={onChange} />}
          {step === 9 && <Step8 state={state} />}
        </View>

        <View style={s.footer}>
          {step < TOTAL_STEPS ? (
            <TouchableOpacity onPress={goNext} style={s.primaryBtn}>
              <Text style={s.primaryBtnText}>Continue</Text>
              <Ionicons name="arrow-forward" size={20} color={colors.white} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={handleFinalSubmit} style={s.primaryBtn}>
              <Ionicons name="shield-checkmark" size={20} color={colors.white} style={{ marginRight: 8 }} />
              <Text style={s.primaryBtnText}>Submit for Verification</Text>
            </TouchableOpacity>
          )}
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  return <Text style={s.fieldLabel}>{children}</Text>;
}

function StepConsent({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const toggleConsent = (field: keyof OnboardingState) => {
    onChange({ [field]: !state[field] });
  };

  return (
    <View>
      <TouchableOpacity onPress={() => toggleConsent('privacyAccepted')} style={s.consentRow}>
        <Ionicons name={state.privacyAccepted ? "checkbox" : "square-outline"} size={24} color={state.privacyAccepted ? colors.primary : colors.onSurfaceVariant} />
        <View style={s.consentTexts}>
          <Text style={s.consentTitle}>I accept the Privacy Policy</Text>
          <Text style={s.consentSub}>Governs how we collect and store your data.</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => toggleConsent('termsAccepted')} style={s.consentRow}>
        <Ionicons name={state.termsAccepted ? "checkbox" : "square-outline"} size={24} color={state.termsAccepted ? colors.primary : colors.onSurfaceVariant} />
        <View style={s.consentTexts}>
          <Text style={s.consentTitle}>I accept the Terms of Service</Text>
          <Text style={s.consentSub}>Enforces 18+ limit and bans harassment.</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => toggleConsent('verificationAcknowledged')} style={s.consentRow}>
        <Ionicons name={state.verificationAcknowledged ? "checkbox" : "square-outline"} size={24} color={state.verificationAcknowledged ? colors.primary : colors.onSurfaceVariant} />
        <View style={s.consentTexts}>
          <Text style={s.consentTitle}>I acknowledge identity verification</Text>
          <Text style={s.consentSub}>I agree my uploaded ID and selfie will be reviewed.</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

function Step1({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  return (
    <View>
      <View style={s.fieldGroup}>
        <FieldLabel>Full Name *</FieldLabel>
        <TextInput value={state.fullName || ''} onChangeText={(t) => onChange({ fullName: t })} placeholder="Your first and last name" placeholderTextColor={colors.onSurfaceVariant} style={s.input} />
      </View>
      <View style={s.fieldGroup}>
        <FieldLabel>Age *</FieldLabel>
        <TextInput value={state.age ? state.age.toString() : ''} onChangeText={(t) => onChange({ age: parseInt(t) || 0 })} placeholder="e.g., 25" keyboardType="numeric" placeholderTextColor={colors.onSurfaceVariant} style={s.input} />
      </View>
      <View style={s.fieldGroup}>
        <FieldLabel>Gender *</FieldLabel>
        <View style={s.chipRow}>
          {(['Male', 'Female', 'Other'] as const).map((g) => (
            <TouchableOpacity key={g} onPress={() => onChange({ gender: g as "Male" | "Female" | "Other" })} style={[s.chip, state.gender === g ? s.chipActive : s.chipInactive]}>
              <Text style={[s.chipText, state.gender === g && s.chipTextActive]}>{g}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <View style={s.fieldGroup}>
        <FieldLabel>Height</FieldLabel>
        <TextInput value={state.height || ''} onChangeText={(t) => onChange({ height: t })} placeholder="e.g., 5'8&quot;" placeholderTextColor={colors.onSurfaceVariant} style={s.input} />
      </View>
    </View>
  );
}

function Step2({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  return (
    <View>
      <View style={s.fieldGroup}><FieldLabel>Current City *</FieldLabel><TextInput value={state.city || ''} onChangeText={(t) => onChange({ city: t })} placeholder="e.g., Mumbai" placeholderTextColor={colors.onSurfaceVariant} style={s.input} /></View>
      <View style={s.fieldGroup}><FieldLabel>Education *</FieldLabel><TextInput value={state.education || ''} onChangeText={(t) => onChange({ education: t })} placeholder="e.g., MBA" placeholderTextColor={colors.onSurfaceVariant} style={s.input} /></View>
      <View style={s.fieldGroup}><FieldLabel>Occupation *</FieldLabel><TextInput value={state.occupation || ''} onChangeText={(t) => onChange({ occupation: t })} placeholder="e.g., Software Architect" placeholderTextColor={colors.onSurfaceVariant} style={s.input} /></View>
      <View style={s.fieldGroup}><FieldLabel>Phone Number</FieldLabel><TextInput value={state.phoneNumber || ''} onChangeText={(t) => onChange({ phoneNumber: t })} keyboardType="phone-pad" placeholder="+91 XXXXX XXXXX" placeholderTextColor={colors.onSurfaceVariant} style={s.input} /></View>
      <View style={s.fieldGroup}><FieldLabel>Annual Income</FieldLabel><TextInput value={state.income || ''} onChangeText={(t) => onChange({ income: t })} placeholder="e.g., ₹25 LPA" placeholderTextColor={colors.onSurfaceVariant} style={s.input} /></View>
    </View>
  );
}

function Step3({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  return (
    <View>
      <View style={s.fieldGroup}><FieldLabel>Father's Name *</FieldLabel><TextInput value={state.fathersName || ''} onChangeText={(t) => onChange({ fathersName: t })} placeholderTextColor={colors.onSurfaceVariant} style={s.input} /></View>
      <View style={s.fieldGroup}><FieldLabel>Gothra *</FieldLabel><TextInput value={state.gothra || ''} onChangeText={(t) => onChange({ gothra: t })} placeholderTextColor={colors.onSurfaceVariant} style={s.input} /></View>
      <View style={s.fieldGroup}>
        <FieldLabel>Sub-community *</FieldLabel>
        <View style={s.chipRowWrap}>
          {SUB_COMMUNITIES.map((sc) => (
            <TouchableOpacity key={sc} onPress={() => onChange({ subCommunity: sc })} style={[s.chipWrap, state.subCommunity === sc ? s.chipActive : s.chipInactive]}>
              <Text style={[s.chipText, state.subCommunity === sc && s.chipTextActive]}>{sc}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <View style={s.fieldGroup}><FieldLabel>Native Place / Village *</FieldLabel><TextInput value={state.nativePlace || ''} onChangeText={(t) => onChange({ nativePlace: t })} placeholderTextColor={colors.onSurfaceVariant} style={s.input} /></View>
    </View>
  );
}

function Step4({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  return (
    <View>
      <View style={s.fieldGroup}>
        <FieldLabel>Dietary Preference</FieldLabel>
        <View style={s.chipRowWrap}>
          {DIET_OPTIONS.map((d) => (
            <TouchableOpacity key={d} onPress={() => onChange({ diet: d })} style={[s.chipWrap, state.diet === d ? s.chipActive : s.chipInactive]}>
              <Text style={[s.chipText, state.diet === d && s.chipTextActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <View style={s.fieldGroup}>
        <FieldLabel>Marriage Intent</FieldLabel>
        <View style={{ gap: 8 }}>
          {MARRIAGE_OPTIONS.map((m) => (
            <TouchableOpacity key={m} onPress={() => onChange({ marriageIntent: m })} style={[s.chipVertical, state.marriageIntent === m ? s.chipActive : s.chipInactive]}>
              <Text style={[s.chipText, state.marriageIntent === m && s.chipTextActive]}>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <View style={s.fieldGroup}><FieldLabel>Fitness & Hobbies</FieldLabel><TextInput value={state.fitness || ''} onChangeText={(t) => onChange({ fitness: t })} placeholderTextColor={colors.onSurfaceVariant} style={s.input} /></View>
      <View style={s.fieldGroup}>
        <FieldLabel>About Yourself *</FieldLabel>
        <TextInput 
          value={state.about || ''} 
          onChangeText={(t) => onChange({ about: t })} 
          multiline 
          numberOfLines={4} 
          placeholderTextColor={colors.onSurfaceVariant} 
          style={[s.input, { height: 96, textAlignVertical: 'top' }]} 
        />
      </View>
    </View>
  );
}

function Step5({ state, onChange, toggleInterest }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void; toggleInterest: (i: string) => void }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const selected = state.interests || [];
  return (
    <View>
      <Text style={s.helpText}>Select at least <Text style={{ color: colors.primary, fontWeight: '700' }}>3</Text> interests (max 10)</Text>
      <View style={s.chipRowWrap}>
        {INTEREST_OPTIONS.map((interest) => {
          const isSelected = selected.includes(interest);
          return (
            <TouchableOpacity key={interest} onPress={() => toggleInterest(interest)} style={[s.interestChip, isSelected ? s.chipActive : s.chipInactive]}>
              {isSelected && <Ionicons name="checkmark" size={14} color={colors.primary} style={{ marginRight: 4 }} />}
              <Text style={[s.chipText, isSelected && s.chipTextActive]}>{interest}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function Step6({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const pickImage = async (index: number) => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });
    if (!result.canceled) {
      const current = [...(state.photos || [])];
      current[index] = result.assets[0].uri as any;
      onChange({ photos: current });
    }
  };

  return (
    <View>
      <Text style={s.helpText}>Add photos. The first photo is your main profile picture.</Text>
      <View style={s.photoGrid}>
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const photo = state.photos?.[idx];
          const hasPhoto = !!photo;
          return (
            <TouchableOpacity key={idx} onPress={() => pickImage(idx)} style={[s.photoBox, hasPhoto ? s.photoBoxHasData : s.photoBoxEmpty]}>
              {hasPhoto ? (
                <Image source={{ uri: typeof photo === 'string' ? photo : (photo as any).uri }} style={StyleSheet.absoluteFillObject} />
              ) : (
                <Ionicons name="add" size={24} color={colors.onSurfaceVariant} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function Step7({ state, onChange }: { state: OnboardingState; onChange: (u: Partial<OnboardingState>) => void }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const pickId = async (side: 'front' | 'back') => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!result.canceled) {
      if (side === 'front') {
        onChange({ idFrontSelected: true, idFrontFile: result.assets[0].uri as any });
      } else {
        onChange({ idBackSelected: true, idBackFile: result.assets[0].uri as any });
      }
    }
  };

  const takeSelfie = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Camera permission is required!");
      return;
    }
    let result = await ImagePicker.launchCameraAsync({
      cameraType: ImagePicker.CameraType.front,
      quality: 0.8,
    });
    if (!result.canceled) {
      onChange({ selfieTaken: true, selfieImage: result.assets[0].uri });
    }
  };

  return (
    <View>
      <View style={{ marginBottom: 24 }}>
        <Text style={s.sectionTitle}>Government ID</Text>
        <View style={s.idRow}>
          <TouchableOpacity onPress={() => pickId('front')} style={[s.idBox, state.idFrontSelected ? s.idBoxActive : s.idBoxInactive]}>
            <Ionicons name={state.idFrontSelected ? "checkmark-circle" : "cloud-upload"} size={24} color={state.idFrontSelected ? colors.primary : colors.onSurfaceVariant} />
            <Text style={s.idBoxText}>{state.idFrontSelected ? 'Front ✓' : 'Front Side'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => pickId('back')} style={[s.idBox, state.idBackSelected ? s.idBoxActive : s.idBoxInactive]}>
            <Ionicons name={state.idBackSelected ? "checkmark-circle" : "cloud-upload"} size={24} color={state.idBackSelected ? colors.primary : colors.onSurfaceVariant} />
            <Text style={s.idBoxText}>{state.idBackSelected ? 'Back ✓' : 'Back Side'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View>
        <Text style={s.sectionTitle}>Live Selfie</Text>
        <View style={s.selfieWrap}>
          <View style={s.selfieCircle}>
            {state.selfieImage ? (
              <Image source={{ uri: state.selfieImage }} style={StyleSheet.absoluteFillObject} />
            ) : (
              <Ionicons name="camera" size={40} color={colors.onSurfaceVariant} />
            )}
          </View>
          <TouchableOpacity onPress={takeSelfie} style={s.selfieBtn}>
            <Text style={s.selfieBtnText}>{state.selfieImage ? 'Retake Selfie' : 'Take Selfie'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function Step8({ state }: { state: OnboardingState }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  return (
    <View style={s.doneWrap}>
      <View style={s.doneIconBox}>
        <Ionicons name="checkmark-done" size={32} color={colors.primary} />
      </View>
      <Text style={s.doneTitle}>Review Complete</Text>
      <Text style={s.doneSub}>Your profile is ready to be submitted for administrative verification.</Text>
    </View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  uploadingContainer: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' },
  uploadingTitle: { color: colors.white, fontWeight: '700', marginTop: 16, fontSize: 18 },
  uploadingStatus: { color: colors.primary, fontWeight: '500', marginTop: 8 },
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 100 },
  header: { marginBottom: 24 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  backBtn: { flexDirection: 'row', alignItems: 'center' },
  backText: { color: colors.onSurfaceVariant, marginLeft: 4, fontWeight: '600' },
  progressText: { fontSize: 12, fontWeight: '700', color: colors.onSurfaceVariant },
  progressBar: { height: 8, width: '100%', backgroundColor: colors.surfaceContainer, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 4 },
  stepMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 24 },
  stepIconBox: { width: 48, height: 48, borderRadius: 12, backgroundColor: colors.primaryContainer, alignItems: 'center', justifyContent: 'center' },
  stepMetaTexts: { marginLeft: 16, flex: 1 },
  stepTitle: { fontSize: 20, fontWeight: '700', color: colors.white },
  stepSubtitle: { fontSize: 12, color: colors.onSurfaceVariant, marginTop: 4 },
  errorBox: { marginBottom: 16, backgroundColor: 'rgba(255,100,100,0.1)', borderWidth: 1, borderColor: 'rgba(255,100,100,0.2)', borderRadius: 12, padding: 12 },
  errorText: { color: colors.error, fontSize: 12, fontWeight: '600' },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 24, borderWidth: 1, borderColor: colors.borderLight },
  footer: { marginTop: 32, marginBottom: 16 },
  primaryBtn: { backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 12 },
  primaryBtnText: { color: colors.white, fontWeight: '700', fontSize: 16, marginRight: 8 },
  fieldLabel: { fontSize: 10, fontWeight: '700', color: colors.onSurfaceVariant, textTransform: 'uppercase', marginBottom: 8 },
  fieldGroup: { marginBottom: 16 },
  input: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.borderLight, color: colors.white, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, fontSize: 14 },
  consentRow: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: colors.background, borderRadius: 12, borderWidth: 1, borderColor: colors.borderLight, marginBottom: 16 },
  consentTexts: { marginLeft: 12, flex: 1 },
  consentTitle: { color: colors.white, fontWeight: '600' },
  consentSub: { fontSize: 10, color: colors.onSurfaceVariant, marginTop: 4 },
  chipRow: { flexDirection: 'row', gap: 8 },
  chipRowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1 },
  chipWrap: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999, borderWidth: 1 },
  chipVertical: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1 },
  chipActive: { backgroundColor: colors.primaryContainer, borderColor: colors.primary },
  chipInactive: { backgroundColor: colors.background, borderColor: colors.borderLight },
  chipText: { fontWeight: '600', color: colors.onSurfaceVariant },
  chipTextActive: { color: colors.primary },
  interestChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999, borderWidth: 1 },
  helpText: { fontSize: 12, color: colors.onSurfaceVariant, marginBottom: 16 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  photoBox: { width: '30%', aspectRatio: 3/4, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', marginBottom: 16, overflow: 'hidden' },
  photoBoxHasData: { borderColor: 'rgba(255,126,95,0.4)', borderStyle: 'solid' },
  photoBoxEmpty: { borderColor: 'rgba(0,0,0,0.2)', backgroundColor: colors.background },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.white, marginBottom: 12 },
  idRow: { flexDirection: 'row', gap: 16 },
  idBox: { flex: 1, padding: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderRadius: 12 },
  idBoxActive: { borderColor: 'rgba(255,126,95,0.5)', backgroundColor: colors.primaryContainer },
  idBoxInactive: { borderColor: 'rgba(0,0,0,0.2)', backgroundColor: colors.background },
  idBoxText: { fontSize: 12, fontWeight: '700', color: colors.onSurface, marginTop: 8 },
  selfieWrap: { alignItems: 'center' },
  selfieCircle: { width: 128, height: 128, borderRadius: 64, borderWidth: 2, borderColor: 'rgba(255,126,95,0.2)', backgroundColor: colors.background, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  selfieBtn: { backgroundColor: colors.primaryContainer, borderWidth: 1, borderColor: colors.primary, paddingHorizontal: 24, paddingVertical: 8, borderRadius: 9999 },
  selfieBtnText: { color: colors.primary, fontWeight: '700' },
  doneWrap: { alignItems: 'center', paddingVertical: 24 },
  doneIconBox: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primaryContainer, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  doneTitle: { fontSize: 20, fontWeight: '700', color: colors.white, marginBottom: 8 },
  doneSub: { fontSize: 12, color: colors.onSurfaceVariant, textAlign: 'center', marginBottom: 24 },
});
