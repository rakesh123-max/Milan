import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal, TextInput, KeyboardAvoidingView, Platform, Dimensions, StyleSheet, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../supabase';
import { UserProfile } from '../types';
import { useAppStore } from '../store';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { useTranslation } from 'react-i18next';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface ProfileDetailViewProps {
  profile: UserProfile;
  onBack: () => void;
  onLike?: (p: UserProfile) => Promise<boolean> | void;
  onDislike?: (p: UserProfile) => Promise<boolean> | void;
  isViewOnly?: boolean;
}

export default function ProfileDetailView({ profile, onBack, onLike, onDislike, isViewOnly }: ProfileDetailViewProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const store = useAppStore();
  const [currentPhotoIdx, setCurrentPhotoIdx] = useState(0);
  const [showEditModal, setShowEditModal] = useState(false);
  const photos = profile.photos && profile.photos.length > 0 ? profile.photos : [profile.imageUrl];

  const handlePhotoTap = (e: any) => {
    const isRightHalf = e.nativeEvent.locationX > SCREEN_WIDTH / 2;
    if (isRightHalf) { if (currentPhotoIdx < photos.length - 1) setCurrentPhotoIdx(p => p + 1); }
    else { if (currentPhotoIdx > 0) setCurrentPhotoIdx(p => p - 1); }
  };

  return (
    <View style={s.container}>
      {/* Sticky Header */}
      <View style={s.stickyHeader}>
        {!isViewOnly ? (
          <TouchableOpacity onPress={onBack} style={s.backBtn}>
            <Ionicons name="arrow-down" size={24} color={colors.black} />
          </TouchableOpacity>
        ) : <View />}
        {isViewOnly && (
          <TouchableOpacity onPress={() => setShowEditModal(true)} style={s.editBtn}>
            <Ionicons name="pencil" size={16} color={colors.primary} />
            <Text style={s.editBtnText}>{t('profile.editBtn', 'EDIT')}</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} bounces={false} showsVerticalScrollIndicator={false}>

        {/* Hero Image Carousel */}
        <View style={s.heroWrap}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(e) => {
              const x = e.nativeEvent.contentOffset.x;
              const idx = Math.round(x / SCREEN_WIDTH);
              if (idx !== currentPhotoIdx && idx >= 0 && idx < photos.length) {
                setCurrentPhotoIdx(idx);
              }
            }}
            scrollEventThrottle={16}
          >
            {photos.map((uri: string, idx: number) => (
              <Image key={idx} source={{ uri }} style={{ width: SCREEN_WIDTH, height: '100%' }} contentFit="cover" transition={200} cachePolicy="memory-disk" />
            ))}
          </ScrollView>

          {photos.length > 1 && (
            <View style={s.dotRow}>
              {photos.map((_, idx) => (
                <View key={idx} style={[s.dot, idx === currentPhotoIdx ? s.dotActive : s.dotInactive]} />
              ))}
            </View>
          )}
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={s.heroGradient} pointerEvents="none" />
        </View>

        {/* Profile Content */}
        <View style={s.profileContent}>
          <View style={s.headerBlock}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={s.profileName}>{profile.name}</Text>
                {profile.isVerified && <Ionicons name="checkmark-circle" size={20} color={colors.primary} style={{ marginLeft: 4 }} />}
              </View>
              {profile.premiumPlanType && profile.premiumPlanType !== 'free' && (
                <View style={{ backgroundColor: 'rgba(255, 215, 0, 0.2)', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, marginTop: 4, marginBottom: 4, borderWidth: 1, borderColor: '#FFD700', flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="star" size={10} color="#FFD700" />
                  <Text style={{ fontSize: 9, fontWeight: '800', color: '#FFD700', marginLeft: 4, letterSpacing: 1 }}>
                    {profile.premiumPlanType.toUpperCase()}
                  </Text>
                </View>
              )}
              <Text style={s.profileMeta}>{[profile.age, profile.city].filter(Boolean).join(' • ')}</Text>
            </View>
            {!isViewOnly && (
              <View style={s.compatRing}>
                <Text style={s.compatPct}>{profile.compatibilityPct}%</Text>
                <Text style={s.compatLabel}>{t('profile.matchLabel', 'MATCH')}</Text>
              </View>
            )}
          </View>

          {/* Tags */}
          <View style={s.tagRow}>
            <View style={s.tag}><Ionicons name="briefcase" size={12} color={colors.primary} /><Text style={s.tagText}>{profile.occupation}</Text></View>
            <View style={s.tag}><Ionicons name="school" size={12} color={colors.primary} /><Text style={[s.tagText, { maxWidth: 150 }]} numberOfLines={1}>{profile.education}</Text></View>
            <View style={s.tag}><Ionicons name="resize" size={12} color={colors.primary} /><Text style={s.tagText}>{profile.height}</Text></View>
          </View>

          {/* About */}
          <ProfileSection title={t('profile.sections.about', 'About Me')} icon="person">
            <Text style={s.aboutText}>{profile.about}</Text>
          </ProfileSection>

          {/* Heritage */}
          <ProfileSection title={t('profile.sections.heritage', 'Marwadi Heritage')} icon="book">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              <View style={s.detailHalf}><Text style={s.detailLabel}>{t('profile.labels.subCommunity', 'SUB-COMMUNITY')}</Text><Text style={s.detailValue}>{profile.subCommunity}</Text></View>
              <View style={s.detailHalf}><Text style={s.detailLabel}>{t('profile.labels.gothra', 'GOTHRA')}</Text><Text style={s.detailValue}>{profile.gothra}</Text></View>
              <View style={{ width: '100%' }}><Text style={s.detailLabel}>{t('profile.labels.nativePlace', 'NATIVE PLACE')}</Text><Text style={s.detailValue}>{profile.nativePlace}</Text></View>
            </View>
          </ProfileSection>

          {/* Family */}
          {(!profile.hideFamilyBackground || isViewOnly) && (
            <ProfileSection 
              title={t('profile.sections.family', 'Family Background')} 
              icon="people"
              rightElement={isViewOnly && profile.hideFamilyBackground ? <Ionicons name="eye-off" size={18} color={colors.onSurfaceVariant} /> : null}
            >
              <View><Text style={s.detailLabel}>{t('profile.labels.father', 'FATHER')}</Text><Text style={s.detailValue}>{profile.familyFather || 'Not provided'}</Text></View>
            </ProfileSection>
          )}

          {/* Lifestyle */}
          <ProfileSection title={t('profile.sections.lifestyle', 'Lifestyle & Intent')} icon="leaf">
            <View style={{ marginBottom: 16 }}><Text style={s.detailLabel}>{t('profile.labels.diet', 'DIET')}</Text><Text style={s.detailValue}>{profile.diet}</Text></View>
            {profile.fitness ? <View style={{ marginBottom: 16 }}><Text style={s.detailLabel}>{t('profile.labels.fitness', 'FITNESS')}</Text><Text style={s.detailValue}>{profile.fitness}</Text></View> : null}
            <View><Text style={s.detailLabel}>{t('profile.labels.intent', 'INTENT')}</Text><Text style={s.detailValue}>{profile.marriageIntent}</Text></View>
          </ProfileSection>

          {/* Interests */}
          {profile.interests && profile.interests.length > 0 && (
            <View style={{ paddingTop: 24 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <Ionicons name="heart" size={16} color={colors.primary} />
                <Text style={[s.sectionTitle, { marginLeft: 8 }]}>{t('profile.sections.interests', 'INTERESTS')}</Text>
              </View>
              <View style={s.interestRow}>
                {profile.interests.map(i => (
                  <View key={i} style={s.interestChip}><Text style={s.interestText}>{i}</Text></View>
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom Actions */}
      {!isViewOnly && onLike && onDislike && (
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)', 'rgba(0,0,0,1)']} style={s.bottomActions}>
          <TouchableOpacity onPress={() => { onDislike(profile); onBack(); }} style={s.bottomBtnDislike}>
            <Ionicons name="close" size={32} color={colors.error} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { onLike(profile); onBack(); }} style={s.bottomBtnLike}>
            <Ionicons name="heart" size={32} color={colors.white} />
          </TouchableOpacity>
        </LinearGradient>
      )}

      {/* Edit Modal */}
      <Modal visible={showEditModal && !!isViewOnly} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.editModalOverlay}>
          <View style={s.editModalContent}>
            <View style={{ padding: 24 }}>
              <View style={s.editModalHandle} />
              <View style={s.editModalHeader}>
                <Text style={s.editModalTitle}>{t('profile.edit.title', 'Edit Profile')}</Text>
                <TouchableOpacity onPress={() => setShowEditModal(false)}>
                  <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                <EditProfileForm profile={profile} onSave={async (updates) => { await store.updateProfile(updates); setShowEditModal(false); }} />
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function ProfileSection({ title, icon, children, rightElement }: { title: string; icon: any; children: React.ReactNode; rightElement?: React.ReactNode }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  return (
    <View style={s.section}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name={icon} size={20} color={colors.primary} />
          <Text style={[s.sectionTitle, { marginLeft: 8 }]}>{title}</Text>
        </View>
        {rightElement}
      </View>
      <View>{children}</View>
    </View>
  );
}

function EditProfileForm({ profile, onSave }: { profile: UserProfile; onSave: (updates: Record<string, any>) => Promise<void> }) {
  const { t } = useTranslation();
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const [form, setForm] = useState({
    name: profile.name || '', about: profile.about || '', education: profile.education || '',
    occupation: profile.occupation || '', height: profile.height || '', city: profile.city || '',
    nativePlace: profile.nativePlace || '', gothra: profile.gothra || '', subCommunity: profile.subCommunity || '',
    diet: profile.diet || '', marriageIntent: profile.marriageIntent || '',
    familyFather: profile.familyFather || '', hideFamilyBackground: !!profile.hideFamilyBackground
  });
  const [photos, setPhotos] = useState<string[]>(profile.photos || [profile.imageUrl]);
  const [isSaving, setIsSaving] = useState(false);

  const pickImage = async (index: number) => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });
    if (!result.canceled) {
      const current = [...photos];
      current[index] = result.assets[0].uri as any;
      setPhotos(current);
    }
  };

  const deleteImage = (index: number) => {
    const newPhotos = [...photos];
    newPhotos.splice(index, 1);
    newPhotos.push(''); // Push an empty slot at the end to keep array size consistent
    setPhotos(newPhotos);
  };

  const uploadProfilePhoto = async (uri: string, path: string) => {
    if (uri.startsWith('http')) return uri;
    
    // Use FileSystem and base64 to avoid React Native blob network errors
    const FileSystem = require('expo-file-system/legacy');
    const { decode } = require('base64-arraybuffer');
    
    const fileData = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
    
    const { error } = await supabase.storage.from('profile-images').upload(path, decode(fileData), { 
      contentType: 'image/jpeg' 
    });
    
    if (error) throw error;
    return supabase.storage.from('profile-images').getPublicUrl(path).data.publicUrl;
  };

  const handleSave = async () => {
    setIsSaving(true);
    let finalPhotos = [...photos];
    try {
      const userId = (await supabase.auth.getUser()).data.user?.id;
      for (let i = 0; i < photos.length; i++) {
        if (photos[i] && !photos[i].startsWith('http')) {
          console.log(`[ProfileDetailView] Uploading new photo at index ${i}...`);
          finalPhotos[i] = await uploadProfilePhoto(photos[i], `${userId}/photo_update_${Date.now()}_${i}.jpg`);
          console.log(`[ProfileDetailView] Upload successful. New URL: ${finalPhotos[i]}`);
        }
      }
    } catch (err) {
      console.error("[ProfileDetailView] Upload err", err);
    }

    console.log('[ProfileDetailView] Final photo URLs to be saved:', finalPhotos);
    await onSave({ ...form, photos: finalPhotos.filter(Boolean), profile_image: finalPhotos[0] || profile.imageUrl, imageUrl: finalPhotos[0] || profile.imageUrl });
    setIsSaving(false);
  };
  const updateField = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  return (
    <View>
      <View style={{ marginBottom: 24 }}>
        <Text style={s.editLabel}>{t('profile.edit.photosLabel', 'PROFILE PHOTOS')}</Text>
        <Text style={{ fontSize: 12, color: colors.onSurfaceVariant, marginBottom: 12 }}>{t('profile.edit.photosHelp', 'Tap any slot to change the photo. The first photo is your main profile picture.')}</Text>
        <View style={s.photoGrid}>
          {[0, 1, 2, 3, 4, 5].map((idx) => {
            const photo = photos[idx];
            const hasPhoto = !!photo;
            const ITEM_WIDTH = (SCREEN_WIDTH - 64) / 3;
            const ITEM_HEIGHT = ITEM_WIDTH * (4 / 3);
            return (
              <View key={idx} style={{ position: 'relative', width: ITEM_WIDTH, height: ITEM_HEIGHT }}>
                <TouchableOpacity onPress={() => pickImage(idx)} style={[s.photoBox, hasPhoto ? s.photoBoxHasData : s.photoBoxEmpty, { width: ITEM_WIDTH, height: ITEM_HEIGHT }]}>
                  {hasPhoto ? (
                    <Image source={{ uri: photo }} style={StyleSheet.absoluteFillObject} contentFit="cover" cachePolicy="memory-disk" />
                  ) : (
                    <Ionicons name="add" size={24} color={colors.onSurfaceVariant} />
                  )}
                </TouchableOpacity>
                {hasPhoto && idx >= 2 && (
                  <TouchableOpacity onPress={() => deleteImage(idx)} style={s.deletePhotoBtn}>
                    <Ionicons name="close" size={14} color="#FFF" />
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>
      </View>

      {['name', 'about', 'education', 'occupation', 'height', 'city', 'nativePlace', 'gothra', 'subCommunity', 'diet', 'marriageIntent', 'familyFather'].map(key => (
        <EditField key={key} label={key.replace(/([A-Z])/g, ' $1').toUpperCase()} value={(form as any)[key]} onChange={(v) => updateField(key, v)} multiline={key === 'about'} />
      ))}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, backgroundColor: colors.surfaceContainer, padding: 16, borderRadius: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name={form.hideFamilyBackground ? "eye-off" : "eye"} size={24} color={colors.primary} />
          <View style={{ marginLeft: 12 }}>
            <Text style={{ color: colors.white, fontWeight: '700', fontSize: 14 }}>Hide Family Background</Text>
            <Text style={{ color: colors.onSurfaceVariant, fontSize: 11, marginTop: 2 }}>Keep father's name private</Text>
          </View>
        </View>
        <Switch 
          value={form.hideFamilyBackground} 
          onValueChange={(v) => updateField('hideFamilyBackground', v as any)} 
          trackColor={{ true: colors.primary, false: colors.surfaceContainerHigh }}
          thumbColor={colors.white}
        />
      </View>
      <TouchableOpacity onPress={handleSave} disabled={isSaving} style={[s.saveBtn, isSaving && { opacity: 0.5 }]}>
        <Text style={s.saveBtnText}>{isSaving ? t('profile.edit.saving', 'UPLOADING & SAVING...') : t('profile.edit.saveBtn', 'SAVE CHANGES')}</Text>
      </TouchableOpacity>
    </View>
  );
}

function EditField({ label, value, onChange, multiline }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean }) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={s.editLabel}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} multiline={multiline} numberOfLines={multiline ? 4 : 1} placeholderTextColor={colors.onSurfaceVariant} style={[s.editInput, multiline && { height: 96, textAlignVertical: 'top' }]} />
    </View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  stickyHeader: { position: 'absolute', top: 48, left: 0, right: 0, zIndex: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)' },
  editBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primaryContainer, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 9999, borderWidth: 1, borderColor: 'rgba(255,126,95,0.4)' },
  editBtnText: { color: colors.primary, fontWeight: '700', fontSize: 12, letterSpacing: 2, marginLeft: 8 },
  heroWrap: { width: '100%', aspectRatio: 3 / 4, backgroundColor: colors.surfaceContainer, position: 'relative' },
  dotRow: { position: 'absolute', top: 112, left: 16, right: 16, zIndex: 30, flexDirection: 'row', gap: 8 },
  dot: { flex: 1, height: 4, borderRadius: 2 },
  dotActive: { backgroundColor: colors.staticWhite },
  dotInactive: { backgroundColor: 'rgba(255,255,255,0.4)' },
  heroGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 160, zIndex: 10 },
  profileContent: { paddingHorizontal: 24, marginTop: -40, position: 'relative', zIndex: 20 },
  headerBlock: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 32 },
  profileName: { fontSize: 36, fontWeight: '900', color: colors.primary, marginRight: 8, letterSpacing: -0.5 },
  profileMeta: { fontSize: 14, fontWeight: '600', color: colors.onSurfaceVariant, marginTop: 4 },
  compatRing: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surfaceContainer, borderWidth: 4, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  compatPct: { fontSize: 18, fontWeight: '900', color: colors.white },
  compatLabel: { fontSize: 8, fontWeight: '700', color: colors.primary },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  tag: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceContainer, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 9999, borderWidth: 1, borderColor: colors.border },
  tagText: { fontSize: 11, fontWeight: '700', color: colors.white, marginLeft: 6 },
  section: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 24, padding: 24, marginBottom: 16 },
  sectionTitle: { fontSize: 14, fontWeight: '900', color: colors.onSurfaceVariant, letterSpacing: 2 },
  aboutText: { fontSize: 16, color: colors.white, fontWeight: '500', lineHeight: 24, fontStyle: 'italic', borderLeftWidth: 4, borderLeftColor: colors.primary, paddingLeft: 16 },
  detailHalf: { width: '50%', marginBottom: 16 },
  detailLabel: { fontSize: 11, color: colors.onSurfaceVariant, fontWeight: '700', letterSpacing: 2, marginBottom: 4 },
  detailValue: { fontSize: 16, fontWeight: '600', color: colors.white },
  interestRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  interestChip: { backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.borderLight, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 9999, marginBottom: 8 },
  interestText: { fontSize: 14, color: colors.white },
  bottomActions: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, paddingBottom: 32, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', zIndex: 40 },
  bottomBtnDislike: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginRight: 24 },
  bottomBtnLike: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  editModalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  editModalContent: { backgroundColor: colors.surfaceContainer, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%', borderTopWidth: 1, borderTopColor: colors.border },
  editModalHandle: { width: 48, height: 6, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.2)', alignSelf: 'center', marginBottom: 24 },
  editModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  editModalTitle: { fontSize: 20, fontWeight: '700', color: colors.white },
  editLabel: { fontSize: 10, fontWeight: '700', color: colors.onSurfaceVariant, letterSpacing: 2, marginBottom: 8 },
  editInput: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, color: colors.white, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, fontSize: 14 },
  saveBtn: { width: '100%', paddingVertical: 16, borderRadius: 12, marginTop: 24, alignItems: 'center', backgroundColor: colors.primary },
  saveBtnText: { color: colors.white, fontWeight: '700', letterSpacing: 2 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photoBox: { borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderStyle: 'dashed' },
  photoBoxHasData: { borderColor: 'rgba(255,126,95,0.4)', borderStyle: 'solid' },
  photoBoxEmpty: { borderColor: 'rgba(0,0,0,0.2)', backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  deletePhotoBtn: { position: 'absolute', top: -6, right: -6, backgroundColor: colors.error, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surfaceContainer, zIndex: 10 },
});
