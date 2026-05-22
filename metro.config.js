const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Support for react-native-webrtc
config.resolver.assetExts.push('aar');

module.exports = config;
