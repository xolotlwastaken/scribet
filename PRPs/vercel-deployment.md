# Project Requirements Plan: Vercel Deployment

## Overview

Deploy the InfluencerFinder Next.js application to Vercel's cloud platform with production-ready configuration, environment variables, performance optimizations, and monitoring capabilities. This deployment will enable scalable hosting with automatic builds, preview environments, and integrated analytics while maintaining security and performance standards.

---

## All Needed Context

### Documentation & References

- **url**: https://vercel.com/docs
  - **why**: Primary Vercel platform documentation
- **url**: https://vercel.com/docs/frameworks/nextjs
  - **why**: Next.js specific deployment configuration and optimizations
- **url**: https://vercel.com/docs/projects/environment-variables
  - **why**: Environment variable configuration and security best practices
- **url**: https://vercel.com/docs/deployments
  - **why**: Deployment process, preview environments, and rollback procedures
- **url**: https://vercel.com/docs/analytics
  - **why**: Performance monitoring and analytics setup
- **url**: https://vercel.com/docs/security
  - **why**: Security configurations and best practices
- **url**: https://supabase.com/docs/guides/platform/going-to-prod
  - **why**: Supabase production deployment considerations
- **url**: https://nextjs.org/docs/deployment
  - **why**: Next.js deployment optimization and configuration

### Existing Code Patterns

- **file**: influencer-finder/next.config.ts
  - **why**: Current Next.js configuration requiring production optimizations
- **file**: influencer-finder/package.json
  - **why**: Build scripts, dependencies, and project configuration
- **file**: influencer-finder/.env.local.example
  - **why**: Required environment variables and their purposes
- **file**: influencer-finder/.gitignore
  - **why**: Files to exclude from deployment and Vercel integration
- **file**: influencer-finder/src/lib/supabase/client.ts
  - **why**: Client-side Supabase configuration patterns
- **file**: influencer-finder/src/lib/supabase/server.ts
  - **why**: Server-side Supabase configuration for API routes
- **file**: influencer-finder/src/app/layout.tsx
  - **why**: Root layout configuration and metadata setup
- **file**: initial-prompts/vercel-deployment-initial-prompt.md
  - **why**: Complete feature requirements and technical specifications

### Known Gotchas & Environment Specifics

```typescript
// CRITICAL: Environment variables must be configured in Vercel dashboard
// Pattern: NEXT_PUBLIC_* variables are exposed to browser, others are server-only

// GOTCHA: Supabase URLs must include production domain in CORS settings
// Fix: Add production URL to Supabase project CORS configuration

// PATTERN: Next.js 15 with App Router requires specific serverless optimizations
// Example: API routes automatically become Vercel Functions

// SECURITY: Never commit .env.local to repository
// Verified: .gitignore properly excludes environment files

// OPTIMIZATION: Image domains must be configured for next/image optimization
// Current: styles.redditmedia.com configured, may need additional domains

// TYPESCRIPT: Strict mode enabled requires all types to be properly defined
// Pattern: Database types generated from Supabase must be current
```

---

## Implementation Blueprint

### 1. Repository Preparation

#### Pre-deployment Checklist

```bash
# Verify repository status
git status
git log --oneline -5

# Ensure all environment files are properly ignored
cat .gitignore | grep -E "(\.env|vercel)"

# Verify build works locally
npm run build
npm run lint
```

#### Environment File Structure

```bash
# Ensure .env.local.example is comprehensive
# Current variables verified:
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
REDDIT_CLIENT_ID=
REDDIT_CLIENT_SECRET=
REDDIT_USER_AGENT=
NEXT_PUBLIC_APP_URL=
```

### 2. Next.js Configuration Optimization

