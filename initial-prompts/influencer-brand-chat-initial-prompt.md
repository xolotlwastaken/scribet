````markdown
# Influencer-Brand Chat System Feature - Generate PRP

## Feature Request

Implement a real-time chat system that enables continuous communication between brands and influencers after an initial outreach request has been sent. This feature transforms one-time outreach interactions into ongoing conversations, allowing both parties to discuss collaboration details, negotiate terms, and build relationships.

## Context

This feature extends the existing outreach system where:

1. **Brands/SaaS founders** can send outreach requests to influencers (existing functionality)
2. **Influencers** can accept/decline outreach requests (existing functionality)
3. **Both parties** can now engage in continuous dialogue to discuss collaboration details (new functionality)

The chat system is triggered once a brand sends an outreach request, creating a dedicated communication channel between the two parties regardless of whether the influencer initially accepts or declines the request.

## Current System Architecture

- **Frontend**: Next.js 15 app with Supabase auth, TypeScript, Tailwind CSS
- **Backend**: Supabase database with existing outreach and CRM functionality
- **AI**: Google Gemini for content generation and message assistance
- **Auth**: Supabase Auth with Row Level Security (RLS)
- **Real-time**: Supabase Realtime for live updates

## Key Technical Requirements

### Database Changes

- Create new `chat_conversations` table linking outreach records to chat instances
- Create `chat_messages` table for storing individual messages
- Extend existing outreach records to reference chat conversations
- Add message status tracking (sent, delivered, read)
- Support for message types (text, media, system notifications)

### New User Flows

1. **Chat Initiation**:
   - Automatically create chat conversation when outreach request is sent
   - Both brand and influencer gain access to the chat regardless of initial response
   - Chat appears in both parties' dashboards

2. **Brand Chat Experience**:
   - Access chat from CRM dashboard or outreach history
   - Send messages, view conversation history
   - See online status and message read receipts
   - AI-assisted message suggestions for follow-ups

3. **Influencer Chat Experience**:
   - Access chat from influencer dashboard or notifications
   - Respond to brand messages and initiate conversations
   - Manage multiple brand conversations simultaneously
   - Set availability status and auto-responses

4. **Real-time Communication**:
   - Live message delivery and read receipts
   - Typing indicators
   - Push notifications for new messages
   - Mobile-responsive chat interface

### Integration Points

- **Outreach System**: Every outreach request creates a chat conversation
- **CRM Dashboard**: Chat conversations appear in both brand and influencer CRM views
- **Notifications**: In-app and push notifications for new messages
- **AI Integration**: Gemini-powered message suggestions and conversation summaries
- **Business Profiles**: Chat context includes relevant business profile information

## Desired User Experience

### For Brands

```
1. Send outreach request → Chat conversation automatically created
2. Navigate to CRM dashboard → See chat option next to outreach record
3. Click chat → Open dedicated chat interface
4. Send messages → Real-time delivery to influencer
5. Receive responses → Instant notifications and updates
6. Access chat history → All conversations organized by influencer/campaign
```

### For Influencers

```
1. Receive outreach → Notification includes chat access
2. Open influencer dashboard → See new chat conversation
3. Join chat → Respond regardless of initial accept/decline decision
4. Manage conversations → Multiple brand chats in organized interface
5. Set status → Available/busy indicators for brands
6. Receive notifications → Real-time alerts for new messages
```

### Unified Chat Interface

```
1. Clean, modern chat UI similar to Slack/Discord
2. Message threading and conversation organization
3. File sharing capabilities for media/documents
4. Search functionality within conversations
5. Message reactions and status indicators
6. Mobile-optimized responsive design
```

## Success Metrics

- Chat conversations are automatically created for every outreach request
- Both brands and influencers can seamlessly access and use the chat system
- Real-time message delivery with minimal latency
- High engagement rates in chat conversations
- Reduced response times compared to email-based outreach
- Mobile-responsive chat experience across all devices
- Clear conversation organization and history management

## Technical Considerations

- **Real-time Performance**: Efficient WebSocket connections via Supabase Realtime
- **Scalability**: Handle multiple concurrent conversations per user
- **Message Storage**: Optimized database queries for chat history
- **Security**: Proper RLS policies ensuring users only access their conversations
- **Mobile Experience**: Touch-friendly interface with offline message queuing
- **Notification System**: Smart notification batching to avoid spam
- **Data Privacy**: Secure message encryption and data retention policies

## Integration Requirements

### Database Schema
- Link chat conversations to existing outreach records
- Support for conversation metadata (last read, participant status)
- Message threading and reply functionality
- File attachment support and storage integration

### UI Components
- Reusable chat components across brand and influencer interfaces
- Integration with existing dashboard layouts
- Notification badges and unread message counters
- Chat history search and filtering capabilities

### API Endpoints
- RESTful API for chat operations (create, read, update)
- WebSocket integration for real-time messaging
- File upload endpoints for media sharing
- Push notification service integration

## Implementation Priority

1. **Phase 1**: Basic chat system with text messaging and conversation creation
2. **Phase 2**: Real-time features (live updates, typing indicators, read receipts)
3. **Phase 3**: Enhanced features (file sharing, message search, AI assistance)
4. **Phase 4**: Advanced functionality (message threading, conversation archiving, analytics)

## Future Enhancements

- **AI Message Assistant**: Gemini-powered response suggestions and conversation summaries
- **Video/Voice Calls**: Integration with WebRTC for voice and video communication
- **Conversation Templates**: Pre-built message templates for common scenarios
- **Chat Analytics**: Conversation metrics and engagement tracking
- **Team Collaboration**: Multiple team members participating in brand-side conversations
- **Integration Hub**: Connect with external tools (Slack, Discord, email)

Please generate a comprehensive PRP following the established template that covers:

- Detailed database schema for chat conversations and messages
- Complete user flows and UI components for both brands and influencers
- Real-time messaging implementation with Supabase Realtime
- Security considerations and RLS policies for chat data
- Mobile-responsive chat interface design
- Integration with existing outreach and CRM systems
- Notification system for new messages and chat events
- Step-by-step implementation tasks with clear priorities
- Comprehensive testing strategy for real-time functionality
- Performance optimization for concurrent conversations

````
