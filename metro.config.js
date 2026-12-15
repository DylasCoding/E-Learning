const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Keep server dependencies, private data and PostgreSQL files out of Metro.
config.resolver.blockList = [
  ...config.resolver.blockList,
  /(?:^|[\\/])backend(?:[\\/].*)?$/,
];

const metro = withNativeWind(config, { input: "./src/global.css" });

// Some Windows emulator transports corrupt chunked multipart bundle responses.
// Keep Expo's middleware and return one bundle without progress frames on opt-in.
if (process.env.NETHOC_ANDROID_SINGLE_BUNDLE === "1") {
  const enhance = metro.server.enhanceMiddleware;
  metro.server.enhanceMiddleware = (middleware, server) => {
    const next = enhance ? enhance(middleware, server) : middleware;
    return (req, res, done) => {
      if (req.url?.includes(".bundle?") && req.url.includes("platform=android") &&
          req.headers.accept?.includes("multipart/mixed")) {
        req.headers.accept = "*/*";
      }
      return next(req, res, done);
    };
  };
}
module.exports = metro;
