/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Don't bundle openclaw - it's loaded at runtime from the global install
      config.externals = config.externals || [];
      config.externals.push(({ request }, callback) => {
        if (request && request.includes('/openclaw/')) {
          return callback(null, `commonjs ${request}`);
        }
        callback();
      });
    }
    return config;
  },
};

export default nextConfig;
