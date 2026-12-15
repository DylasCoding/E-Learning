const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Keep server dependencies, private data and PostgreSQL files out of Metro.
config.resolver.blockList = [
  ...config.resolver.blockList,
  /(?:^|[\\/])backend(?:[\\/].*)?$/,
];

module.exports = withNativeWind(config, { input: "./src/global.css" });
