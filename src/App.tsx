import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useMemo } from 'react';

const threadId = 'test-thread-1';
const resourceId = 'test-user-1';

export default function App() {
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: 'http://localhost:4111/chat',
        prepareSendMessagesRequest({ messages, trigger }) {
          // Log the trigger to see when regenerate is called
          console.log('[prepareSendMessagesRequest]', {
            trigger,
            messageCount: messages.length,
          });

          return {
            body: {
              messages,
              memory: { thread: threadId, resource: resourceId },
            },
          };
        },
      }),
    []
  );

  const { messages, sendMessage, regenerate, status } = useChat({
    id: threadId,
    transport,
    onFinish: (result) => {
      console.log('[onFinish] Messages:', result.messages?.map((m) => ({
        role: m.role,
        parts: m.parts,
      })));
    },
  });

  // Log status and message parts for debugging
  console.log('[Status]', status, 'Messages:', messages.map((m) => ({
    role: m.role,
    partsCount: m.parts?.length,
    partTypes: m.parts?.map((p) => p.type),
  })));

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.elements.namedItem('message') as HTMLInputElement;
    if (input.value.trim()) {
      sendMessage({ text: input.value });
      input.value = '';
    }
  };

  const lastAssistantMessage = messages.filter((m) => m.role === 'assistant').pop();
  const canRegenerate = lastAssistantMessage && status === 'ready';

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: 20 }}>
      <h1>Mastra Regenerate Bug Reproduction</h1>
      <p>Status: <strong>{status}</strong></p>

      <div style={{ border: '1px solid #ccc', padding: 10, minHeight: 200, marginBottom: 10 }}>
        {messages.map((message) => (
          <div key={message.id} style={{ marginBottom: 10 }}>
            <strong>{message.role}:</strong>{' '}
            {message.parts?.map((part, i) => (
              <span key={i}>
                {part.type === 'text' ? part.text : `[${part.type}]`}
              </span>
            ))}
            {(!message.parts || message.parts.length === 0) && (
              <em style={{ color: 'red' }}>(empty parts array)</em>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} style={{ marginBottom: 10 }}>
        <input
          name="message"
          placeholder="Type a message..."
          style={{ width: '80%', padding: 8 }}
        />
        <button type="submit" style={{ padding: 8 }}>Send</button>
      </form>

      {canRegenerate && (
        <button onClick={() => regenerate()} style={{ padding: 8 }}>
          🔄 Regenerate Last Response
        </button>
      )}

      <div style={{ marginTop: 20, fontSize: 12, color: '#666' }}>
        <p><strong>To reproduce the bug:</strong></p>
        <ol>
          <li>Send a message (should work correctly)</li>
          <li>Click "Regenerate Last Response"</li>
          <li>Check console - assistant message will only have `step-start` part, no `text`</li>
        </ol>
      </div>
    </div>
  );
}
