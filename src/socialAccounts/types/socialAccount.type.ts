export const SocialAccountType = {
  GOOGLE: 'Google',
  FACEBOOK: 'Facebook',
} as const;

export type SocialAccountType =
  (typeof SocialAccountType)[keyof typeof SocialAccountType];
