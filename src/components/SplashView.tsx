import React from 'react';
import { useState } from 'react';
import { View, Text, StyleSheet, ImageBackground, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native';
import { supabase } from '../supabase';
import { useAppStore } from '../store';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { trackRegistrationStarted } from '../analytics';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SplashViewProps {
  onLoginSuccess: () => void;
  onExploreDemo?: () => void;
}

export default function SplashView({ onLoginSuccess }: SplashViewProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const store = useAppStore();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const toggleLanguage = async () => {
    const newLang = i18n.language === 'hi' ? 'en' : 'hi';
    await i18n.changeLanguage(newLang);
    await AsyncStorage.setItem('@app_language', newLang);
  };

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shakeError, setShakeError] = useState(false);

  const triggerError = (msg: string) => {
    setError(msg);
    setShakeError(true);
    setTimeout(() => setShakeError(false), 500);
  };

  const handleAuth = async () => {
    if (!email || !password) {
      triggerError(t('splash.errors.missingEmailPassword', 'Please enter both email and password.'));
      return;
    }

    if (authMode === 'signup') {
      trackRegistrationStarted();
      if (password.length < 8) {
        triggerError(t('splash.errors.passwordShort', 'Password should be at least 8 characters.'));
        return;
      }
      if (password !== confirmPassword) {
        triggerError(t('splash.errors.passwordsMismatch', 'Passwords do not match.'));
        return;
      }
    }

    setLoading(true);
    setError('');

    try {
      if (authMode === 'login') {
        const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
        if (loginError) throw loginError;
      } else {
        const { data, error: signupError } = await supabase.auth.signUp({ email, password });
        if (signupError) throw signupError;

        if (!data.session) {
          store.triggerToast(t('splash.verificationSent', 'Verification email sent! Please check your inbox.'));
          setAuthMode('login');
          setLoading(false);
          return;
        }
      }
      onLoginSuccess();
    } catch (err: any) {
      console.warn('Auth error:', err);
      if (err.message?.includes('Invalid login credentials')) {
        triggerError(t('splash.errors.invalidCredentials', 'Invalid email or password.'));
      } else if (err.message?.includes('already registered') || err.code === 'user_already_exists') {
        triggerError(t('splash.errors.emailRegistered', 'Email is already registered. Please login.'));
      } else if (err.message?.includes('Error sending confirmation email') || err.message?.includes('rate limit')) {
        triggerError(t('splash.errors.quotaReached', 'Server email quota reached. Please try again later.'));
      } else if (err.message?.includes('Password should be at least')) {
        triggerError(t('splash.errors.passwordShort', 'Password should be at least 8 characters.'));
      } else {
        triggerError(err.message || t('splash.errors.authFailed', 'Authentication failed.'));
      }
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      triggerError(t('splash.errors.missingEmailReset', 'Please enter your email to reset password.'));
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
      setError('');
      alert(t('splash.resetSent', 'Password reset email sent. Please check your inbox.'));
    } catch (err: any) {
      triggerError(err.message || t('splash.errors.resetFailed', 'Failed to send reset email.'));
    }
  };

  return (
    <ImageBackground
      source={{ uri: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?q=80&w=1080&auto=format&fit=crop' }}
      style={s.bgImage}
      imageStyle={{ opacity: 0.4 }}
    >
      <SafeAreaView style={{ flex: 1, position: 'relative' }}>
        <TouchableOpacity
          onPress={toggleLanguage}
          style={s.langToggle}
        >
          <Ionicons name="language" size={20} color={colors.black} style={{ marginRight: 6 }} />
          <Text style={[s.langToggleText, { color: colors.black }]}>
            {i18n.language === 'hi' ? 'हिन्दी' : 'English'}
          </Text>
        </TouchableOpacity>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={s.container}
            style={{ flex: 1, width: '100%' }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <View style={s.headerSection}>
              <View style={[s.logoBox, { overflow: 'hidden' }]}>
                <Image source={require('../../app/assets/icon.png')} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              </View>

              <Text style={s.title}>
                {t('splash.titleStart', 'Milan - ')}<Text style={s.titleAccent}>{t('splash.titleAccent', 'Marwadi Dating')}</Text>
              </Text>

              <Text style={s.subtitle}>
                {t('splash.subtitle', 'Curated matchmaking for the modern Marwadi community. Authentic, Verified, and Private.')}
              </Text>
            </View>

            {/* Bottom Action Area */}
            <View style={s.bottomSection}>
              {!showAuthModal ? (
                <View style={s.ctaContainer}>
                  {/*
                  {Platform.OS === 'android' && (
                    <TouchableOpacity
                      onPress={() => supabase.auth.signInWithOAuth({ provider: 'google' })}
                      style={[s.submitButton, { backgroundColor: '#DB4437', marginBottom: 12, flexDirection: 'row', justifyContent: 'center', gap: 12, elevation: 4 }]}
                    >
                      <Ionicons name="logo-google" size={20} color={colors.white} />
                      <Text style={s.submitButtonText}>{t('splash.auth.google', 'Continue with Google')}</Text>
                    </TouchableOpacity>
                  )}

                  {Platform.OS === 'ios' && (
                    <TouchableOpacity
                      onPress={() => supabase.auth.signInWithOAuth({ provider: 'apple' })}
                      style={[s.submitButton, { backgroundColor: '#000000', marginBottom: 12, flexDirection: 'row', justifyContent: 'center', gap: 12, elevation: 4 }]}
                    >
                      <Ionicons name="logo-apple" size={20} color={colors.white} />
                      <Text style={s.submitButtonText}>{t('splash.auth.apple', 'Continue with Apple')}</Text>
                    </TouchableOpacity>
                  )}
                  */}

                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 24, paddingHorizontal: 8 }}>
                    <TouchableOpacity 
                      onPress={() => setTermsAccepted(!termsAccepted)} 
                      style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: termsAccepted ? colors.primary : colors.onSurfaceVariant, alignItems: 'center', justifyContent: 'center', marginRight: 12, backgroundColor: termsAccepted ? colors.primary : 'transparent', marginTop: 2 }}
                    >
                      {termsAccepted && <Ionicons name="checkmark" size={16} color={colors.white} />}
                    </TouchableOpacity>
                    <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
                      <Text style={{ color: colors.onSurfaceVariant, fontSize: 13, lineHeight: 20 }}>
                        {t('splash.auth.agreePrefix', 'I agree to the ')}
                      </Text>
                      <TouchableOpacity onPress={() => store.setActiveView('termsOfService')}>
                        <Text style={{ color: colors.primary, fontWeight: 'bold', fontSize: 13, lineHeight: 20 }}>
                          {t('splash.auth.terms', 'Terms of Service')}
                        </Text>
                      </TouchableOpacity>
                      <Text style={{ color: colors.onSurfaceVariant, fontSize: 13, lineHeight: 20 }}>
                        {t('splash.auth.agreeMiddle', ' and ')}
                      </Text>
                      <TouchableOpacity onPress={() => store.setActiveView('privacyPolicy')}>
                        <Text style={{ color: colors.primary, fontWeight: 'bold', fontSize: 13, lineHeight: 20 }}>
                          {t('splash.auth.privacy', 'Privacy Policy')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => setShowAuthModal(true)}
                    disabled={!termsAccepted}
                    style={[s.ctaButton, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, opacity: termsAccepted ? 1 : 0.5 }]}
                  >
                    <Text style={[s.ctaButtonText, { color: colors.onSurface }]}>{t('splash.auth.email', 'Continue with Email')}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={s.authModal}>
                  <View style={s.authHeader}>
                    <Text style={s.authTitle}>
                      {authMode === 'login' ? t('splash.auth.loginTitle', 'Welcome Back') : t('splash.auth.signupTitle', 'Create Account')}
                    </Text>
                    <TouchableOpacity onPress={() => setShowAuthModal(false)}>
                      <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
                    </TouchableOpacity>
                  </View>

                  <View style={{ marginBottom: 16 }} />

                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder={t('splash.auth.emailPlaceholder', 'Email Address')}
                    placeholderTextColor={colors.onSurfaceVariant}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={s.input}
                  />

                  <View style={{ position: 'relative', width: '100%', marginBottom: authMode === 'signup' ? 16 : 8 }}>
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder={t('splash.auth.passwordPlaceholder', 'Password')}
                      placeholderTextColor={colors.onSurfaceVariant}
                      secureTextEntry={!showPassword}
                      style={[s.input, { marginBottom: 0, paddingRight: 50 }]}
                    />
                    <TouchableOpacity 
                      onPress={() => setShowPassword(!showPassword)} 
                      style={{ position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' }}
                    >
                      <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={20} color={colors.onSurfaceVariant} />
                    </TouchableOpacity>
                  </View>

                  {authMode === 'signup' && (
                    <View style={{ position: 'relative', width: '100%', marginBottom: 8 }}>
                      <TextInput
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        placeholder={t('splash.auth.confirmPasswordPlaceholder', 'Confirm Password')}
                        placeholderTextColor={colors.onSurfaceVariant}
                        secureTextEntry={!showConfirmPassword}
                        style={[s.input, { marginBottom: 0, paddingRight: 50 }]}
                      />
                      <TouchableOpacity 
                        onPress={() => setShowConfirmPassword(!showConfirmPassword)} 
                        style={{ position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' }}
                      >
                        <Ionicons name={showConfirmPassword ? 'eye-off' : 'eye'} size={20} color={colors.onSurfaceVariant} />
                      </TouchableOpacity>
                    </View>
                  )}

                  {authMode === 'login' && (
                    <TouchableOpacity onPress={handleResetPassword} style={s.forgotBtn}>
                      <Text style={s.forgotText}>{t('splash.auth.forgotPassword', 'Forgot Password?')}</Text>
                    </TouchableOpacity>
                  )}

                  {error ? (
                    <Text style={s.errorText}>{error}</Text>
                  ) : <View style={{ height: 16, marginBottom: 16 }} />}

                  <TouchableOpacity
                    onPress={handleAuth}
                    disabled={loading}
                    style={s.submitButton}
                  >
                    {loading ? (
                      <ActivityIndicator color={colors.white} />
                    ) : (
                      <Text style={s.submitButtonText}>
                        {authMode === 'login' ? t('splash.auth.loginBtn', 'Login') : t('splash.auth.signupBtn', 'Sign Up')}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      setAuthMode(authMode === 'login' ? 'signup' : 'login');
                      setError('');
                    }}
                    style={s.switchBtn}
                  >
                    <Text style={s.switchText}>
                      {authMode === 'login' ? t('splash.auth.noAccount', "Don't have an account? ") : t('splash.auth.hasAccount', "Already have an account? ")}
                      <Text style={s.switchTextAccent}>
                        {authMode === 'login' ? t('splash.auth.signupBtn', 'Sign Up') : t('splash.auth.loginBtn', 'Login')}
                      </Text>
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  bgImage: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1, padding: 24, justifyContent: 'space-between', alignItems: 'center' },
  headerSection: { alignItems: 'center', marginTop: '15%' },
  logoBox: { width: 80, height: 80, borderRadius: 24, backgroundColor: colors.primaryContainer, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,126,95,0.3)', marginBottom: 24 },
  langToggle: { position: 'absolute', top: 16, right: 16, zIndex: 100, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  langToggleText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  title: { fontSize: 30, fontWeight: '900', color: colors.white, textAlign: 'center', marginBottom: 16 },
  titleAccent: { color: colors.primary },
  subtitle: { fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center', maxWidth: 280 },
  bottomSection: { width: '100%' },
  ctaContainer: { width: '100%', alignItems: 'center' },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 40, width: '100%', paddingHorizontal: 24 },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 30, fontWeight: '900', color: colors.white },
  statLabel: { fontSize: 10, color: colors.primary, fontWeight: '700', letterSpacing: 2 },
  statDivider: { width: 1, height: 32, backgroundColor: 'rgba(0,0,0,0.2)' },
  ctaButton: { width: '100%', backgroundColor: colors.primary, paddingVertical: 16, borderRadius: 16, alignItems: 'center', elevation: 4 },
  ctaButtonText: { color: colors.onPrimary, fontWeight: '900', fontSize: 18 },
  disclaimer: { fontSize: 12, color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 24 },
  authModal: { width: '100%', backgroundColor: colors.surface, padding: 24, borderRadius: 32, borderTopWidth: 1, borderTopColor: colors.border },
  authHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  authTitle: { fontSize: 24, fontWeight: '900', color: colors.white },
  input: { width: '100%', backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, color: colors.white, paddingHorizontal: 16, paddingVertical: 16, borderRadius: 12, marginBottom: 16, fontSize: 16 },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 16 },
  forgotText: { fontSize: 12, color: colors.primary, fontWeight: '700' },
  errorText: { color: colors.error, fontSize: 12, textAlign: 'center', marginBottom: 16 },
  submitButton: { width: '100%', backgroundColor: colors.primary, paddingVertical: 16, borderRadius: 12, alignItems: 'center', elevation: 4, marginBottom: 16 },
  submitButtonText: { color: colors.onPrimary, fontWeight: '900', fontSize: 18 },
  switchBtn: { alignItems: 'center' },
  switchText: { fontSize: 14, color: colors.onSurfaceVariant },
  switchTextAccent: { color: colors.primary, fontWeight: '700' },
});
