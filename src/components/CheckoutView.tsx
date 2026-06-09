import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator, ScrollView } from 'react-native';
import { useTheme } from '../theme';
import { useAppStore } from '../store';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { supabase } from '../supabase';
import { trackPremiumPurchaseStarted, trackPremiumPurchaseCompleted } from '../analytics';
import { Platform } from 'react-native';

let IAP: any = null;
if (Platform.OS !== 'web') {
  try {
    IAP = require('react-native-iap');
  } catch (e) {
    console.warn('react-native-iap not found.');
  }
}

export default function CheckoutView() {
  const colors = useTheme();
  const store = useAppStore();
  const s = useMemo(() => useStyles(colors), [colors]);

  const { checkoutItem, setCheckoutItem, setActiveView, triggerToast } = store;

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAborted, setIsAborted] = useState(false);

  // Parse base price
  const basePrice = useMemo(() => {
    if (!checkoutItem) return 0;
    // Extract numbers from price text like "₹249", "₹1,999"
    const cleaned = checkoutItem.priceText.replace(/[^0-9]/g, '');
    return parseInt(cleaned, 10) || 0;
  }, [checkoutItem]);

  // Available discount options
  const coupons = [
    { code: 'WELCOME20', description: '20% off first purchase' },
    { code: 'HOOK50', description: '50% off subscriptions' },
    { code: 'ROYAL100', description: 'Flat ₹100 off' },
  ];

  useEffect(() => {
    if (Platform.OS === 'web') {
      const handleDeepLink = (event: Linking.EventType) => {
        if (event.url && event.url.includes('payment-complete')) {
          console.log('[Payment] Received payment-complete deep link, dismissing browser.');
          WebBrowser.dismissBrowser();
        }
      };
      const subscription = Linking.addEventListener('url', handleDeepLink);
      return () => {
        subscription.remove();
      };
      } else if (IAP) {
      // Mobile IAP listeners
      const purchaseUpdateSubscription = IAP.purchaseUpdatedListener(async (purchase: any) => {

        const receipt = purchase.transactionReceipt;
        if (receipt) {
          console.log('[IAP] Purchase successful:', purchase.productId);
          await verifyAndActivatePurchase(purchase);
          await IAP.finishTransaction({ purchase, isConsumable: purchase.productId.includes('star') });
        }
      });

      const purchaseErrorSubscription = IAP.purchaseErrorListener((error) => {
        if (error.code === 'E_USER_CANCELLED') {
          console.log('[IAP] User canceled');
          setIsAborted(true);
        } else {
          console.warn('[IAP] Error:', error);
          setErrorMessage('Purchase failed. Please try again.');
        }
        setIsLoading(false);
      });

      return () => {
        purchaseUpdateSubscription.remove();
        purchaseErrorSubscription.remove();
      };
    }
  }, []);

  const verifyAndActivatePurchase = async (purchase: any) => {
    try {
      const { data, error } = await supabase.functions.invoke('verify-google-purchase', {
        body: {
          purchaseToken: Platform.OS === 'android' ? purchase.purchaseToken : purchase.transactionId,
          productId: purchase.productId,
          userId: store.supabaseUser?.id
        }
      });

      if (error) throw error;
      if (data?.status === 'success') {
        trackPremiumPurchaseCompleted(purchase.productId);
        await store.handleAuthChange(store.supabaseUser);
        triggerToast('Premium upgraded successfully!');
        setCheckoutItem(null);
        setActiveView('discover');
      }
    } catch (e: any) {
      console.error('[IAP] Verification failed:', e);
      setErrorMessage('Verification failed. Please contact support.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePayNow = async () => {
    if (!checkoutItem) return;
    setIsLoading(true);
    setErrorMessage(null);
    setIsAborted(false);
    trackPremiumPurchaseStarted(checkoutItem.planType);

    if (Platform.OS !== 'web') {
      // Google Play Billing / iOS IAP
      if (!IAP) {
        setErrorMessage('In-app purchases are not supported in this environment.');
        setIsLoading(false);
        return;
      }
      try {
        if (checkoutItem.planType.includes('star')) {
          await IAP.requestPurchase({ sku: checkoutItem.planType });
        } else {
          await IAP.requestSubscription({ sku: checkoutItem.planType });
        }
      } catch (e: any) {
        console.error('[IAP] Purchase error:', e);
        setErrorMessage(e.message || 'Payment failed.');
        setIsLoading(false);
      }
      return;
    }

    // Web Razorpay Logic
    try {
      // 1. Force refreshing authentication token to avoid "Auth session missing!"
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('You must be logged in to proceed.');
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        throw new Error('Auth session missing! Please log in again.');
      }

      // 2. Invoke checkout edge function
      const redirectUrl = Linking.createURL('payment-complete');
      const { data, error } = await supabase.functions.invoke('create-payment-link', {
        body: { 
          plan_type: checkoutItem.planType,
          coupon_code: appliedCoupon || undefined,
          redirect_url: redirectUrl
        },
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      if (data?.short_url) {
        console.log(`[Payment] Payment initiated for plan ${checkoutItem.planType}. URL: ${data.short_url}`);
        const channelName = `checkout-payment-${Date.now()}`;
        
        // Listen for subscription status update (webhook fulfillment)
        const channel = supabase.channel(channelName)
          .on('postgres_changes', { 
            event: 'UPDATE', 
            schema: 'public', 
            table: 'subscriptions', 
            filter: `razorpay_payment_link_id=eq.${data.id}` 
          }, async (payload) => {
            if (payload.new.status === 'active' || payload.new.status === 'completed') {
              console.log('[Payment] Payment verified via webhook. Activating premium.');
              const isStar = checkoutItem.planType.startsWith('star_');
              
              trackPremiumPurchaseCompleted(checkoutItem.planType);
              
              // Refresh user profile state to instantly activate premium/stars in the UI
              await store.handleAuthChange(store.supabaseUser);
              console.log('[Payment] Premium state activated and store refreshed.');
              
              if (isStar) {
                triggerToast('Purchase successful! Stars added.');
              } else {
                triggerToast('Premium upgraded successfully!');
              }
              
              WebBrowser.dismissBrowser();
              supabase.removeChannel(channel);
              setCheckoutItem(null);
              setActiveView('discover');
            }
          })
          .subscribe();

        // 3. Open Razorpay page in Native Browser Overlay
        const result = await WebBrowser.openBrowserAsync(data.short_url);
        
        // 4. Handle manual cancel / dismissal of browser window
        if (result.type === 'cancel' || result.type === 'dismiss') {
          console.log(`[Payment] Payment flow was aborted by user. Result type: ${result.type}`);
          supabase.removeChannel(channel);
          setIsAborted(true);
          setErrorMessage('Payment was aborted.');
        }
      } else {
        throw new Error('Failed to generate payment url.');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Payment initiation failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyCoupon = (code: string) => {
    if (code === 'WELCOME20') {
      setDiscountAmount(Math.round(basePrice * 0.2));
      setAppliedCoupon(code);
    } else if (code === 'HOOK50') {
      setDiscountAmount(Math.round(basePrice * 0.5));
      setAppliedCoupon(code);
    } else if (code === 'ROYAL100') {
      setDiscountAmount(100);
      setAppliedCoupon(code);
    } else {
      triggerToast('Invalid coupon code');
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponCode('');
  };

  const finalPrice = basePrice - discountAmount;

  if (!checkoutItem) {
    return (
      <View style={s.centerContainer}>
        <Text style={s.title}>No item selected for checkout.</Text>
        <TouchableOpacity style={s.backBtn} onPress={() => setActiveView('discover')}>
          <Text style={s.btnText}>Return Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity 
          style={s.iconBtn} 
          onPress={() => {
            setCheckoutItem(null);
            setActiveView(checkoutItem.planType.startsWith('star_') ? 'discover' : 'premium');
          }}
        >
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Order Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Main Order Info Card */}
      <View style={s.orderCard}>
        <View style={s.itemBadge}>
          <Ionicons 
            name={checkoutItem.planType.startsWith('star_') ? "star" : "ribbon"} 
            size={24} 
            color={colors.primary} 
          />
        </View>
        <Text style={s.itemName}>{checkoutItem.planName}</Text>
        <Text style={s.itemSubtitle}>
          {checkoutItem.planType.startsWith('star_') 
            ? 'Boost your profile visibility and Super Like potential partners.'
            : 'Unlocks unlimited swipes, custom messaging, and premium search circles.'
          }
        </Text>
        <Text style={s.itemPrice}>{checkoutItem.priceText}</Text>
      </View>

      {/* Coupon Field */}
      <View style={s.section}>
        <Text style={s.sectionTitle}>Apply Promocode</Text>
        <View style={s.couponRow}>
          <TextInput
            style={s.input}
            placeholder="Enter coupon code"
            placeholderTextColor={colors.onSurfaceVariant}
            value={couponCode}
            onChangeText={(txt) => setCouponCode(txt.toUpperCase())}
            autoCapitalize="characters"
            editable={!appliedCoupon}
          />
          {appliedCoupon ? (
            <TouchableOpacity style={s.removeBtn} onPress={handleRemoveCoupon}>
              <Text style={s.removeText}>Remove</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={[s.applyBtn, !couponCode && { opacity: 0.5 }]} 
              onPress={() => handleApplyCoupon(couponCode)}
              disabled={!couponCode}
            >
              <Text style={s.applyText}>Apply</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Suggested coupons list */}
        {!appliedCoupon && (
          <View style={s.couponSuggestions}>
            {coupons.map((c) => (
              <TouchableOpacity 
                key={c.code} 
                style={s.couponTag}
                onPress={() => {
                  setCouponCode(c.code);
                  handleApplyCoupon(c.code);
                }}
              >
                <Text style={s.couponTagText}>{c.code}</Text>
                <Text style={s.couponTagDesc}>{c.description}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Order Summary & Pricing Math */}
      <View style={s.summaryCard}>
        <Text style={s.sectionTitle}>Order Summary</Text>
        
        <View style={s.summaryRow}>
          <Text style={s.summaryLabel}>Original Price</Text>
          <Text style={s.summaryValue}>₹{basePrice}</Text>
        </View>

        {discountAmount > 0 && (
          <View style={s.summaryRow}>
            <Text style={[s.summaryLabel, { color: colors.primary }]}>Discount ({appliedCoupon})</Text>
            <Text style={[s.summaryValue, { color: colors.primary }]}>-₹{discountAmount}</Text>
          </View>
        )}

        <View style={s.divider} />

        <View style={s.summaryRow}>
          <Text style={s.totalLabel}>Total Payable</Text>
          <Text style={s.totalValue}>₹{finalPrice}</Text>
        </View>
      </View>

      {/* Error & Abort Warnings */}
      {isAborted && (
        <View style={s.abortBanner}>
          <Ionicons name="warning" size={20} color={colors.error} style={{ marginRight: 8 }} />
          <Text style={s.abortText}>Payment was aborted.</Text>
        </View>
      )}

      {errorMessage && !isAborted && (
        <View style={s.errorBanner}>
          <Ionicons name="alert-circle" size={20} color={colors.error} style={{ marginRight: 8 }} />
          <Text style={s.errorText}>{errorMessage}</Text>
        </View>
      )}

      {/* Proceed Button */}
      <TouchableOpacity 
        style={[s.payBtn, isLoading && { opacity: 0.7 }]} 
        onPress={handlePayNow}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <View style={s.payBtnContent}>
            <Text style={s.payBtnText}>PROCEED TO PAY • ₹{finalPrice}</Text>
            <Ionicons name="arrow-forward" size={18} color={colors.white} />
          </View>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 60 },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: 40 },
  title: { fontSize: 18, fontWeight: '700', color: colors.white, textAlign: 'center', marginBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, marginTop: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', color: colors.white },
  orderCard: { backgroundColor: colors.surface, padding: 24, borderRadius: 24, borderWidth: 1, borderColor: colors.border, alignItems: 'center', marginBottom: 24 },
  itemBadge: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,126,95,0.1)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  itemName: { fontSize: 22, fontWeight: '900', color: colors.white, marginBottom: 8 },
  itemSubtitle: { fontSize: 13, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 18, marginBottom: 16, paddingHorizontal: 10 },
  itemPrice: { fontSize: 28, fontWeight: '900', color: colors.white },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.white, letterSpacing: 1, marginBottom: 12, textTransform: 'uppercase' },
  couponRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  input: { flex: 1, height: 52, backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 16, color: colors.white, fontSize: 15, fontWeight: '600' },
  applyBtn: { paddingHorizontal: 24, height: 52, backgroundColor: colors.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  applyText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  removeBtn: { paddingHorizontal: 24, height: 52, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: colors.border, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  removeText: { color: colors.onSurfaceVariant, fontWeight: '700', fontSize: 14 },
  couponSuggestions: { gap: 10 },
  couponTag: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  couponTagText: { fontSize: 14, fontWeight: '800', color: colors.primary },
  couponTagDesc: { fontSize: 12, color: colors.onSurfaceVariant, fontWeight: '600' },
  summaryCard: { backgroundColor: colors.surface, padding: 20, borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginBottom: 24 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 6 },
  summaryLabel: { fontSize: 14, color: colors.onSurfaceVariant, fontWeight: '600' },
  summaryValue: { fontSize: 14, color: colors.white, fontWeight: '700' },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginVertical: 12 },
  totalLabel: { fontSize: 16, color: colors.white, fontWeight: '800' },
  totalValue: { fontSize: 20, color: colors.white, fontWeight: '900' },
  abortBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(235,87,87,0.1)', borderWidth: 1, borderColor: 'rgba(235,87,87,0.2)', padding: 16, borderRadius: 12, marginBottom: 24 },
  abortText: { color: colors.error, fontSize: 14, fontWeight: '700' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(235,87,87,0.1)', borderWidth: 1, borderColor: 'rgba(235,87,87,0.2)', padding: 16, borderRadius: 12, marginBottom: 24 },
  errorText: { color: colors.error, fontSize: 14, fontWeight: '700', flex: 1 },
  payBtn: { backgroundColor: colors.primary, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  payBtnContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  payBtnText: { color: colors.white, fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },
  backBtn: { backgroundColor: colors.surfaceContainer, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12, marginTop: 16 },
  btnText: { color: colors.white, fontWeight: '700', fontSize: 14 }
});
