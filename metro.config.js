const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Fix package resolution issues like expo-modules-core on some setups
config.resolver.unstable_enablePackageExports = false;

module.exports = config;