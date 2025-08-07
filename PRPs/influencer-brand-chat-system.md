# Project Requirements Plan: Influencer-Brand Chat System

## Purpose

Enable real-time, continuous communication between brands and influencers after an initial outreach request, transforming one-time interactions into ongoing collaborative conversations for negotiation, discussion, and relationship building.

## Core Principles

1. **Context is King**: Build upon existing outreach and CRM systems seamlessly
2. **Real-time First**: Leverage Supabase Realtime for instant communication
3. **Mobile Responsive**: Touch-friendly chat interface across all devices
4. **Security Focused**: Proper RLS policies and conversation isolation
5. **Progressive Enhancement**: Start simple, validate, then add advanced features

---

## Goal

Create a modern, Discord/Slack-style chat system that automatically connects brands and influencers once an outreach request is initiated, enabling continuous dialogue regardless of initial response status.

## Why

- **Business Value**: Transforms platform from discovery tool to relationship management hub
- **User Impact**: Reduces email friction and enables real-time negotiation
- **Market Differentiation**: Creates sticky engagement between platform users
- **Problems Solved**: Eliminates email back-and-forth, centralizes conversations, improves response rates

## What

A real-time chat system with:

- Automatic conversation creation on outreach requests
- Instant messaging with typing indicators and read receipts
- Mobile-responsive chat interface for both brands and influencers
- Integration with existing CRM and outreach workflows
- Message search and conversation history
- File sharing capabilities for collaboration assets

### Success Criteria

- [ ] Chat conversations automatically created for every outreach request
- [ ] Real-time message delivery with under 1-second latency
- [ ] Both brands and influencers can access chat from their dashboards
- [ ] Mobile-responsive chat interface with smooth scrolling and input
- [ ] Message history persists and is searchable
- [ ] Typing indicators and read receipts work reliably
- [ ] Integration with existing outreach system maintains functionality
- [ ] All TypeScript types and interfaces properly defined
- [ ] Security isolation prevents cross-conversation access

---

## All Needed Context

### Documentation & References

```yaml
# MUST READ - Include these in your context window
- file: src/app/api/outreach/route.ts
  why: Existing outreach creation patterns and API structure

- file: src/lib/supabase/crm-queries.ts
  why: Database query patterns and authentication handling

- file: src/components/crm/CRMDashboard.tsx
  why: UI patterns and component integration approaches

- file: src/types/database.ts
  why: Existing database schema and type definitions

- file: src/types/influencer.ts
  why: CRM and outreach type patterns

- file: supabase/migrations/20250126_crm_tables.sql
  why: Current database schema and RLS policy patterns

- url: https://supabase.com/docs/guides/realtime
  why: Real-time messaging implementation patterns

- url: https://supabase.com/docs/guides/realtime/postgres-changes
  why: Database change subscriptions for message updates

- url: https://nextjs.org/docs/app/building-your-application/data-fetching/forms-and-mutations
  why: Server actions for message sending and status updates
```

### Current Codebase Structure

```bash
src/
├── app/
│   ├── dashboard/
│   │   ├── brand/[id]/
│   │   │   └── outreach/[influencerId]/page.tsx    # Individual outreach relationship
│   │   └── influencer/
│   │       └── requests/page.tsx                   # Incoming outreach requests
│   ├── api/
│   │   ├── outreach/
│   │   │   ├── route.ts                           # Outreach CRUD operations
│   │   │   └── influencer/route.ts                # Influencer-specific outreach
│   └── globals.css                                 # Slate gray/blue theme system
├── components/
│   ├── crm/
│   │   ├── CRMDashboard.tsx                       # Existing CRM interface
│   │   ├── InfluencerStatusCard.tsx               # Status management
│   │   └── StatusUpdateDialog.tsx                 # Status updates
│   ├── influencer/
│   │   └── OutreachNotification.tsx               # Request notifications
│   └── ui/                                        # shadcn/ui components
├── types/
│   ├── database.ts                                # Database type definitions
│   └── influencer.ts                             # CRM and outreach types
├── lib/
│   ├── supabase/
│   │   ├── client.ts                              # Browser client setup
│   │   ├── server.ts                              # Server client setup
│   │   └── crm-queries.ts                         # CRM data operations
└── hooks/
    └── useCRMData.ts                              # CRM state management
```

