import { Platform } from 'react-native';
import Purchases, {
  CustomerInfo,
  PurchasesPackage,
  PurchasesOffering,
  PURCHASES_ERROR_CODE,
} from 'react-native-purchases';

export type SubscriptionTier = 'free' | 'basic' | 'pro';

class SubscriptionService {
  private isInitialized = false;

  async initialize(userId: string): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      if (Platform.OS === 'ios') {
        // TODO: Replace with your RevenueCat iOS API key
        await Purchases.configure({ apiKey: process.env.REVENUECAT_API_KEY_IOS || '' });
      } else {
        // TODO: Replace with your RevenueCat Android API key
        await Purchases.configure({ apiKey: process.env.REVENUECAT_API_KEY_ANDROID || '' });
      }

      await Purchases.logIn(userId);
      this.isInitialized = true;
      console.log('RevenueCat initialized');
    } catch (error) {
      console.error('Error initializing RevenueCat:', error);
      throw error;
    }
  }

  async getOfferings(): Promise<PurchasesOffering | null> {
    try {
      const offerings = await Purchases.getOfferings();
      return offerings.current;
    } catch (error) {
      console.error('Error getting offerings:', error);
      return null;
    }
  }

  async purchasePackage(packageToPurchase: PurchasesPackage): Promise<CustomerInfo> {
    try {
      const { customerInfo } = await Purchases.purchasePackage(packageToPurchase);
      return customerInfo;
    } catch (error: any) {
      if (error.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED) {
        throw new Error('Purchase was cancelled');
      }
      console.error('Purchase error:', error);
      throw error;
    }
  }

  async restorePurchases(): Promise<CustomerInfo> {
    try {
      const customerInfo = await Purchases.restorePurchases();
      return customerInfo;
    } catch (error) {
      console.error('Error restoring purchases:', error);
      throw error;
    }
  }

  async getCurrentSubscription(): Promise<SubscriptionTier> {
    try {
      const customerInfo = await Purchases.getCustomerInfo();
      
      // Check for active entitlements
      if (customerInfo.entitlements.active['pro']) {
        return 'pro';
      }
      if (customerInfo.entitlements.active['basic']) {
        return 'basic';
      }
      
      return 'free';
    } catch (error) {
      console.error('Error getting subscription:', error);
      return 'free';
    }
  }

  async getCustomerInfo(): Promise<CustomerInfo | null> {
    try {
      const customerInfo = await Purchases.getCustomerInfo();
      return customerInfo;
    } catch (error) {
      console.error('Error getting customer info:', error);
      return null;
    }
  }

  async logOut(): Promise<void> {
    try {
      await Purchases.logOut();
      this.isInitialized = false;
    } catch (error) {
      console.error('Error logging out:', error);
      throw error;
    }
  }

  // Check if user has access to a feature
  hasFeatureAccess(tier: SubscriptionTier, userTier: SubscriptionTier): boolean {
    const tierLevels: Record<SubscriptionTier, number> = {
      free: 0,
      basic: 1,
      pro: 2,
    };

    return tierLevels[userTier] >= tierLevels[tier];
  }

  // Get visible attendees count based on tier
  getVisibleAttendeesCount(tier: SubscriptionTier): number {
    switch (tier) {
      case 'pro':
        return 1000; // Unlimited
      case 'basic':
        return 10;
      case 'free':
      default:
        return 5;
    }
  }
}

export const subscriptionService = new SubscriptionService();







