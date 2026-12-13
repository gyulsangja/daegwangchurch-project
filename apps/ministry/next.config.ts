import type { NextConfig } from 'next';
const config: NextConfig = {
  transpilePackages: ['@daegwang/contracts', '@daegwang/ministry-core', '@daegwang/database'],
  poweredByHeader: false,
  async headers() { return [{ source: '/:path*', headers: [{ key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'no-store' }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'same-origin' }] }]; },
};
export default config;
