import Stripe from 'stripe';

export const TYPE_ACCOUNT_LINK = 'account_onboarding';
export const TYPE_ACCOUNT = 'express';
export const CONFIG_ACCOUNT_LINK: Stripe.AccountLinkCreateParams = {
  account: '',
  refresh_url: process.env.STRIPE_CONNECT_SUCCESS_URL!,
  return_url: process.env.STRIPE_CONNECT_CANCEL_URL!,
  type: TYPE_ACCOUNT_LINK,
};

export const CONFIG_STRIPE_CONNECT: Stripe.AccountSessionCreateParams = {
  account: '',
  components: {
    account_onboarding: {
      enabled: true,
      features: {
        external_account_collection: true,
      },
    },
    payouts_list: { enabled: true },
    payments: { enabled: true },
    balances: { enabled: true },
  },
};