### Desired Codebase Structure (additions)

```bash
src/
├── app/
│   ├── dashboard/
│   │   ├── brand/[id]/
│   │   │   └── chat/[conversationId]/page.tsx     # Brand chat interface
│   │   └── influencer/
│   │       └── chat/[conversationId]/page.tsx     # Influencer chat interface
│   ├── api/
│   │   ├── chat/
│   │   │   ├── conversations/route.ts             # Conversation CRUD
│   │   │   ├── messages/route.ts                  # Message operations
│   │   │   └── [conversationId]/
│   │   │       ├── messages/route.ts              # Conversation-specific messages
│   │   │       └── typing/route.ts                # Typing indicators
├── components/
│   └── chat/
│       ├── ChatInterface.tsx                      # Main chat UI component
│       ├── MessageList.tsx                        # Message display
│       ├── MessageInput.tsx                       # Message composition
│       ├── TypingIndicator.tsx                    # Shows typing status
│       ├── MessageBubble.tsx                      # Individual message
│       ├── ConversationList.tsx                   # Sidebar with conversations
│       └── ChatNotificationBadge.tsx              # Unread message indicator
├── hooks/
│   ├── useChatMessages.ts                         # Real-time message management
│   ├── useChatConversations.ts                    # Conversation list management
│   └── useTypingIndicator.ts                      # Typing status management
└── lib/
    └── supabase/
        └── chat-queries.ts                        # Chat-specific database operations
```

### Backend Database Schema Context

```sql
-- Existing user_outreach table (from 20250126_crm_tables.sql)
CREATE TABLE user_outreach (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    influencer_id UUID NOT NULL REFERENCES influencers(id) ON DELETE CASCADE,
    business_profile_id UUID REFERENCES business_profiles(id),
    status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'replied', 'ignored', 'interested')),
    message_content TEXT,
    notes TEXT,
    contacted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- New chat tables to add
CREATE TABLE chat_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outreach_id UUID NOT NULL REFERENCES user_outreach(id) ON DELETE CASCADE,
    brand_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    influencer_id UUID NOT NULL REFERENCES influencers(id) ON DELETE CASCADE,
    last_message_id UUID,
    last_message_at TIMESTAMP WITH TIME ZONE,
    brand_last_read_at TIMESTAMP WITH TIME ZONE,
    influencer_last_read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    sender_type VARCHAR(20) NOT NULL CHECK (sender_type IN ('brand', 'influencer')),
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text' CHECK (message_type IN ('text', 'file', 'system')),
    file_url TEXT,
    file_name TEXT,
    file_size INTEGER,
    is_edited BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_chat_conversations_outreach ON chat_conversations(outreach_id);
CREATE INDEX idx_chat_conversations_brand_user ON chat_conversations(brand_user_id);
CREATE INDEX idx_chat_conversations_influencer ON chat_conversations(influencer_id);
CREATE INDEX idx_chat_messages_conversation ON chat_messages(conversation_id);
CREATE INDEX idx_chat_messages_created_at ON chat_messages(created_at DESC);
```

### TypeScript Type Definitions

