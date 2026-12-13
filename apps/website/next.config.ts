import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";
import type { NextConfig } from "next";
import {legacyManagementPaths} from '@daegwang/contracts/management-routes';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    }];
  },
  // Add Korean link-preview crawlers while preserving the installed Next.js defaults.
  htmlLimitedBots: new RegExp(HTML_LIMITED_BOT_UA_RE.source + "|KAKAOTALK|kakaoscrap|Daumoa", "i"),
  transpilePackages: ['@daegwang/contracts', '@daegwang/database', '@daegwang/server', '@daegwang/config', '@daegwang/web-ui', '@daegwang/design-tokens'],
  async rewrites() {
    return {beforeFiles:[],afterFiles:[],fallback:[{source:'/mobile/:path*',destination:'/mobile/index.html'}]};
  },
  async redirects() {
    const ministry = new URL(process.env.MINISTRY_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:3002' : 'https://ministry.daegwangchurch.kr'));
    if (!['https:', 'http:'].includes(ministry.protocol) || ministry.username || ministry.password || ministry.pathname !== '/' || ministry.search || ministry.hash) throw new Error('MINISTRY_URL must be an HTTP(S) origin');
    if (process.env.NEXT_PUBLIC_SITE_URL && ministry.origin === new URL(process.env.NEXT_PUBLIC_SITE_URL).origin) throw new Error('MINISTRY_URL must differ from the website origin');
    const publicMinistry = ministry.origin === 'https://daegwangchurch-ministry.vercel.app' ? 'https://ministry.daegwangchurch.kr' : ministry.origin;
    const redirects = [{ source: '/ministry/:path*', destination: publicMinistry + '/:path*', permanent: publicMinistry === 'https://ministry.daegwangchurch.kr' }];
    if(process.env.UNIFIED_MANAGEMENT_ENABLED==='true')return [...redirects,...legacyManagementPaths.map(([source,destination])=>({source:source+'/:path*',destination:ministry.origin+destination,permanent:false})),{source:'/admin/:path*',destination:ministry.origin+'/',permanent:false}];
    const admin = process.env.ADMIN_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:3001' : undefined);
    if (!admin) return redirects;
    const url = new URL(admin);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('ADMIN_URL must be an HTTP(S) origin');
    const origin = url.origin;
    if (process.env.NEXT_PUBLIC_SITE_URL && origin === new URL(process.env.NEXT_PUBLIC_SITE_URL).origin) throw new Error('ADMIN_URL must differ from the website origin');
    return [...redirects, { source: '/admin/:path*', destination: origin + '/admin/:path*', permanent: false }];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
  images: {
    // Uploaded photos are already resized. Serve originals without Vercel's metered optimizer.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com",
      },
    ],
  },
};

export default nextConfig;
