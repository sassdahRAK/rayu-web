import { backendFetch } from '~/lib/rayu/backendClient';
import { BACKEND } from '~/lib/rayu/endpoints';
import { useStore } from '@nanostores/react';
import { vercelConnection } from '~/lib/stores/vercel';
import { chatId } from '~/lib/persistence/useChatHistory';
import * as Tooltip from '@radix-ui/react-tooltip';
import { useEffect, useState } from 'react';
import { getDeployUrl, getLatestDeployId } from '~/components/deploy/deployTargets';

export function VercelDeploymentLink() {
  const connection = useStore(vercelConnection);
  const currentChatId = useStore(chatId);
  const [deploymentUrl, setDeploymentUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchProjectData() {
      if (!currentChatId) {
        return;
      }

      /*
       * Show the URL the deploy already reported straight away.
       *
       * Vercel returns a live deployment URL from the create call, so there is no
       * reason to make the user wait on a round trip — or to show nothing at all if
       * that round trip fails.
       */
      const cachedUrl = getDeployUrl('vercel', currentChatId);

      if (cachedUrl && !cancelled) {
        setDeploymentUrl(cachedUrl);
      }

      /*
       * Then refine it from the deployment's current state.
       *
       * WHAT THIS REPLACES: the old code listed EVERY project on the account and
       * searched for one whose name contained `bolt-diy-<chatNumber>` — a pattern
       * nothing in this codebase produces, since the backend names projects
       * `rayu-studio-<timestamp>`. It never matched, so it always fell through to a
       * status call that passed a PROJECT id where the endpoint expects a DEPLOY id
       * (`/v13/deployments/{id}`), which could only 404. The link was dead either way.
       *
       * It also called api.vercel.com directly with the user's token in the browser.
       * The backend holds that credential precisely so the browser does not have to.
       */
      const deployId = getLatestDeployId('vercel', currentChatId);

      if (!deployId) {
        return;
      }

      setIsLoading(true);

      try {
        const res = await backendFetch(BACKEND.deploymentStatus, { method: 'GET' }, {
          id: deployId,
          provider: 'vercel',
        });

        if (!res.ok) {
          return;
        }

        const data = (await res.json()) as {
          url?: string;
          alias?: string[];
          readyState?: string;
        };

        /*
         * Prefer a production alias: it is the stable, human-friendly hostname, whereas
         * `url` is the immutable per-deployment one. Skip Vercel's internal
         * `*-projects.vercel.app` form, which is not the address to share.
         */
        const alias = data.alias?.find((a) => a.endsWith('.vercel.app') && !a.includes('-projects.vercel.app'));
        const best = alias ?? data.alias?.[0] ?? data.url;

        if (best && !cancelled) {
          setDeploymentUrl(best.startsWith('http') ? best : `https://${best}`);
        }
      } catch (err) {
        // The cached URL is already displayed; a failed refinement must not clear it.
        console.error('Error fetching Vercel deployment:', err);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchProjectData();

    return () => {
      cancelled = true;
    };
  }, [connection.token, currentChatId]);

  if (!deploymentUrl) {
    return null;
  }

  return (
    <Tooltip.Provider>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <a
            href={deploymentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center w-8 h-8 rounded hover:bg-bolt-elements-item-backgroundActive text-bolt-elements-textSecondary hover:text-[#000000] z-50"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <div className={`i-ph:link w-4 h-4 hover:text-blue-400 ${isLoading ? 'animate-pulse' : ''}`} />
          </a>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            className="px-3 py-2 rounded bg-bolt-elements-background-depth-3 text-bolt-elements-textPrimary text-xs z-50"
            sideOffset={5}
          >
            {deploymentUrl}
            <Tooltip.Arrow className="fill-bolt-elements-background-depth-3" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