```typescript
// Add to types/database.ts
export interface Database {
  public: {
    Tables: {
      // ... existing tables
      chat_conversations: {
        Row: {
          id: string
          outreach_id: string
          brand_user_id: string
          influencer_id: string
          last_message_id: string | null
          last_message_at: string | null
          brand_last_read_at: string | null
          influencer_last_read_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          outreach_id: string
          brand_user_id: string
          influencer_id: string
          last_message_id?: string | null
          last_message_at?: string | null
          brand_last_read_at?: string | null
          influencer_last_read_at?: string | null
        }
        Update: {
          last_message_id?: string | null
          last_message_at?: string | null
          brand_last_read_at?: string | null
          influencer_last_read_at?: string | null
        }
      }
      chat_messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string
          sender_type: 'brand' | 'influencer'
          content: string
          message_type: 'text' | 'file' | 'system'
          file_url: string | null
          file_name: string | null
          file_size: number | null
          is_edited: boolean
          edited_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          sender_id: string
          sender_type: 'brand' | 'influencer'
          content: string
          message_type?: 'text' | 'file' | 'system'
          file_url?: string | null
          file_name?: string | null
          file_size?: number | null
          is_edited?: boolean
        }
        Update: {
          content?: string
          is_edited?: boolean
          edited_at?: string | null
        }
      }
    }
  }
}

// Add to types/chat.ts
export type ChatConversation = Database['public']['Tables']['chat_conversations']['Row']
export type ChatMessage = Database['public']['Tables']['chat_messages']['Row']
export type ChatMessageInsert = Database['public']['Tables']['chat_messages']['Insert']
export type ChatConversationInsert = Database['public']['Tables']['chat_conversations']['Insert']

export interface ChatConversationWithDetails extends ChatConversation {
  outreach: OutreachRecord & {
    influencer: Influencer
    business_profile?: BusinessProfile
  }
  unread_count?: number
  last_message?: ChatMessage
}

export interface ChatMessageWithSender extends ChatMessage {
  sender: {
    id: string
    email: string
    user_metadata: {
      display_name?: string
      avatar_url?: string
    }
  }
}

export interface TypingStatus {
  conversation_id: string
  user_id: string
  user_type: 'brand' | 'influencer'
  is_typing: boolean
  updated_at: string
}
```

### Environment Configuration

```bash
# Existing environment variables (already configured)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=

# Additional environment variables for chat features
NEXT_PUBLIC_CHAT_MESSAGE_LIMIT=50
NEXT_PUBLIC_TYPING_TIMEOUT=3000
NEXT_PUBLIC_MESSAGE_MAX_LENGTH=2000
```

### Known Gotchas & Library Quirks

```typescript
// CRITICAL: Supabase Realtime requires channel subscription management
// Example: Proper cleanup of subscriptions to prevent memory leaks

// GOTCHA: Typing indicators need careful debouncing to avoid spam
// Pattern: Use setTimeout with cleanup on component unmount

// PERFORMANCE: Message pagination is essential for large conversations
// Example: Load last 50 messages initially, infinite scroll for history

// SECURITY: RLS policies must handle both brand and influencer access
// Pattern: Use composite policies based on conversation participants

// MOBILE: Touch scrolling and virtual keyboard handling
// Example: Auto-scroll to bottom on new messages, maintain scroll position

// REALTIME: Handle connection drops and reconnection gracefully
// Pattern: Show connection status and retry mechanisms
```

---

## Implementation Blueprint

### Data Models and Structure

```typescript
// Chat conversation management
export interface ChatState {
  conversations: ChatConversationWithDetails[]
  currentConversation: ChatConversationWithDetails | null
  messages: ChatMessage[]
  isLoading: boolean
  isConnected: boolean
  typingUsers: TypingStatus[]
}

// Message sending operations
export interface MessageOperations {
  sendMessage: (content: string, type?: 'text' | 'file') => Promise<void>
  editMessage: (messageId: string, newContent: string) => Promise<void>
  markAsRead: (conversationId: string) => Promise<void>
  setTyping: (isTyping: boolean) => void
}

// Chat UI state management
export interface ChatUIState {
  isComposing: boolean
  replyToMessage: ChatMessage | null
  showEmojiPicker: boolean
  searchQuery: string
  filteredMessages: ChatMessage[]
}
```

### Task Implementation Order

