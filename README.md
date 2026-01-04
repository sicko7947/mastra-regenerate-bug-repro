# Mastra Bug Reproduction: chatRoute() regenerate returns empty parts

## Bug Description

When using `chatRoute()` from `@mastra/ai-sdk` with AI SDK's `useChat` hook, calling `regenerate()` sends a request with `trigger: "regenerate-message"` but the response stream only contains `step-start` chunks without any `text-delta` content.

**Expected:** Assistant message has `parts: [{ type: 'text', text: '...' }]`
**Actual:** Assistant message has `parts: [{ type: 'step-start' }]` (no text)

## Environment

- `@mastra/ai-sdk`: 0.3.3
- `@mastra/core`: 0.24.9
- `@mastra/memory`: 0.15.13
- `ai`: 6.0.6
- `@ai-sdk/react`: 3.0.6
- LLM: OpenAI GPT-4o-mini (also tested with Google Gemini)
- Node: 20+

## Steps to Reproduce

1. Install dependencies:
```bash
npm install
```

2. Set your OpenAI API key:
```bash
export OPENAI_API_KEY=your-key-here
```

3. Start the dev servers:
```bash
npm run dev
```

4. Open http://localhost:5173

5. Send a message - **works correctly**, response displays

6. Click "Regenerate" button - **bug occurs**, no response displays

7. Check browser console - you'll see:
```
Status: ready
Assistant message parts: [{ type: 'step-start' }]  // No text part!
```

## Key Files

- `src/mastra/index.ts` - Mastra server with chatRoute()
- `src/mastra/agents/test-agent.ts` - Simple agent with memory
- `src/App.tsx` - React frontend using useChat with regenerate()

## Console Output

When regenerate works correctly, you should see:
```javascript
{ role: 'assistant', parts: [{ type: 'text', text: 'Response content...' }] }
```

But with this bug, you see:
```javascript
{ role: 'assistant', parts: [{ type: 'step-start' }] }
```
