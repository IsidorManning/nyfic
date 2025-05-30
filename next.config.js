/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/a/**',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
        pathname: '/**',
      }
    ],
  },
  // Enable middleware and server actions
  experimental: {
    serverActions: true,
  },
  // Ensure middleware is enabled
  middleware: {
    // This ensures middleware runs on all routes
    matcher: ['/((?!_next/static|_next/image|favicon.ico|public/).*)'],
  },
}

module.exports = nextConfig 