```yaml
Task 1: Database Schema Setup
CREATE supabase/migrations/20250808_chat_system.sql:
  - ADD chat_conversations table with proper foreign keys
  - ADD chat_messages table with sender tracking
  - CREATE RLS policies for conversation participants
  - ADD indexes for performance optimization

Task 2: Chat API Routes
CREATE src/app/api/chat/ directory:
  - conversations/route.ts: List and create conversations
  - messages/route.ts: Send and retrieve messages
  - [conversationId]/messages/route.ts: Conversation-specific messages
  - [conversationId]/typing/route.ts: Typing indicator management

Task 3: Chat Database Queries
CREATE src/lib/supabase/chat-queries.ts:
  - FOLLOW pattern from: crm-queries.ts
  - ADD functions: getConversations, sendMessage, markAsRead
  - INCLUDE proper error handling and type safety

Task 4: Real-time Chat Hooks
CREATE src/hooks/useChatMessages.ts:
  - IMPLEMENT Supabase Realtime subscriptions
  - HANDLE message insertion, updates, and typing indicators
  - INCLUDE connection status management

Task 5: Chat UI Components
CREATE src/components/chat/ directory:
  - ChatInterface.tsx: Main chat layout container
  - MessageList.tsx: Scrollable message history
  - MessageInput.tsx: Text input with send button
  - ConversationList.tsx: Sidebar with conversation list

Task 6: Automatic Conversation Creation
MODIFY src/app/api/outreach/route.ts:
  - ADD conversation creation on outreach POST
  - ENSURE conversation linking to outreach record
  - MAINTAIN existing functionality

Task 7: Chat Pages Implementation
CREATE chat page routes:
  - src/app/dashboard/brand/[id]/chat/[conversationId]/page.tsx
  - src/app/dashboard/influencer/chat/[conversationId]/page.tsx
  - INTEGRATE with existing dashboard layouts

Task 8: CRM Integration
MODIFY src/components/crm/InfluencerStatusCard.tsx:
  - ADD "Open Chat" button next to outreach records
  - LINK to appropriate chat conversation
  - SHOW unread message indicators
```

### Per Task Pseudocode

```typescript
// Task 1: Database Migration
-- Migration: 20250808_chat_system.sql
CREATE TABLE chat_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outreach_id UUID NOT NULL REFERENCES user_outreach(id) ON DELETE CASCADE,
    brand_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    influencer_id UUID NOT NULL REFERENCES influencers(id) ON DELETE CASCADE,
    last_message_at TIMESTAMP WITH TIME ZONE,
    brand_last_read_at TIMESTAMP WITH TIME ZONE,
    influencer_last_read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS Policies for conversation access
CREATE POLICY "Users can access their conversations"
    ON chat_conversations FOR ALL
    USING (
        auth.uid() = brand_user_id OR 
        auth.uid() IN (
            SELECT user_id FROM verified_influencer_profiles 
            WHERE id = influencer_id
        )
    );

// Task 3: Chat Queries Implementation
export class ChatQueries {
  constructor() {
    this.supabase = createClient()
  }

  async getConversations(userType: 'brand' | 'influencer'): Promise<ChatConversationWithDetails[]> {
    const { data: session } = await this.supabase.auth.getSession()
    if (!session.session?.user) throw new Error('User not authenticated')

    let query = this.supabase
      .from('chat_conversations')
      .select(`
        *,
        outreach:user_outreach!inner(
          *,
          influencer:influencers(*),
          business_profile:business_profiles(*)
        )
      `)
      .order('last_message_at', { ascending: false })

    if (userType === 'brand') {
      query = query.eq('brand_user_id', session.session.user.id)
    } else {
      // For influencer, match through verified profiles
      query = query.eq('influencer_id', session.session.user.id)
    }

    const { data, error } = await query
    if (error) throw error
    return data as ChatConversationWithDetails[]
  }

  async sendMessage(conversationId: string, content: string, senderType: 'brand' | 'influencer'): Promise<ChatMessage> {
    const { data: session } = await this.supabase.auth.getSession()
    if (!session.session?.user) throw new Error('User not authenticated')

    const { data, error } = await this.supabase
      .from('chat_messages')
      .insert({
        conversation_id: conversationId,
        sender_id: session.session.user.id,
        sender_type: senderType,
        content: content.trim()
      })
      .select()
      .single()

    if (error) throw error

    // Update conversation last_message_at
    await this.supabase
      .from('chat_conversations')
      .update({ 
        last_message_at: new Date().toISOString(),
        last_message_id: data.id
      })
      .eq('id', conversationId)

    return data as ChatMessage
  }
}

// Task 4: Real-time Messages Hook
export function useChatMessages(conversationId: string | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isConnected, setIsConnected] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    if (!conversationId) return

    // Fetch initial messages
    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(50)

      if (error) {
        console.error('Error fetching messages:', error)
      } else {
        setMessages(data || [])
      }
      setIsLoading(false)
    }

    fetchMessages()

    // Subscribe to new messages
    const channel = supabase
      .channel(`conversation:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          setMessages(prev => [...prev, payload.new as ChatMessage])
        }
      )
      .on('presence', { event: 'sync' }, () => {
        setIsConnected(true)
      })
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED')
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [conversationId])

  return { messages, isLoading, isConnected }
}

