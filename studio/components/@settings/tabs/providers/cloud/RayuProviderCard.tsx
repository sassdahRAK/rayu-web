import React, { useCallback, useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { Switch } from '~/components/ui/Switch';
import { getApiKeysFromCookies } from '~/components/chat/APIKeyManager';
import { API_KEY_COOKIE_OPTIONS } from '~/components/chat/BaseChat';
import { useSettings } from '~/lib/hooks/useSettings';
import { logStore } from '~/lib/stores/logs';
import { getStudioUser } from '~/lib/rayu/session';
import { refreshRayuEntitlements, type RayuEntitlements } from '~/lib/rayu/entitlements';
import { RAYU_APIKEY_PROVIDER, RAYU_API_KEY_PREFIX } from '~/lib/modules/llm/provider-names';
import { RAYU_HOSTED_PROVIDER } from '~/lib/modules/llm/provider-names';
import { classNames } from '~/utils/classNames';

/**
 * The Rayu account panel at the top of the providers tab.
 *
 * Separate from the generic provider grid below it because Rayu's two providers are
 * not configured the way the other twenty are. 'Rayu' takes no credential at all —
 * it runs on the session the user signed in with — so rendering it as a card with an
 * empty "API key" field would tell the user to go and find something that does not
 * exist. What is actually useful here is who they are signed in as, which plan they
 * are on, and one field for the optional API key.
 */

const DASHBOARD_URL = 'https://rayucode.com/dashboard';
const API_KEYS_URL = 'https://rayucode.com/dashboard/api-keys';

/** Persist an API key the same way APIKeyManager does, so both agree. */
function writeApiKey(providerName: string, key: string): void {
  const next = { ...getApiKeysFromCookies() };

  if (key) {
    next[providerName] = key;
  } else {
    delete next[providerName];
  }

  Cookies.set('apiKeys', JSON.stringify(next), API_KEY_COOKIE_OPTIONS);
}

export const RayuProviderCard = () => {
  const settings = useSettings();
  const [entitlements, setEntitlements] = useState<RayuEntitlements | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [draftKey, setDraftKey] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const user = getStudioUser();

  useEffect(() => {
    const saved = getApiKeysFromCookies()[RAYU_APIKEY_PROVIDER] ?? '';
    setApiKey(saved);
    setDraftKey(saved);
  }, []);

  useEffect(() => {
    let cancelled = false;

    // Never throws; resolves to null when the plan cannot be read, in which case the
    // panel simply omits the plan line rather than showing an error.
    refreshRayuEntitlements().then((ent) => {
      if (!cancelled) {
        setEntitlements(ent);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const hostedProvider = settings.providers?.[RAYU_HOSTED_PROVIDER];
  const apiKeyProvider = settings.providers?.[RAYU_APIKEY_PROVIDER];

  const toggleProvider = useCallback(
    (name: string, enabled: boolean) => {
      const current = settings.providers?.[name];

      if (!current) {
        return;
      }

      settings.updateProviderSettings(name, { ...current.settings, enabled });
      logStore.logProvider(`Provider ${name} ${enabled ? 'enabled' : 'disabled'}`, { provider: name });
    },
    [settings],
  );

  const saveApiKey = useCallback(() => {
    const trimmed = draftKey.trim();

    /*
     * Reject early on the prefix rather than saving and letting the first completion
     * fail with a 401 the user cannot interpret. This is not validation — the gateway
     * decides whether a key is real — it only catches the wrong value in the field.
     */
    if (trimmed && !trimmed.startsWith(RAYU_API_KEY_PREFIX)) {
      toast.error(`A Rayu API key starts with ${RAYU_API_KEY_PREFIX}`);
      return;
    }

    writeApiKey(RAYU_APIKEY_PROVIDER, trimmed);
    setApiKey(trimmed);
    setIsEditing(false);

    if (trimmed) {
      // Saving a key with the provider disabled would leave the user waiting for a
      // model list that is never requested.
      if (apiKeyProvider && !apiKeyProvider.settings.enabled) {
        toggleProvider(RAYU_APIKEY_PROVIDER, true);
      }

      toast.success('Rayu API key saved');
    } else {
      toast.success('Rayu API key removed');
    }
  }, [draftKey, apiKeyProvider, toggleProvider]);

  return (
    <motion.div
      className={classNames(
        'rounded-lg border border-bolt-elements-borderColor',
        'bg-bolt-elements-background-depth-2',
        'p-4 space-y-4',
      )}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-start gap-4">
        <div
          className={classNames(
            'w-10 h-10 flex items-center justify-center rounded-xl overflow-hidden',
            'bg-bolt-elements-background-depth-3',
          )}
        >
          <img src="/rayucode-logo.png" alt="Rayucode" className="w-6 h-6 object-contain" />
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="text-md font-medium text-bolt-elements-textPrimary">Rayucode</h4>
          <p className="text-sm text-bolt-elements-textSecondary mt-0.5">
            {user ? (
              <>
                Signed in as{' '}
                <span className="text-bolt-elements-textPrimary">
                  {user.displayName || user.email || `user #${user.id}`}
                </span>
                {entitlements?.plan?.name ? ` — ${entitlements.plan.name} plan` : ''}
              </>
            ) : (
              'Not signed in. Sign in to use Rayu hosted models.'
            )}
          </p>
          <a
            href={DASHBOARD_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 mt-2 text-xs text-purple-500 hover:underline"
          >
            <span className="i-ph:arrow-square-out" />
            Manage at rayucode.com/dashboard
          </a>
        </div>
      </div>

      {/* Hosted: no credential, so only an enable switch. */}
      {hostedProvider && (
        <div className="flex items-center justify-between gap-4 pt-3 border-t border-bolt-elements-borderColor">
          <div>
            <p className="text-sm text-bolt-elements-textPrimary">Rayu hosted models</p>
            <p className="text-xs text-bolt-elements-textSecondary mt-0.5">
              Billed in credits against your plan. Uses your signed-in session — no API key needed.
            </p>
          </div>
          <Switch
            checked={hostedProvider.settings.enabled}
            onCheckedChange={(checked) => toggleProvider(RAYU_HOSTED_PROVIDER, checked)}
            aria-label="Enable Rayu hosted models"
          />
        </div>
      )}

      {/* API key: enable switch plus the key itself. */}
      {apiKeyProvider && (
        <div className="pt-3 border-t border-bolt-elements-borderColor space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-bolt-elements-textPrimary">Rayu API key</p>
              <p className="text-xs text-bolt-elements-textSecondary mt-0.5">
                Use a key instead of your session. A key can be scoped to fewer models and carry its own credit
                limit.
              </p>
            </div>
            <Switch
              checked={apiKeyProvider.settings.enabled}
              onCheckedChange={(checked) => toggleProvider(RAYU_APIKEY_PROVIDER, checked)}
              aria-label="Enable Rayu API key provider"
            />
          </div>

          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <input
                  type="password"
                  value={draftKey}
                  onChange={(e) => setDraftKey(e.target.value)}
                  placeholder={`${RAYU_API_KEY_PREFIX}live_...`}
                  aria-label="Rayu API key"
                  className={classNames(
                    'flex-1 px-3 py-1.5 rounded-lg text-sm',
                    'bg-bolt-elements-background-depth-3 border border-bolt-elements-borderColor',
                    'text-bolt-elements-textPrimary placeholder-bolt-elements-textTertiary',
                    'focus:outline-none focus:ring-2 focus:ring-purple-500/30',
                  )}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      saveApiKey();
                    } else if (e.key === 'Escape') {
                      setDraftKey(apiKey);
                      setIsEditing(false);
                    }
                  }}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={saveApiKey}
                  className="px-3 py-1.5 rounded-lg text-sm bg-purple-500/10 text-purple-500 hover:bg-purple-500/20 transition-colors"
                >
                  Save
                </button>
              </>
            ) : (
              <>
                <span className="flex-1 text-sm text-bolt-elements-textSecondary">
                  {apiKey ? (
                    <span className="flex items-center gap-1 text-green-500">
                      <span className="i-ph:check-circle" />
                      Key saved
                    </span>
                  ) : (
                    'No key set'
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-3 py-1.5 rounded-lg text-sm bg-bolt-elements-background-depth-3 text-bolt-elements-textPrimary hover:bg-bolt-elements-background-depth-4 transition-colors"
                >
                  {apiKey ? 'Change' : 'Add key'}
                </button>
                <a
                  href={API_KEYS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg text-sm text-purple-500 hover:underline"
                >
                  Get a key
                </a>
              </>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default RayuProviderCard;
