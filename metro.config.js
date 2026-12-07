const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Production bundles: strip console.log/info/debug calls (app and libraries).
// console.warn/error stay for crash diagnostics; the app's own logger is
// already __DEV__-only (src/utils/logger.ts). Only applies when minifying.
config.transformer.minifierConfig = {
  ...config.transformer.minifierConfig,
  compress: {
    ...(config.transformer.minifierConfig?.compress ?? {}),
    pure_funcs: ['console.log', 'console.info', 'console.debug'],
  },
};

module.exports = withNativeWind(config, { input: './src/global.css' });