#### Enhanced `next.config.ts`

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Image optimization configuration
  images: {
    domains: [
      "styles.redditmedia.com",
      // Add production domains for user uploads
      "qvatppfpqsrhxircesaf.supabase.co", // Supabase storage
    ],
    formats: ["image/webp", "image/avif"],
  },

  // Production optimizations
  experimental: {
    optimizeCss: true,
    serverComponentsExternalPackages: ["@supabase/supabase-js"],
  },

  // API route optimization for serverless
  api: {
    bodyParser: {
      sizeLimit: "1mb",
    },
    responseLimit: "8mb",
  },

  // Headers for security and performance
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin",
          },
        ],
      },
    ];
  },

  // Redirects for production
  async redirects() {
    return [
      {
        source: "/dashboard",
        destination: "/dashboard/overview",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
```

### 3. Vercel Configuration Files

#### `vercel.json` (Optional - Advanced Configuration)

```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "installCommand": "npm install",
  "functions": {
    "src/app/api/**/*.ts": {
      "maxDuration": 30
    }
  },
  "regions": ["iad1"],
  "crons": []
}
```

### 4. Environment Variables Configuration

#### Production Environment Setup

```typescript
// Environment variables required in Vercel dashboard:

// Supabase Configuration (Production)
NEXT_PUBLIC_SUPABASE_URL=https://qvatppfpqsrhxircesaf.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=[production_anon_key]
SUPABASE_SERVICE_ROLE_KEY=[production_service_role_key]

// Google Gemini API
GEMINI_API_KEY=[production_gemini_key]

// Reddit API (if different for production)
REDDIT_CLIENT_ID=[production_reddit_client]
REDDIT_CLIENT_SECRET=[production_reddit_secret]
REDDIT_USER_AGENT=InfluencerFinder-Production/1.0

// Application Configuration
NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app
NODE_ENV=production
```

### 5. Database Configuration Updates

#### Supabase Production Configuration

```sql
-- Update CORS settings in Supabase dashboard to include:
-- https://your-domain.vercel.app
-- https://*.vercel.app (for preview deployments)

-- Verify RLS policies work with production URLs
-- Test authentication flows with production domain

-- Update redirect URLs in Auth settings:
-- Add: https://your-domain.vercel.app/auth/callback
-- Add: https://your-domain.vercel.app/auth/login
```

### 6. Performance Optimizations

#### API Route Optimizations

```typescript
// Pattern for optimized API routes (following existing patterns):
// src/app/api/*/route.ts

import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  // Add caching headers for production
  const response = NextResponse.json(data);
  response.headers.set("Cache-Control", "s-maxage=60, stale-while-revalidate");
  return response;
}

// Connection pooling is handled automatically by Vercel Functions
// Database queries are optimized via existing patterns in crm-queries.ts
```

#### Static Asset Optimization

```typescript
// Following existing patterns in layout.tsx:
// Font optimization already configured with Geist fonts
// Image optimization configured in next.config.ts
// CSS optimization through Tailwind CSS production build
```

### 7. Monitoring and Analytics Setup

#### Vercel Analytics Integration

```typescript
// Add to src/app/layout.tsx (following existing pattern):
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-background text-foreground`}
      >
        <ClientRoot>{children}</ClientRoot>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
```

---

## Deployment Process

### Phase 1: Repository Setup (5 minutes)

```bash
# 1. Verify clean repository state
git status
git add .
git commit -m "Prepare for Vercel deployment"
git push origin main

# 2. Verify build works locally
npm run build
npm run start # Test production build locally
```

### Phase 2: Vercel Project Creation (10 minutes)

```bash
# 1. Install Vercel CLI (if not already installed)
npm i -g vercel

# 2. Login and link repository
vercel login
vercel --yes # Follow prompts to link repository

# 3. Configure project settings
# - Framework: Next.js (auto-detected)
# - Build Command: npm run build (default)
# - Install Command: npm install (default)
# - Output Directory: .next (default)
```

### Phase 3: Environment Configuration (15 minutes)

```bash
# Configure environment variables via Vercel dashboard or CLI:
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add GEMINI_API_KEY production
vercel env add REDDIT_CLIENT_ID production
vercel env add REDDIT_CLIENT_SECRET production
vercel env add REDDIT_USER_AGENT production
vercel env add NEXT_PUBLIC_APP_URL production

# Configure preview environment variables (same process with preview flag)
# vercel env add VARIABLE_NAME preview
```

### Phase 4: Production Deployment (5 minutes)

```bash
# Deploy to production
vercel --prod

# Verify deployment
curl -I https://your-domain.vercel.app
curl -I https://your-domain.vercel.app/api/health # If health check exists
```

### Phase 5: Post-Deployment Configuration (10 minutes)

```bash
# 1. Update Supabase settings:
# - Add production domain to CORS
# - Update auth redirect URLs
# - Verify RLS policies work

# 2. Test critical user flows:
# - Authentication (register/login)
# - Dashboard access
# - Influencer search
# - Chat functionality (if implemented)

# 3. Configure custom domain (if required)
vercel domains add your-custom-domain.com
```

---

## Validation Gates

### Pre-Deployment Validation

```bash
# Code quality checks
npm run lint                    # ESLint validation
npm run type-check             # TypeScript compilation
npm run build                  # Production build test
npm run start                  # Local production server test

# Environment validation
node -e "console.log(process.env.NEXT_PUBLIC_SUPABASE_URL ? '✓ Supabase URL configured' : '✗ Missing Supabase URL')"
node -e "console.log(process.env.GEMINI_API_KEY ? '✓ Gemini API configured' : '✗ Missing Gemini API key')"
```

### Post-Deployment Validation

```bash
# Deployment health checks
curl -f https://your-domain.vercel.app/                    # Homepage loads
curl -f https://your-domain.vercel.app/auth/login          # Auth pages accessible
curl -f https://your-domain.vercel.app/api/health          # API health (if exists)

# Performance validation
npm install -g lighthouse
lighthouse https://your-domain.vercel.app --output=json --quiet

# Security validation
npx @vercel/ncc build src/app/api/*/route.ts --minify     # Verify no secrets in build
```

### Integration Testing

```bash
# Database connectivity
node -e "
  const { createClient } = require('@supabase/supabase-js');
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  client.from('business_profiles').select('count').then(r => console.log('DB Connected:', !r.error));
"

# External API connectivity
node -e "
  fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + process.env.GEMINI_API_KEY)
    .then(r => console.log('Gemini API:', r.ok ? 'Connected' : 'Failed'));
"
```

---

## Error Patterns & Troubleshooting

### Common Deployment Issues:

1. **Environment Variable Errors**: Check Vercel dashboard configuration vs. .env.local.example
2. **Build Failures**: Verify TypeScript compilation and dependency compatibility
3. **Database Connection Issues**: Ensure Supabase CORS includes production domain
4. **API Route Timeouts**: Check function timeout limits and database query performance
5. **Authentication Redirects**: Verify Supabase auth redirect URLs include production domain

### Debug Commands:

```bash
# Check deployment logs
vercel logs --follow

# Verify environment variables
vercel env ls

# Test local production build
npm run build && npm run start

# Check function performance
vercel functions logs

# Monitor real-time errors
vercel logs --follow --filter=error
```

### Rollback Procedures:

```bash
# Rollback to previous deployment
vercel rollback

# Deploy specific commit
vercel --prebuilt --confirm

# Emergency domain redirect
vercel domains redirect your-domain.com https://backup-url.com
```

---

## Security Checklist

### Pre-Deployment Security:

- [ ] Verify .env.local is in .gitignore
- [ ] Confirm no secrets in repository history
- [ ] Validate all environment variables are configured in Vercel (not in code)
- [ ] Check Supabase RLS policies are production-ready
- [ ] Verify API routes have proper authentication

### Post-Deployment Security:

- [ ] Test Supabase RLS with production URLs
- [ ] Verify CORS settings restrict to production domains
- [ ] Confirm CSP headers are configured
- [ ] Test authentication flows with production domain
- [ ] Validate API rate limiting is in place

---

## Quality Gates

### Code Quality:

- **ESLint Compliance**: Zero linting errors
- **TypeScript Strict**: All types properly defined
- **Build Success**: Production build completes without errors
- **Test Coverage**: All authentication and core API routes tested

### Performance Standards:

- **Core Web Vitals**: LCP < 2.5s, FID < 100ms, CLS < 0.1
- **API Response Times**: < 500ms for database queries
- **Bundle Size**: < 1MB main bundle, optimal code splitting
- **Image Optimization**: WebP/AVIF formats, proper sizing

### Security Standards:

- **Environment Isolation**: No secrets in client code
- **Authentication**: Proper session handling and redirects
- **Database Security**: RLS policies enforce user isolation
- **Transport Security**: HTTPS only, secure headers configured

---

## Monitoring and Maintenance

### Automated Monitoring:

```typescript
// Health check endpoint (create if needed):
// src/app/api/health/route.ts
export async function GET() {
  const checks = {
    database: await testDatabaseConnection(),
    gemini: await testGeminiAPI(),
    timestamp: new Date().toISOString(),
  };

  return Response.json(checks);
}
```

### Performance Monitoring:

- **Vercel Analytics**: Track page views and user engagement
- **Speed Insights**: Monitor Core Web Vitals
- **Function Logs**: API performance and error tracking
- **Database Monitoring**: Supabase dashboard for query performance

### Alerting Configuration:

- **Deployment Failures**: Vercel webhook to monitoring service
- **Error Rate Spikes**: Function error monitoring
- **Performance Degradation**: Core Web Vitals alerts
- **Database Issues**: Supabase connection monitoring

---

## Confidence Assessment: 9/10

**High Confidence Factors:**

- ✅ Next.js 15 app follows established patterns and best practices
- ✅ Environment variables are properly documented and configured
- ✅ Supabase integration uses SSR patterns compatible with Vercel
- ✅ Build process is standard and well-tested
- ✅ Security patterns (RLS, authentication) are already implemented
- ✅ Existing codebase structure supports serverless deployment
- ✅ Clear documentation and validation procedures provided

**Risk Factors & Mitigation:**

- **External Dependencies**: Supabase and Gemini API availability → Health checks and monitoring
- **Environment Configuration**: Complex environment setup → Detailed checklists and validation
- **First-Time Production**: New production environment → Staging deployment for testing

This PRP provides a comprehensive, actionable roadmap for deploying the InfluencerFinder application to Vercel with production-ready configuration, monitoring, and maintenance procedures.
