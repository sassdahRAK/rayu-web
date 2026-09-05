import { BACKEND } from '~/lib/rayu/endpoints';
import { backend } from '~/lib/rayu/backendClient';
import { create } from 'zustand';
import type { MCPConfig, MCPServerTools, MCPServerConfig } from '~/lib/services/mcpService';

const MCP_SETTINGS_KEY = 'mcp_settings';
const isBrowser = typeof window !== 'undefined';

type MCPSettings = {
  mcpConfig: MCPConfig;
  maxLLMSteps: number;
};

const defaultSettings = {
  maxLLMSteps: 5,
  mcpConfig: {
    mcpServers: {},
  },
} satisfies MCPSettings;

type Store = {
  isInitialized: boolean;
  settings: MCPSettings;
  serverTools: MCPServerTools;
  error: string | null;
  isUpdatingConfig: boolean;
};

type Actions = {
  initialize: () => Promise<void>;
  updateSettings: (settings: MCPSettings) => Promise<void>;
  checkServersAvailabilities: () => Promise<void>;
};

function hasServers(config: MCPConfig | null | undefined): boolean {
  return !!config && Object.keys(config.mcpServers ?? {}).length > 0;
}

/**
 * Status of one server as probed by the backend (POST /studio/mcp/check).
 *
 * The backend answers reachability only — it deliberately never holds live MCP
 * client connections per user, so there is no client object or tool list to
 * fetch the way bolt.diy's process-global MCPService singleton did locally.
 */
interface BackendServerStatus {
  name: string;
  url: string;
  available: boolean;
  error?: string;
}

/**
 * Maps the backend's check response onto the MCPServerTools shape the UI
 * renders (McpServerList iterates entries and reads status/tools/config/error).
 *
 * `tools` is empty because the backend reports availability, not tool lists —
 * the UI already renders "No tools available" for an available server with an
 * empty set, which is honest for hosted mode.
 */
function toServerTools(check: Record<string, BackendServerStatus>, config: MCPConfig): MCPServerTools {
  const out: MCPServerTools = {};

  for (const [name, status] of Object.entries(check ?? {})) {
    // The saved config carries the full entry (type/url/headers/command...) the
    // list renders; fall back to what the check itself reports.
    const serverConfig: MCPServerConfig =
      config.mcpServers?.[name] ?? ({ type: 'streamable-http', url: status.url } as MCPServerConfig);

    out[name] = status.available
      ? { status: 'available', tools: {}, client: null, config: serverConfig }
      : {
          status: 'unavailable',
          error: status.error || 'server unavailable',
          client: null,
          config: serverConfig,
        };
  }

  return out;
}

export const useMCPStore = create<Store & Actions>((set, get) => ({
  isInitialized: false,
  settings: defaultSettings,
  serverTools: {},
  error: null,
  isUpdatingConfig: false,
  initialize: async () => {
    if (get().isInitialized) {
      return;
    }

    if (!isBrowser) {
      set(() => ({ isInitialized: true }));
      return;
    }

    let localSettings = defaultSettings;
    const savedConfig = localStorage.getItem(MCP_SETTINGS_KEY);

    if (savedConfig) {
      try {
        localSettings = JSON.parse(savedConfig) as MCPSettings;
      } catch (error) {
        console.error('Error parsing saved mcp config:', error);
        set(() => ({
          error: `Error parsing saved mcp config: ${error instanceof Error ? error.message : String(error)}`,
        }));
      }
    } else {
      localStorage.setItem(MCP_SETTINGS_KEY, JSON.stringify(defaultSettings));
    }

    /*
     * The backend is the persistent per-user store (it survives device changes),
     * so it wins when it has servers. A config that exists only in localStorage
     * — e.g. left over from before the backend owned MCP — is pushed up instead.
     *
     * init must never leave isInitialized false: McpTools disables its button
     * until then, so a thrown error here would strand the UI on a spinner.
     */
    let mcpConfig = localSettings.mcpConfig ?? defaultSettings.mcpConfig;

    try {
      const remoteConfig = await backend.get<MCPConfig>(BACKEND.mcpConfig);

      if (hasServers(remoteConfig)) {
        mcpConfig = remoteConfig;
      } else if (hasServers(mcpConfig)) {
        await backend.put(BACKEND.mcpConfig, mcpConfig);
      }
    } catch (error) {
      // Keep the local copy usable and surface the reason; do not block init.
      set(() => ({
        error: `Could not load MCP configuration: ${error instanceof Error ? error.message : String(error)}`,
      }));
    }

    const settings: MCPSettings = { ...localSettings, mcpConfig };
    localStorage.setItem(MCP_SETTINGS_KEY, JSON.stringify(settings));
    set(() => ({ settings }));

    if (hasServers(mcpConfig)) {
      try {
        await get().checkServersAvailabilities();
      } catch (error) {
        set(() => ({
          error: `Could not check MCP servers: ${error instanceof Error ? error.message : String(error)}`,
        }));
      }
    }

    set(() => ({ isInitialized: true }));
  },
  updateSettings: async (newSettings: MCPSettings) => {
    if (get().isUpdatingConfig) {
      return;
    }

    try {
      set(() => ({ isUpdatingConfig: true }));

      /*
       * PUT is the backend's upsert verb for the config (GET reads it). A 400
       * here — most often the backend rejecting a stdio `command` server it
       * cannot spawn — surfaces verbatim to the caller, which toasts it.
       */
      await backend.put(BACKEND.mcpConfig, newSettings.mcpConfig);

      if (isBrowser) {
        localStorage.setItem(MCP_SETTINGS_KEY, JSON.stringify(newSettings));
      }

      set(() => ({ settings: newSettings, error: null }));

      // Refresh the per-server status for the config that was just saved.
      await get().checkServersAvailabilities();
    } finally {
      set(() => ({ isUpdatingConfig: false }));
    }
  },
  checkServersAvailabilities: async () => {
    const check = await backend.post<Record<string, BackendServerStatus>>(BACKEND.mcpCheck);

    set(() => ({ serverTools: toServerTools(check, get().settings.mcpConfig) }));
  },
}));
