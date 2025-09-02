# Scribet MVP - Deployment & Production Guide

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm/yarn
- Supabase account and project
- Google AI API key

### Setup Steps

1. **Clone and Install**
```bash
git clone <repository-url>
cd scribet
npm install
```

2. **Environment Configuration**
```bash
cp .env.example .env.local
# Edit .env.local with your actual API keys
```

3. **Database Setup**
```bash
# Run migrations in your Supabase project
# Execute the SQL files in /supabase/migrations/
```

4. **Development**
```bash
npm run dev
# Open http://localhost:3000
```

5. **Production Build**
```bash
npm run build
npm start
```

## 📁 Project Structure

```
scribet/
├── src/
│   ├── app/                    # Next.js 14 App Router pages
│   │   ├── api/               # API routes
│   │   ├── auth/              # Authentication pages
│   │   ├── dashboard/         # Main dashboard
│   │   ├── folders/           # Folder management
│   │   ├── record/            # Audio recording
│   │   └── transcripts/       # Transcript viewing
│   ├── components/            # Reusable UI components
│   │   ├── auth/              # Authentication components
│   │   ├── chat/              # RAG chat interface
│   │   ├── recording/         # Audio recording controls
│   │   └── ui/                # Base UI components
│   ├── lib/                   # Core business logic
│   │   ├── audio/             # Audio processing
│   │   ├── chat/              # RAG chat system
│   │   ├── supabase/          # Database client
│   │   ├── transcription/     # Speech-to-text & embeddings
│   │   └── vector/            # Vector similarity search
│   └── types/                 # TypeScript definitions
├── supabase/                  # Supabase configuration
│   ├── functions/             # Edge Functions
│   └── migrations/            # Database schema
└── PRPs/                      # Project Requirements & Planning
```

## 🛠 Core Features Implemented

### ✅ Phase 1: Foundation
- Next.js 14 with App Router
- TypeScript configuration
- Tailwind CSS styling
- Supabase integration
- Authentication system

### ✅ Phase 2: Audio Recording
- WebRTC audio capture
- Real-time level monitoring
- Audio file processing
- Recording controls UI

### ✅ Phase 3: Transcription System
- Google Speech-to-Text integration
- Chunking strategy for long audio
- Embedding generation
- Vector database storage

### ✅ Phase 4: Vector Search
- Similarity search implementation
- Chunk-based retrieval
- Confidence scoring
- Text fallback search

### ✅ Phase 5: Folder Organization
- Hierarchical folder structure
- Transcript categorization
- Folder-scoped operations
- Bulk management

### ✅ Phase 6: RAG Chat System
- Google Gemini integration
- Context-aware responses
- Citation system
- Conversation management
- Real-time chat interface

### ✅ Phase 7: Production Polish
- API route implementation
- Error boundary handling
- Loading states
- Environment configuration

## 🔧 Configuration

### Required Environment Variables
```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Google AI
GOOGLE_AI_API_KEY=your_google_ai_key
NEXT_PUBLIC_GOOGLE_AI_API_KEY=your_google_ai_key
```

### Database Tables
- `users` - User accounts and profiles
- `folders` - Folder organization
- `transcripts` - Audio transcript records
- `transcript_chunks` - Vector-embedded content chunks
- `conversations` - Chat conversation metadata
- `messages` - Individual chat messages

## 🚀 Deployment Options

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Configure environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Manual Deployment
```bash
# Build for production
npm run build

# Start production server
npm start
```

### Docker Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 📊 Usage Analytics

The application tracks:
- Recording sessions
- Transcription accuracy
- Chat interactions
- Search queries
- User engagement

## 🔒 Security Features

- Row Level Security (RLS) on all tables
- API key protection
- User authentication required
- Input validation and sanitization
- Error handling and logging

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage

# E2E tests
npm run test:e2e
```

## 📝 API Documentation

### Endpoints
- `POST /api/chat` - Send chat messages
- `GET /api/chat` - Get conversation history
- `POST /api/conversations` - Create conversations
- `GET /api/conversations` - List conversations
- `POST /api/search` - Vector similarity search

## 🎯 Next Steps for Production

1. **Performance Optimization**
   - Implement caching strategies
   - Optimize bundle size
   - Add CDN for static assets

2. **Monitoring & Analytics**
   - Add error tracking (Sentry)
   - User analytics (PostHog)
   - Performance monitoring

3. **Advanced Features**
   - Multi-language support
   - Advanced search filters
   - Export functionality
   - Team collaboration

4. **Scaling Considerations**
   - Database indexing
   - Background job processing
   - Rate limiting
   - CDN integration

## 🐛 Troubleshooting

### Common Issues
1. **Audio not recording**: Check microphone permissions
2. **Transcription fails**: Verify Google AI API key
3. **Chat not working**: Check Supabase connection
4. **Build errors**: Ensure all dependencies installed

### Debug Mode
Set `NODE_ENV=development` for detailed error messages and development tools.

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📞 Support

For issues and questions:
- GitHub Issues: [Repository Issues](link-to-issues)
- Documentation: [Wiki](link-to-wiki)
- Email: support@scribet.app
