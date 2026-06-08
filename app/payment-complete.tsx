import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useAppStore } from '../src/store';
import { useTheme } from '../src/theme';
import { supabase } from '../src/supabase';
import { Ionicons } from '@expo/vector-icons';

export default function PaymentCompletePage() {
  const colors = useTheme();
  const router = useRouter();
  const store = useAppStore();
  const params = useLocalSearchParams();

  const [status, setStatus] = useState<'verifying' | 'success' | 'failure'>('verifying');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Extract Razorpay payment parameters from callback redirect URL
  const razorpayLinkId = params.razorpay_payment_link_id as string;
  const razorpayPaymentId = params.razorpay_payment_id as string;
  const razorpayLinkStatus = params.razorpay_payment_link_status as string;

  useEffect(() => {
    // 1. Immediately dismiss any open in-app browser overlay
    WebBrowser.dismissBrowser();

    if (!razorpayLinkId) {
      // If accessed directly without parameters, route to home
      setStatus('failure');
      setErrorMessage('Missing payment parameters. Redirecting to home...');
      const timer = setTimeout(() => {
        router.replace('/');
        store.setActiveView('discover');
      }, 3000);
      return () => clearTimeout(timer);
    }

    // 2. Poll the database for webhook status updates (up to 10 attempts)
    let attempts = 0;
    const maxAttempts = 10;
    const intervalTime = 1500; // 1.5 seconds

    const pollPaymentStatus = async () => {
      try {
        const { data, error } = await supabase
          .from('subscriptions')
          .select('status, plan_type')
          .eq('razorpay_payment_link_id', razorpayLinkId)
          .single();

        if (error) {
          throw error;
        }

        if (data && (data.status === 'active' || data.status === 'completed')) {
          // Success!
          clearInterval(pollInterval);
          setStatus('success');

          // Refresh the user's profile to instantly show premium/star updates
          await store.handleAuthChange(store.supabaseUser);

          // Trigger toast message depending on plan type
          const isStar = data.plan_type.startsWith('star_');
          if (isStar) {
            store.triggerToast('Purchase successful! Stars added.');
          } else {
            store.triggerToast('Premium upgraded successfully!');
          }

          // Return home
          setTimeout(() => {
            router.replace('/');
            store.setActiveView('discover');
          }, 2000);
        } else {
          attempts++;
          if (attempts >= maxAttempts) {
            clearInterval(pollInterval);
            setStatus('failure');
            setErrorMessage('Payment is taking longer than expected to process. We will update your profile as soon as it clears.');
            
            // Still refresh user profile in case it updated in the last second
            await store.handleAuthChange(store.supabaseUser);
            
            setTimeout(() => {
              router.replace('/');
              store.setActiveView('discover');
            }, 5000);
          }
        }
      } catch (err: any) {
        console.error('Error polling payment status:', err);
        attempts++;
        if (attempts >= maxAttempts) {
          clearInterval(pollInterval);
          setStatus('failure');
          setErrorMessage(err.message || 'Verification failed. Please contact support.');
          setTimeout(() => {
            router.replace('/');
            store.setActiveView('discover');
          }, 5000);
        }
      }
    };

    // Run first check immediately
    pollPaymentStatus();

    // Start polling interval
    const pollInterval = setInterval(pollPaymentStatus, intervalTime);

    return () => clearInterval(pollInterval);
  }, [razorpayLinkId]);

  const handleReturnHome = () => {
    router.replace('/');
    store.setActiveView('discover');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {status === 'verifying' && (
          <View style={styles.content}>
            <ActivityIndicator size="large" color={colors.primary} style={{ marginBottom: 20 }} />
            <Text style={[styles.title, { color: colors.white }]}>Verifying Payment</Text>
            <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
              Please wait while we confirm your payment status...
            </Text>
          </View>
        )}

        {status === 'success' && (
          <View style={styles.content}>
            <View style={[styles.iconContainer, { backgroundColor: 'rgba(76, 175, 80, 0.1)' }]}>
              <Ionicons name="checkmark-circle" size={56} color="#4CAF50" />
            </View>
            <Text style={[styles.title, { color: colors.white }]}>Payment Successful!</Text>
            <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
              Your account has been upgraded. Redirecting you to the app...
            </Text>
          </View>
        )}

        {status === 'failure' && (
          <View style={styles.content}>
            <View style={[styles.iconContainer, { backgroundColor: 'rgba(244, 67, 54, 0.1)' }]}>
              <Ionicons name="alert-circle" size={56} color="#F44336" />
            </View>
            <Text style={[styles.title, { color: colors.white }]}>Verification Update</Text>
            <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
              {errorMessage}
            </Text>
            <TouchableOpacity 
              style={[styles.button, { backgroundColor: colors.primary }]} 
              onPress={handleReturnHome}
            >
              <Text style={styles.buttonText}>Return Home</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  button: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  buttonText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