// Task 5: Chat Interface Component
export function ChatInterface({ 
  conversationId, 
  userType 
}: { 
  conversationId: string
  userType: 'brand' | 'influencer'
}) {
  const { messages, isLoading, isConnected } = useChatMessages(conversationId)
  const [newMessage, setNewMessage] = useState('')
  const [isSending, setIsSending] = useState(false)
  const chatQueries = new ChatQueries()

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || isSending) return

    setIsSending(true)
    try {
      await chatQueries.sendMessage(conversationId, newMessage, userType)
      setNewMessage('')
    } catch (error) {
      console.error('Failed to send message:', error)
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Connection status indicator */}
      <div className={`px-4 py-2 text-sm ${isConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
        {isConnected ? 'Connected' : 'Reconnecting...'}
      </div>

      {/* Message list */}
      <MessageList 
        messages={messages}
        isLoading={isLoading}
        currentUserId={/* current user id */}
      />

      {/* Message input */}
      <MessageInput 
        value={newMessage}
        onChange={setNewMessage}
        onSend={handleSendMessage}
        isSending={isSending}
        placeholder="Type your message..."
      />
    </div>
  )
}

// Task 6: Outreach Integration
// MODIFY src/app/api/outreach/route.ts POST method
export async function POST(request: Request) {
  // ... existing outreach creation logic ...

  // ADD: Create chat conversation automatically
  if (outreachRecord) {
    const { data: conversation, error: chatError } = await supabase
      .from('chat_conversations')
      .insert({
        outreach_id: outreachRecord.id,
        brand_user_id: user.id,
        influencer_id: influencer_id
      })
      .select()
      .single()

    if (chatError) {
      console.error('Failed to create chat conversation:', chatError)
      // Don't fail the outreach creation, just log the error
    } else {
      console.log('Chat conversation created:', conversation.id)
    }
  }

  // ... rest of existing logic ...
}
```

### Integration Points

```yaml
DATABASE:
  - migration: "20250808_chat_system.sql"
  - indexes: "Conversation and message performance optimization"
  - rls: "Participant-based access control"

API_ROUTES:
  - extend: "src/app/api/outreach/route.ts with conversation creation"
  - add: "src/app/api/chat/ directory with message operations"
  - pattern: "Follow existing auth and error handling patterns"

REALTIME:
  - integrate: "Supabase Realtime for message delivery"
  - add: "Typing indicators and connection status"
  - pattern: "Channel subscriptions with proper cleanup"

CRM_INTEGRATION:
  - modify: "src/components/crm/InfluencerStatusCard.tsx"
  - add: "Chat access buttons and unread indicators"
  - pattern: "Maintain existing CRM functionality"

NAVIGATION:
  - add: "Chat routes under brand and influencer dashboards"
  - integrate: "Conversation access from outreach records"
  - pattern: "Follow existing dashboard navigation structure"
```

---

## Validation Loop

### Level 1: Syntax & Style

```bash
# Run these FIRST - fix any errors before proceeding
npm run lint                             # Check ESLint rules
npm run type-check                       # TypeScript compilation
npx prettier --check "src/**/*.{ts,tsx}" # Code formatting

# Expected: No errors. If errors, READ the error and fix.
```

### Level 2: Database & Migration Tests

```bash
# Validate database setup
supabase db push                         # Apply chat system migration
supabase gen types typescript --local > src/types/database.ts # Generate types

# Test RLS policies for chat access
psql -h localhost -p 5432 -U postgres -d postgres -c "
  SET auth.uid = 'brand-user-id';
  SELECT * FROM chat_conversations WHERE brand_user_id = 'other-user-id';
"
# Expected: Empty result (RLS blocking cross-user access)

# Test conversation creation
psql -h localhost -p 5432 -U postgres -d postgres -c "
  INSERT INTO chat_conversations (outreach_id, brand_user_id, influencer_id) 
  VALUES ('test-outreach-id', 'test-brand-id', 'test-influencer-id');
"
# Expected: Successful insertion with proper foreign key constraints
```

### Level 3: Real-time Connection Tests

```bash
# Start development server
npm run dev

# Test Supabase Realtime connection
# Manual test: Open browser console and verify channel subscriptions
curl -X POST http://localhost:3000/api/chat/messages \
  -H "Content-Type: application/json" \
  -d '{"conversation_id": "test-id", "content": "test message"}'
# Expected: Message appears in real-time without page refresh
```

### Level 4: Chat Functionality Tests

```bash
# Test message sending and receiving
# Manual test in browser:
# 1. Open chat conversation in two browser windows (brand and influencer)
# 2. Send message from brand side
# 3. Verify immediate delivery to influencer side
# 4. Test typing indicators
# 5. Verify read receipts update correctly

# Test conversation creation integration
# Manual test:
# 1. Send outreach request from brand dashboard
# 2. Verify chat conversation is created automatically
# 3. Access chat from both brand and influencer dashboards
# Expected: Seamless conversation access from outreach records
```

### Level 5: Mobile & Performance Tests

```bash
# Test mobile responsiveness
# Manual test: Open chat on mobile device
# 1. Verify touch scrolling works smoothly
# 2. Test virtual keyboard behavior
# 3. Verify message input expands properly
# 4. Test typing and sending on touch interface

# Performance testing
# Manual test: Load conversation with 100+ messages
# 1. Verify smooth scrolling performance
# 2. Test message pagination
# 3. Verify real-time updates don't cause lag
# Expected: Smooth performance across device types
```

---

## Validation Gates (Executable Steps)

### Development Commands

```bash
# Navigate to the influencer-finder directory
cd influencer-finder

# Install any new dependencies
npm install

# Development and validation commands
npm run dev
npm run lint
npm run type-check
npm run build

# Supabase commands for chat system
npx supabase db push
npx supabase gen types typescript --local > src/types/database.ts
```

### Database Setup Commands

```bash
# Apply chat system migration
npx supabase db push

# Verify tables created correctly
npx supabase db inspect

# Test RLS policies
npx supabase db test
```

### Quality Validation Steps

1. **Type Safety**: `npm run type-check` passes without errors
2. **Real-time Messaging**: Messages deliver instantly between users
3. **Conversation Creation**: Chat automatically created on outreach requests
4. **Mobile Experience**: Touch-friendly interface with proper keyboard handling
5. **Security**: RLS policies prevent unauthorized conversation access
6. **Performance**: Smooth scrolling with 50+ messages loaded
7. **Integration**: Existing CRM and outreach functionality unchanged
8. **Connection Handling**: Graceful reconnection on network issues

---

## ✅ Quality Checklist

- [ ] Includes all relevant context from existing outreach and CRM systems
- [ ] References database schema and RLS patterns from current codebase
- [ ] Follows Next.js 15 App Router and Supabase Realtime patterns
- [ ] Implements proper conversation participant security
- [ ] Defines comprehensive TypeScript types and interfaces
- [ ] Covers real-time messaging with typing indicators and read receipts
- [ ] Includes mobile-responsive chat interface requirements
- [ ] Provides clear component structure and data flow
- [ ] Addresses integration with existing outreach workflow
- [ ] Contains detailed validation commands for real-time functionality
- [ ] Implements proper error handling and connection management
- [ ] Ensures compatibility with existing CRM dashboard

---

## Known Gotchas & Important Notes

1. **Supabase Realtime Limits**: Free tier has connection limits; implement proper channel cleanup
2. **Message Pagination**: Essential for performance with large conversation histories
3. **Mobile Keyboard**: iOS Safari keyboard behavior requires special handling for message input
4. **RLS Complexity**: Chat participants need access through outreach relationship chains
5. **Typing Indicators**: Debounce properly to avoid excessive database updates
6. **File Uploads**: Consider Supabase Storage integration for media sharing
7. **Message Ordering**: Use database timestamps, not client timestamps for ordering
8. **Connection Status**: Show clear indicators when real-time connection is lost
9. **Conversation Cleanup**: Consider archiving old conversations for performance

---

## Error Patterns & Troubleshooting

### Common Issues:

1. **Real-time Connection Failures**: Check channel subscription cleanup and API limits
2. **RLS Policy Errors**: Verify conversation participant relationships in policies
3. **Message Delivery Issues**: Check foreign key constraints and table permissions
4. **Mobile Scroll Problems**: Verify CSS touch-action and overflow properties
5. **Type Errors**: Ensure database types match migration schema exactly

### Debug Commands:

```bash
# Check Supabase real-time status
npx supabase realtime logs

# Monitor database activity
npx supabase logs --level debug

# Verify RLS policies
npx supabase db inspect --schema public --table chat_conversations
```

---

## Final Validation Checklist

- [ ] Database migration runs successfully: `supabase db push`
- [ ] All TypeScript compiles: `npm run type-check`
- [ ] No linting errors: `npm run lint`
- [ ] Real-time message delivery works under 1 second
- [ ] Chat conversations created automatically on outreach
- [ ] Both brand and influencer can access their conversations
- [ ] RLS policies prevent unauthorized conversation access
- [ ] Mobile-responsive interface works on touch devices
- [ ] Typing indicators and read receipts function correctly
- [ ] Integration with existing CRM maintains functionality
- [ ] Connection status indicators work properly
- [ ] Message history pagination performs well
- [ ] Search functionality works across conversation history
- [ ] UI follows existing slate gray/electric blue design system

---

## Confidence Assessment: 8/10

**High Confidence Factors:**

- ✅ Clear integration path with existing outreach system
- ✅ Well-established Supabase Realtime patterns available
- ✅ Existing authentication and RLS patterns to follow
- ✅ Comprehensive understanding of current database schema
- ✅ Mobile-first responsive design patterns in place

**Risk Factors & Mitigation:**

- **Real-time Complexity**: Supabase Realtime has learning curve → Start with basic messaging, add features incrementally
- **Mobile Performance**: Chat interfaces can be resource-intensive → Implement message pagination and virtualization
- **Security Complexity**: Multi-participant conversations need careful RLS → Follow existing user isolation patterns

This PRP provides a comprehensive, actionable roadmap for implementing a production-ready chat system that seamlessly integrates with the existing Next.js/Supabase architecture while maintaining security, performance, and user experience standards.
