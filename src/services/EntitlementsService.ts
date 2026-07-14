import { useAppStore } from '../store';
import { supabase } from '../supabase';

export interface UserEntitlements {
  isPremium: boolean;
  subscriptionType: string;
  expiryDate: string | null;
  stars: number;
  rewinds: number;
  boosts: number;
  features: {
    canSeeLikes: boolean;
    hasUnlimitedLikes: boolean;
    hasUnlimitedRewinds: boolean;
    hasAdvancedFilters: boolean;
    hasIncognitoMode: boolean;
    hasPriorityDiscovery: boolean;
    hasPremiumBadge: boolean;
  };
}

class EntitlementsService {
  /**
   * Synchronously get entitlements from the current local state.
   */
  public getEntitlements(): UserEntitlements {
    const user = useAppStore.getState().currentUser;
    if (!user) {
      return this.getFallbackEntitlements();
    }

    const isPremium = !!user.is_premium || (user.premiumPlanType && user.premiumPlanType !== 'free');
    const type = user.premiumPlanType || 'free';
    
    return {
      isPremium,
      subscriptionType: type,
      expiryDate: user.premium_expires_at || null,
      stars: user.starBalance || 0,
      rewinds: user.rewindsRemaining || 0,
      boosts: user.boostsRemaining || 0,
      features: this.getFeaturesForPlan(type)
    };
  }

  /**
   * Fetch latest entitlements from the database and update the store.
   */
  public async refreshEntitlements(): Promise<UserEntitlements> {
    const user = useAppStore.getState().currentUser;
    if (!user?.id) return this.getFallbackEntitlements();

    try {
      const { data, error } = await supabase
        .from('users')
        .select('is_premium, premium_plan_type, premium_expires_at, star_balance, rewinds_remaining, boosts_remaining')
        .eq('id', user.id)
        .single();
        
      if (error) throw error;
      
      // Update store
      useAppStore.getState().updateProfile({
        is_premium: data.is_premium,
        premiumPlanType: data.premium_plan_type,
        premium_expires_at: data.premium_expires_at,
        starBalance: data.star_balance,
        rewindsRemaining: data.rewinds_remaining,
        boostsRemaining: data.boosts_remaining
      });
      
      const type = data.premium_plan_type || 'free';
      return {
        isPremium: !!data.is_premium || type !== 'free',
        subscriptionType: type,
        expiryDate: data.premium_expires_at,
        stars: data.star_balance || 0,
        rewinds: data.rewinds_remaining || 0,
        boosts: data.boosts_remaining || 0,
        features: this.getFeaturesForPlan(type)
      };
    } catch (e) {
      console.error('Failed to refresh entitlements:', e);
      return this.getEntitlements(); // Fallback to current state
    }
  }
  
  /**
   * Spend stars securely. Calls Edge Function or database.
   */
  public async spendStars(amount: number, reason: string): Promise<boolean> {
    const user = useAppStore.getState().currentUser;
    if (!user) return false;
    
    const currentStars = user.starBalance || 0;
    if (currentStars < amount) return false;
    
    try {
       // Ideally an RPC or edge function to ensure atomicity
       const { error } = await supabase.rpc('deduct_stars', { 
         p_user_id: user.id, 
         p_amount: amount, 
         p_reason: reason 
       });
       
       if (error) throw error;
       
       // Update local store immediately for UX
       useAppStore.getState().updateProfile({
         starBalance: currentStars - amount
       });
       return true;
    } catch(e) {
       console.error('Failed to spend stars:', e);
       return false;
    }
  }

  private getFeaturesForPlan(planType: string) {
    const p = planType.toLowerCase();
    const isPlus = p.includes('plus');
    const isPremium = p.includes('premium');
    const isAnnual = p.includes('annual');

    return {
      canSeeLikes: isPremium || isAnnual,
      hasUnlimitedLikes: isPlus || isPremium || isAnnual,
      hasUnlimitedRewinds: isPremium || isAnnual,
      hasAdvancedFilters: isPlus || isPremium || isAnnual,
      hasIncognitoMode: isPremium || isAnnual,
      hasPriorityDiscovery: isPremium || isAnnual,
      hasPremiumBadge: isPlus || isPremium || isAnnual,
    };
  }

  private getFallbackEntitlements(): UserEntitlements {
    return {
      isPremium: false,
      subscriptionType: 'free',
      expiryDate: null,
      stars: 0,
      rewinds: 0,
      boosts: 0,
      features: this.getFeaturesForPlan('free')
    };
  }
}

export const entitlementService = new EntitlementsService();
