import { GATEWAY } from '~/lib/rayu/endpoints';
import { gatewayFetch } from '~/lib/rayu/gatewayClient';
import { useState } from 'react';
import type { ProviderInfo } from '~/types/model';
import { createScopedLogger } from '~/utils/logger';

const logger = createScopedLogger('usePromptEnhancement');

export function usePromptEnhancer() {
  const [enhancingPrompt, setEnhancingPrompt] = useState(false);
  const [promptEnhanced, setPromptEnhanced] = useState(false);

  const resetEnhancer = () => {
    setEnhancingPrompt(false);
    setPromptEnhanced(false);
  };

  const enhancePrompt = async (
    input: string,
    setInput: (value: string) => void,
    model: string,
    _provider: ProviderInfo,
    _apiKeys?: Record<string, string>,
  ) => {
    setEnhancingPrompt(true);
    setPromptEnhanced(false);

    const originalInput = input;

    /*
     * The gateway speaks the Anthropic Messages wire format. bolt's original
     * `{ message, model, provider }` body and raw-text stream response belong
     * to its retired Remix `/api/chat` route; posting them here gets the body
     * rejected upstream and the raw error JSON dumped into the prompt box.
     *
     * BYO `apiKeys` are intentionally not honoured on this path: enhancement is
     * a tiny billed call on the session, and relaying user keys for it would
     * need the full BYO-proxy plumbing the chat transport owns.
     */
    try {
      const response = await gatewayFetch(GATEWAY.messages, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1024,
          stream: false,
          messages: [
            {
              role: 'user',
              content: `Improve the following prompt for an AI coding agent. Return ONLY the improved prompt text, no explanations or quotes:\n\n${input}`,
            },
          ],
        }),
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        logger.error(`Prompt enhancement failed with ${response.status}:`, detail.slice(0, 300));
        setInput(originalInput);

        return;
      }

      const respJson = (await response.json()) as { content?: Array<{ type?: string; text?: string }> };
      const enhanced = (respJson.content ?? [])
        .filter((block) => block.type === 'text')
        .map((block) => block.text ?? '')
        .join('')
        .trim();

      if (enhanced) {
        setInput(enhanced);
      } else {
        setInput(originalInput);
      }
    } catch (error) {
      logger.error('Prompt enhancement error:', error);
      setInput(originalInput);
    } finally {
      setEnhancingPrompt(false);
      setPromptEnhanced(true);
    }
  };

  return { enhancingPrompt, promptEnhanced, enhancePrompt, resetEnhancer };
}
