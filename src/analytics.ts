import { analytics, logEvent } from './firebase';

/**
 * Helper to track events with Firebase Analytics.
 * Handles the case where analytics might not be initialized or supported.
 */
export const trackEvent = (eventName: string, params?: any) => {
  if (analytics) {
    try {
      logEvent(analytics, eventName, params);
    } catch (error) {
      console.warn(`Failed to log event ${eventName}:`, error);
    }
  }
};

export const trackRegistrationStarted = () => trackEvent('registration_started');
export const trackRegistrationCompleted = () => trackEvent('registration_completed');
export const trackVerificationSubmitted = () => trackEvent('verification_submitted');
export const trackVerificationApproved = (userId: string) => trackEvent('verification_approved', { target_user_id: userId });
export const trackProfileLiked = (profileId: string) => trackEvent('profile_liked', { swiped_user_id: profileId });
export const trackProfileStarred = (profileId: string) => trackEvent('profile_starred', { swiped_user_id: profileId });
export const trackMatchCreated = (profileId: string) => trackEvent('match_created', { matched_user_id: profileId });
export const trackFirstMessageSent = (profileId: string) => trackEvent('first_message_sent', { recipient_id: profileId });
export const trackPremiumPurchaseStarted = (planType: string) => trackEvent('premium_purchase_started', { plan_type: planType });
export const trackPremiumPurchaseCompleted = (planType: string) => trackEvent('premium_purchase_completed', { plan_type: planType });
export const trackFeedbackSubmitted = (type: string) => trackEvent('feedback_submitted', { feedback_type: type });
export const trackAccountDeletionRequested = (reason: string) => trackEvent('account_deletion_requested', { reason });
