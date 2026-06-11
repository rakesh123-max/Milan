import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image, ActivityIndicator, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAppStore } from '../store';
import { useTheme } from '../theme';
import { supabase } from '../supabase';
import { trackFeedbackSubmitted } from '../analytics';

const FEEDBACK_TYPES = [
  { id: 'bug_report', label: 'Bug Report', icon: 'bug', color: '#FF6464' },
  { id: 'feature_request', label: 'Feature Request', icon: 'bulb', color: '#FBBF24' },
  { id: 'general_feedback', label: 'General Feedback', icon: 'chatbubble-ellipses', color: '#60A5FA' },
  { id: 'account_issue', label: 'Account Issue', icon: 'person-circle', color: '#A78BFA' },
  { id: 'payment_issue', label: 'Payment Issue', icon: 'card', color: '#34D399' },
];

export default function FeedbackView() {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const store = useAppStore();

  const [feedbackType, setFeedbackType] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [screenshotUri, setScreenshotUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const pickScreenshot = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!result.canceled) {
      setScreenshotUri(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!feedbackType) { store.triggerToast('Please select a feedback type.'); return; }
    if (!title.trim()) { store.triggerToast('Please enter a title.'); return; }
    if (!description.trim()) { store.triggerToast('Please enter a description.'); return; }

    const sUser = store.supabaseUser;
    if (!sUser) { store.triggerToast('You must be logged in.'); return; }

    setSubmitting(true);

    try {
      let screenshotUrl: string | null = null;

      // Upload screenshot if provided
      if (screenshotUri) {
        try {
          const res = await fetch(screenshotUri);
          const blob = await res.blob();
          const path = `${sUser.id}/feedback_${Date.now()}.jpg`;
          const { error: uploadError } = await supabase.storage
            .from('verification-documents')
            .upload(path, blob, { contentType: blob.type || 'image/jpeg' });
          if (!uploadError) {
            screenshotUrl = supabase.storage.from('verification-documents').getPublicUrl(path).data.publicUrl;
          }
        } catch (e) {
          console.warn('Screenshot upload failed:', e);
        }
      }

      const { error } = await supabase.from('feedback').insert({
        user_id: sUser.id,
        feedback_type: feedbackType,
        title: title.trim(),
        description: description.trim(),
        screenshot_url: screenshotUrl,
        status: 'open',
      });

      if (error) throw error;

      trackFeedbackSubmitted(feedbackType);
      setSubmitted(true);
    } catch (err: any) {
      console.error('Feedback submission error:', err);
      store.triggerToast('Failed to submit feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Success state
  if (submitted) {
    return (
      <View style={s.container}>
        <View style={s.successWrap}>
          <View style={s.successIconBox}>
            <Ionicons name="checkmark-done" size={40} color={colors.primary} />
          </View>
          <Text style={s.successTitle}>Thank You!</Text>
          <Text style={s.successSub}>
            Thank you for your feedback. Our team will review it.
          </Text>
          <TouchableOpacity onPress={() => store.setActiveView('settings')} style={s.successBtn}>
            <Ionicons name="arrow-back" size={18} color={colors.white} style={{ marginRight: 8 }} />
            <Text style={s.successBtnText}>Back to Settings</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => store.setActiveView('settings')} style={s.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.onSurfaceVariant} />
          <Text style={s.backText}>Settings</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={s.titleWrap}>
          <View style={s.titleIconBox}>
            <Ionicons name="chatbubble-ellipses" size={24} color={colors.primary} />
          </View>
          <Text style={s.titleText}>Send Feedback</Text>
          <Text style={s.subtitleText}>Help us improve Milan with your feedback</Text>
        </View>

        {/* Feedback Type Selection */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>FEEDBACK TYPE *</Text>
          <View style={s.typeGrid}>
            {FEEDBACK_TYPES.map((type) => {
              const isSelected = feedbackType === type.id;
              return (
                <TouchableOpacity
                  key={type.id}
                  onPress={() => setFeedbackType(type.id)}
                  style={[
                    s.typeCard,
                    isSelected && { borderColor: type.color, backgroundColor: `${type.color}15` },
                  ]}
                >
                  <View style={[s.typeIconBox, { backgroundColor: `${type.color}20` }]}>
                    <Ionicons name={type.icon as any} size={20} color={type.color} />
                  </View>
                  <Text style={[s.typeLabel, isSelected && { color: type.color }]}>{type.label}</Text>
                  {isSelected && (
                    <View style={[s.typeCheck, { backgroundColor: type.color }]}>
                      <Ionicons name="checkmark" size={12} color={colors.white} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Title */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>TITLE *</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Brief summary of your feedback"
            placeholderTextColor={colors.onSurfaceVariant}
            style={s.input}
            maxLength={100}
          />
        </View>

        {/* Description */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>DESCRIPTION *</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Provide details about your feedback..."
            placeholderTextColor={colors.onSurfaceVariant}
            style={[s.input, s.textArea]}
            multiline
            numberOfLines={5}
            maxLength={1000}
            textAlignVertical="top"
          />
          <Text style={s.charCount}>{description.length}/1000</Text>
        </View>

        {/* Screenshot */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>SCREENSHOT (OPTIONAL)</Text>
          {screenshotUri ? (
            <View style={s.screenshotPreview}>
              <Image source={{ uri: screenshotUri }} style={s.screenshotImg} resizeMode="cover" />
              <TouchableOpacity onPress={() => setScreenshotUri(null)} style={s.removeScreenshotBtn}>
                <Ionicons name="close-circle" size={24} color={colors.error} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity onPress={pickScreenshot} style={s.uploadBox}>
              <Ionicons name="cloud-upload" size={28} color={colors.onSurfaceVariant} />
              <Text style={s.uploadText}>Tap to attach a screenshot</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Submit */}
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={submitting}
          style={[s.submitBtn, submitting && { opacity: 0.5 }]}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Ionicons name="send" size={18} color={colors.white} style={{ marginRight: 8 }} />
              <Text style={s.submitBtnText}>Submit Feedback</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  backBtn: { flexDirection: 'row', alignItems: 'center' },
  backText: { color: colors.onSurfaceVariant, marginLeft: 4, fontWeight: '600' },
  scrollContent: { padding: 20, paddingBottom: 100 },
  titleWrap: { alignItems: 'center', marginBottom: 32 },
  titleIconBox: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.primaryContainer, borderWidth: 1, borderColor: 'rgba(255,126,95,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  titleText: { fontSize: 24, fontWeight: '900', color: colors.white, marginBottom: 8 },
  subtitleText: { fontSize: 13, color: colors.onSurfaceVariant, fontWeight: '500' },
  section: { marginBottom: 24 },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: colors.onSurfaceVariant, letterSpacing: 1, marginBottom: 10, textTransform: 'uppercase' },
  typeGrid: { gap: 10 },
  typeCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: colors.borderLight, backgroundColor: colors.surface },
  typeIconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  typeLabel: { fontSize: 14, fontWeight: '600', color: colors.white, flex: 1 },
  typeCheck: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderLight, color: colors.white, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 12, fontSize: 14 },
  textArea: { height: 120, textAlignVertical: 'top', paddingTop: 14 },
  charCount: { fontSize: 10, color: colors.onSurfaceVariant, textAlign: 'right', marginTop: 6, fontWeight: '600' },
  uploadBox: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.borderLight, borderRadius: 14, padding: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  uploadText: { fontSize: 12, color: colors.onSurfaceVariant, fontWeight: '600', marginTop: 8 },
  screenshotPreview: { position: 'relative', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderLight },
  screenshotImg: { width: '100%', height: 200, borderRadius: 14 },
  removeScreenshotBtn: { position: 'absolute', top: 8, right: 8, backgroundColor: colors.surface, borderRadius: 14 },
  submitBtn: { backgroundColor: colors.primary, paddingVertical: 16, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  submitBtnText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  // Success state
  successWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  successIconBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primaryContainer, borderWidth: 2, borderColor: 'rgba(255,126,95,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  successTitle: { fontSize: 28, fontWeight: '900', color: colors.white, marginBottom: 12 },
  successSub: { fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 22, fontWeight: '500', marginBottom: 32 },
  successBtn: { backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 28, borderRadius: 14 },
  successBtnText: { color: colors.white, fontWeight: '700', fontSize: 14 },
});
