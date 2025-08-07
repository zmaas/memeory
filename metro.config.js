const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// add pytorch mobile model extensions
// config.resolver.assetExts.push('pte');
// config.resolver.assetExts.push('bin');

module.exports = config;
