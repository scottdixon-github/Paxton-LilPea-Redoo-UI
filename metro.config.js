const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Increase memory limit for Metro bundler
config.maxWorkers = 2;
config.resetCache = true;

module.exports = config;
