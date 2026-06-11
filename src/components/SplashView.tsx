import React from 'react';
import { useState } from 'react';
import { View, Text, StyleSheet, ImageBackground, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native';
import { supabase } from '../supabase';
import { useAppStore } from '../store';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { trackRegistrationStarted } from '../analytics';

interface SplashViewProps {
  onLoginSuccess: () => void;
  onExploreDemo?: () => void;
}

export default function SplashView({ onLoginSuccess }: SplashViewProps) {
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const store = useAppStore();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
      triggerError('Please enter both email and password.');
      return;
    }

    if (authMode === 'signup') {
      trackRegistrationStarted();
      if (password.length < 8) {
        triggerError('Password should be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        triggerError('Passwords do not match.');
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
          store.triggerToast('Verification email sent! Please check your inbox.');
          setAuthMode('login');
          setLoading(false);
          return;
        }
      }
      onLoginSuccess();
    } catch (err: any) {
      console.warn('Auth error:', err);
      if (err.message?.includes('Invalid login credentials')) {
        triggerError('Invalid email or password.');
      } else if (err.message?.includes('already registered') || err.code === 'user_already_exists') {
        triggerError('Email is already registered. Please login.');
      } else if (err.message?.includes('Error sending confirmation email') || err.message?.includes('rate limit')) {
        triggerError('Server email quota reached. Please try again later.');
      } else if (err.message?.includes('Password should be at least')) {
        triggerError('Password should be at least 8 characters.');
      } else {
        triggerError(err.message || 'Authentication failed.');
      }
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      triggerError('Please enter your email to reset password.');
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
      setError('');
      alert('Password reset email sent. Please check your inbox.');
    } catch (err: any) {
      triggerError(err.message || 'Failed to send reset email.');
    }
  };

  return (
    <ImageBackground
      source={{ uri: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?q=80&w=1080&auto=format&fit=crop' }}
      style={s.bgImage}
      imageStyle={{ opacity: 0.4 }}
    >
      <SafeAreaView style={{ flex: 1 }}>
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
                <Image source={require('../../app/assets/Milan app logo.png')} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              </View>

              <Text style={s.title}>
                Milan - <Text style={s.titleAccent}>Marwadi Dating</Text>
              </Text>

              <Text style={s.subtitle}>
                Curated matchmaking for the modern Marwadi community. Authentic, Verified, and Private.
              </Text>
            </View>

            {/* Bottom Action Area */}
            <View style={s.bottomSection}>
              {!showAuthModal ? (
                <View style={s.ctaContainer}>
                  <View style={s.statsRow}>
                    <View style={s.statItem}>
                      <Text style={s.statValue}>12K+</Text>
                      <Text style={s.statLabel}>PROFILES</Text>
                    </View>
                    <View style={s.statDivider} />
                    <View style={s.statItem}>
                      <Text style={s.statValue}>100%</Text>
                      <Text style={s.statLabel}>VERIFIED</Text>
                    </View>
                  </View>

                  {Platform.OS === 'android' && (
                    <TouchableOpacity
                      onPress={() => supabase.auth.signInWithOAuth({ provider: 'google' })}
                      style={[s.submitButton, { backgroundColor: '#DB4437', marginBottom: 12, flexDirection: 'row', justifyContent: 'center', gap: 12, elevation: 4 }]}
                    >
                      <Ionicons name="logo-google" size={20} color={colors.white} />
                      <Text style={s.submitButtonText}>Continue with Google</Text>
                    </TouchableOpacity>
                  )}

                  {Platform.OS === 'ios' && (
                    <TouchableOpacity
                      onPress={() => supabase.auth.signInWithOAuth({ provider: 'apple' })}
                      style={[s.submitButton, { backgroundColor: '#000000', marginBottom: 12, flexDirection: 'row', justifyContent: 'center', gap: 12, elevation: 4 }]}
                    >
                      <Ionicons name="logo-apple" size={20} color={colors.white} />
                      <Text style={s.submitButtonText}>Continue with Apple</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    onPress={() => setShowAuthModal(true)}
                    style={[s.ctaButton, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}
                  >
                    <Text style={[s.ctaButtonText, { color: colors.onSurface }]}>Continue with Email</Text>
                  </TouchableOpacity>

                  <Text style={s.disclaimer}>
                    By continuing, you agree to our Terms of Service and Privacy Policy.
                  </Text>
                </View>
              ) : (
                <View style={s.authModal}>
                  <View style={s.authHeader}>
                    <Text style={s.authTitle}>
                      {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
                    </Text>
                    <TouchableOpacity onPress={() => setShowAuthModal(false)}>
                      <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
                    </TouchableOpacity>
                  </View>

                  <View style={{ marginBottom: 16 }} />

                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Email Address"
                    placeholderTextColor={colors.onSurfaceVariant}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={s.input}
                  />

                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Password"
                    placeholderTextColor={colors.onSurfaceVariant}
                    secureTextEntry
                    style={[s.input, { marginBottom: authMode === 'signup' ? 16 : 8 }]}
                  />

                  {authMode === 'signup' && (
                    <TextInput
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder="Confirm Password"
                      placeholderTextColor={colors.onSurfaceVariant}
                      secureTextEntry
                      style={[s.input, { marginBottom: 8 }]}
                    />
                  )}

                  {authMode === 'login' && (
                    <TouchableOpacity onPress={handleResetPassword} style={s.forgotBtn}>
                      <Text style={s.forgotText}>Forgot Password?</Text>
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
                        {authMode === 'login' ? 'Login' : 'Sign Up'}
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
                      {authMode === 'login' ? "Don't have an account? " : "Already have an account? "}
                      <Text style={s.switchTextAccent}>
                        {authMode === 'login' ? 'Sign Up' : 'Sign In'}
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
  title: { fontSize: 36, fontWeight: '900', color: colors.white, textAlign: 'center', marginBottom: 16 },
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
