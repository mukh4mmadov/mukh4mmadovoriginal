const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [
      {
        source: "/mock",
        destination: "/readingmock",
        permanent: true,
      },
      {
        source: "/admin/mock-results",
        destination: "/admin/readingmock-results",
        permanent: true,
      },
      { source: "/writing/premium", destination: "/writing", permanent: true },
      { source: "/support", destination: "/contact", permanent: true },
      { source: "/invite", destination: "/home", permanent: true },
      { source: "/invite/:code", destination: "/home", permanent: true },
      { source: "/admin/writing-premium", destination: "/admin", permanent: true },
      { source: "/admin/donations", destination: "/admin", permanent: true },
      { source: "/admin/invites", destination: "/admin", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=(), payment=(), usb=()",
          },
          {
            key: "Content-Security-Policy-Report-Only",
            value: [
              "default-src 'self'",
              "base-uri 'self'",
              "object-src 'none'",
              "frame-ancestors 'none'",
              "form-action 'self'",
              "script-src 'self' 'unsafe-inline' https://accounts.google.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data: https://fonts.gstatic.com",
              "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://generativelanguage.googleapis.com https://api.openai.com https://openrouter.ai",
              "frame-src 'self' https://accounts.google.com https://*.supabase.co",
              "worker-src 'self' blob:",
              "manifest-src 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': require('path').resolve(__dirname, 'src'),
    };
    return config;
  },
};

module.exports = nextConfig;
