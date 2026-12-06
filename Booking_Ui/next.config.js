const apiInternalUrl = process.env.API_INTERNAL_URL;

/** @type {import('next').NextConfig} */
module.exports = {
  output: 'standalone',
  async rewrites() {
    if (!apiInternalUrl) return [];
    return [{ source: '/api/:path*', destination: `${apiInternalUrl}/api/:path*` }];
  }
};
