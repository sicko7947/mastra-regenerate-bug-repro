# Mastra Bug Report: chatRoute() regenerate-message trigger returns empty parts

## Title
[BUG] chatRoute() with AI SDK useChat regenerate() only returns step-start chunks, no text content

## Describe the Bug
When using `chatRoute()` from `@mastra/ai-sdk` with AI SDK's `useChat` hook, calling `regenerate()` sends a request with `trigger: "regenerate-message"` but the response stream only contains `step-start` chunks without any `text-delta` content. This results in assistant messages with empty `parts` arrays (only `step-start`, no `text` type).

Normal `sendMessage()` works correctly and returns proper `text` parts.

## Steps To Reproduce
1. Set up Mastra with `chatRoute()`:
```typescript
// mastra/index.ts
import { Mastra } from '@mastra/core/mastra';
import { chatRoute } from '@mastra/ai-sdk';

export const mastra = new Mastra({
  agents: { myAgent },
  server: {
    apiRoutes: [
      chatRoute({
        path: "/chat",
        agent: "myAgent",
      }),
    ],
  },
});
```

2. Use AI SDK's `useChat` with `DefaultChatTransport`:
```typescript
// Frontend
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';

const { messages, sendMessage, regenerate } = useChat({
  transport: new DefaultChatTransport({
    api: 'http://localhost:4111/chat',
    prepareSendMessagesRequest({ messages, trigger }) {
      console.log('trigger:', trigger); // Shows "regenerate-message" on regenerate
      return {
        body: {
          messages,
          memory: { thread: 'thread-1', resource: 'user-1' },
        },
      };
    },
  }),
});
```

3. Send a message - works correctly, assistant message has `parts: [{ type: 'text', text: '...' }]`
4. Click regenerate button that calls `regenerate()`
5. Request is sent with `trigger: "regenerate-message"`
6. Response completes but assistant message only has `parts: [{ type: 'step-start' }]` - no text content

## Link to Minimal Reproducible Example
<!-- Replace with your repo if you create one -->
https://github.com/user/mastra-regenerate-bug-repro

## Expected Behavior
When calling `regenerate()`, the response stream should include `text-delta` chunks that get assembled into a `text` part in the message, just like a normal `sendMessage()` request.

Expected message structure after regenerate:
```javascript
{
  id: 'msg-123',
  role: 'assistant',
  parts: [{ type: 'text', text: 'The regenerated response content...' }]
}
```

Actual message structure after regenerate:
```javascript
{
  id: 'msg-123',
  role: 'assistant', 
  parts: [{ type: 'step-start' }]  // No text part!
}
```

## Environment Information
```
@mastra/ai-sdk: 0.3.3
@mastra/core: 0.24.9
@mastra/memory: 0.15.13
@mastra/libsql: 0.16.4
ai: 6.0.6
@ai-sdk/react: 3.0.6

LLM Provider: Google Gemini (google/gemini-2.5-flash)
Browser: Chrome
OS: Linux
```

## Additional Context
- The agent has Memory configured with LibSQL storage
- Normal `sendMessage()` works perfectly - only `regenerate()` is broken
- Console logs show the request is sent correctly with `trigger: "regenerate-message"`
- The stream completes (status goes: submitted → streaming → ready) but no text content arrives
- `onFinish` callback fires but the message parts only contain `step-start`

### Workaround
We implemented a custom regenerate that bypasses the `regenerate-message` trigger:
```typescript
const regenerate = useCallback(async () => {
  // Find last user message
  const lastUserIdx = messages.reduce(
    (lastIdx, msg, idx) => (msg.role === 'user' ? idx : lastIdx), -1
  );
  if (lastUserIdx === -1) return;
  
  const userText = messages[lastUserIdx].parts.find(p => p.type === 'text')?.text;
  if (!userText) return;
  
  // Remove assistant message and re-send user message
  setMessages(messages.filter((_, idx) => idx <= lastUserIdx));
  await new Promise(r => setTimeout(r, 50));
  await sendMessage({ text: userText });
}, [messages, setMessages, sendMessage]);
```

## Verification
- [x] I have searched the existing issues to make sure this is not a duplicate
- [x] I have included sufficient information for the team to reproduce and understand the issue
