const appConfig = {
  apiLimitDefault: 10,
  apiPageDefault: 1,
  accessTokenLifeTime: '6h',
  refreshTokenLifeTime: '7d',
  rateLimit: 10,
  ttl: 60000,
  batchSize: 2,
  environment: {
    development: 'development',
    production: 'production',
    test: 'test',
  },
};

export default appConfig;
