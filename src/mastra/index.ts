import { Mastra } from '@mastra/core/mastra';
import { chatRoute } from '@mastra/ai-sdk';
import { testAgent } from './agents/test-agent';

export const mastra = new Mastra({
  agents: { testAgent },
  server: {
    cors: {
      origin: '*',
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type'],
    },
    apiRoutes: [
      chatRoute({
        path: '/chat',
        agent: 'testAgent',
      }),
    ],
  },
});
