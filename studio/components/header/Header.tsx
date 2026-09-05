import { studioHome, studioRemote } from '~/lib/rayu/routes';
import { useStore } from '@nanostores/react';
import { ClientOnly } from '~/shims/client-only';
import { chatStore } from '~/lib/stores/chat';
import { classNames } from '~/utils/classNames';
import { HeaderActionButtons } from './HeaderActionButtons.client';
import { ChatDescription } from '~/lib/persistence/ChatDescription.client';

/**
 * Studio navigation.
 *
 * Plain `<a>` throughout, not next/link: /studio is cross-origin isolated, and a soft
 * navigation would reuse the current document instead of fetching one with the
 * COOP/COEP headers WebContainer needs. That applies to the Remote tab too, even
 * though that page has no WebContainer — arriving there via a soft navigation would
 * leave the NEXT return trip to the chat un-isolated.
 */
const NAV_ITEMS = [
  { href: studioRemote(), label: 'Remote', icon: 'i-ph:terminal-window-duotone' },
] as const;

export function Header() {
  const chat = useStore(chatStore);

  return (
    <header
      className={classNames('flex items-center px-4 border-b h-[var(--header-height)]', {
        'border-transparent': !chat.started,
        'border-bolt-elements-borderColor': chat.started,
      })}
    >
      <div className="flex items-center gap-2 z-logo text-bolt-elements-textPrimary cursor-pointer">
        <div className="i-ph:sidebar-simple-duotone text-xl" />
        {/*
          * A plain <a>, not next/link: /studio is cross-origin isolated, and a
          * soft navigation would reuse the current document rather than fetching
          * one with the COOP/COEP headers WebContainer needs.
          *
          * bolt pointed this at "/" because it owned the origin root; here that is
          * rayu-web's marketing page, so it would drop the user out of the studio.
          */}
        <a href={studioHome()} className="text-2xl font-semibold text-accent flex items-center">
          {/* bolt's logo-{light,dark}-styled.png were not copied; Rayu branding is used. */}
          <img src="/rayucode-logo-horizontal.png" alt="Rayu Studio" className="w-[110px] inline-block" />
        </a>
      </div>

      {/*
       * Sits outside the `chat.started` block below: the Remote tab must be reachable
       * from a brand-new studio session, which is exactly when a user is most likely to
       * want the machine they left running.
       */}
      <nav aria-label="Studio sections" className="ml-4 flex items-center gap-1">
        {NAV_ITEMS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className={classNames(
              'flex items-center gap-1.5 px-2.5 rounded-md text-sm min-h-[36px]',
              'text-bolt-elements-textSecondary hover:text-bolt-elements-textPrimary',
              'hover:bg-bolt-elements-background-depth-2 transition-colors',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-bolt-elements-borderColorActive',
            )}
          >
            <span aria-hidden="true" className={classNames(item.icon, 'text-base')} />
            {item.label}
          </a>
        ))}
      </nav>
      {chat.started && ( // Display ChatDescription and HeaderActionButtons only when the chat has started.
        <>
          <span className="flex-1 px-4 truncate text-center text-bolt-elements-textPrimary">
            <ClientOnly>{() => <ChatDescription />}</ClientOnly>
          </span>
          <ClientOnly>
            {() => (
              <div className="">
                <HeaderActionButtons chatStarted={chat.started} />
              </div>
            )}
          </ClientOnly>
        </>
      )}
    </header>
  );
}
