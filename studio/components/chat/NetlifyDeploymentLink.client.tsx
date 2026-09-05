import { useStore } from '@nanostores/react';
import { netlifyConnection, fetchNetlifyStats } from '~/lib/stores/netlify';
import { chatId } from '~/lib/persistence/useChatHistory';
import * as Tooltip from '@radix-ui/react-tooltip';
import { useEffect } from 'react';
import { getDeployTargetId, getDeployUrl } from '~/components/deploy/deployTargets';

export function NetlifyDeploymentLink() {
  const connection = useStore(netlifyConnection);
  const currentChatId = useStore(chatId);

  useEffect(() => {
    if (connection.token && currentChatId) {
      fetchNetlifyStats(connection.token);
    }
  }, [connection.token, currentChatId]);

  /*
   * Resolved by the site ID this chat's deploy recorded, not by matching a name.
   *
   * The previous lookup searched for a site whose name contained `bolt-diy-<chatId>`,
   * a pattern nothing here produces — the backend names new sites
   * `rayu-studio-<timestamp>` — so the link never appeared even after a successful
   * deploy. The id was already in localStorage; it just was not being read.
   */
  const siteId = currentChatId ? getDeployTargetId('netlify', currentChatId) : null;
  const deployedSite = siteId ? connection.stats?.sites?.find((site) => site.id === siteId) : undefined;

  /*
   * Fall back to the URL the deploy itself reported. `connection.stats` is fetched
   * asynchronously and a brand-new site can be absent from it briefly, which would
   * otherwise hide the link right after the deploy that created it.
   */
  const cachedUrl = currentChatId ? getDeployUrl('netlify', currentChatId) : null;
  const url = deployedSite?.url ?? cachedUrl;

  if (!url) {
    return null;
  }

  return (
    <Tooltip.Provider>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center w-8 h-8 rounded hover:bg-bolt-elements-item-backgroundActive text-bolt-elements-textSecondary hover:text-[#00AD9F] z-50"
            onClick={(e) => {
              e.stopPropagation(); // This is to prevent click from bubbling up
            }}
          >
            <div className="i-ph:link w-4 h-4 hover:text-blue-400" />
          </a>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            className="px-3 py-2 rounded bg-bolt-elements-background-depth-3 text-bolt-elements-textPrimary text-xs z-50"
            sideOffset={5}
          >
            {url}
            <Tooltip.Arrow className="fill-bolt-elements-background-depth-3" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
