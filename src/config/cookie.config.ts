export const cookieConfig = {
  httpOnly: true,
  secure: true,
  path:
    process.env.NODE_ENV === 'test'
      ? '/auth/refresh-token'
      : '/api/auth/refresh-token',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};
