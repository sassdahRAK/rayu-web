import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { Terminal as XTerm } from '@xterm/xterm';
import { forwardRef, memo, useEffect, useImperativeHandle, useRef } from 'react';
import type { Theme } from '~/lib/stores/theme';
import { createScopedLogger } from '~/utils/logger';
import { getTerminalTheme } from './theme';

const logger = createScopedLogger('Terminal');

export interface TerminalRef {
  reloadStyles: () => void;
  getTerminal: () => XTerm | undefined;
}

export interface TerminalProps {
  className?: string;
  theme: Theme;
  readonly?: boolean;
  id: string;
  onTerminalReady?: (terminal: XTerm) => void;
  onTerminalResize?: (cols: number, rows: number) => void;
}

export const Terminal = memo(
  forwardRef<TerminalRef, TerminalProps>(
    ({ className, theme, readonly, id, onTerminalReady, onTerminalResize }, ref) => {
      const terminalElementRef = useRef<HTMLDivElement>(null);
      const terminalRef = useRef<XTerm | undefined>(undefined);
      const fitAddonRef = useRef<FitAddon | undefined>(undefined);
      const resizeObserverRef = useRef<ResizeObserver | undefined>(undefined);
      const notifiedReadyRef = useRef(false);

      useEffect(() => {
        const element = terminalElementRef.current!;

        const fitAddon = new FitAddon();
        const webLinksAddon = new WebLinksAddon();
        fitAddonRef.current = fitAddon;

        const terminal = new XTerm({
          cursorBlink: true,
          convertEol: true,
          disableStdin: readonly,
          theme: getTerminalTheme(readonly ? { cursor: '#00000000' } : {}),
          fontSize: 12,
          fontFamily: 'Menlo, courier-new, courier, monospace',
          allowProposedApi: true,
          scrollback: 1000,

          // Enable better clipboard handling
          rightClickSelectsWord: true,
        });

        terminalRef.current = terminal;

        /*
         * `Terminal.open()` is what creates xterm's render service, and several
         * terminals here mount inside hidden or collapsed panels (inactive tab,
         * terminal panel toggled shut), where open can fail or produce a zero-size
         * grid. Anything that then touches the terminal — most importantly
         * FitAddon.fit(), which dereferences `_core._renderService.dimensions` —
         * throws "Cannot read properties of undefined (reading 'dimensions')".
         * So:
         *
         *  - safeFit() refuses to run until open has succeeded (`terminal.element`
         *    only exists afterwards) and the container is actually visible;
         *  - onTerminalReady fires only after a successful open, so the
         *    WebContainer shell never writes into a terminal that has no renderer.
         */
        const safeFit = () => {
          if (!terminal.element) {
            return;
          }

          if (element.clientWidth === 0 || element.clientHeight === 0) {
            return;
          }

          try {
            fitAddon.fit();
            onTerminalResize?.(terminal.cols, terminal.rows);
          } catch (error) {
            logger.error(`Resize error [${id}]:`, error);
          }
        };

        const notifyReady = () => {
          if (notifiedReadyRef.current) {
            return;
          }

          notifiedReadyRef.current = true;
          onTerminalReady?.(terminal);
        };

        // Error handling for addon loading
        try {
          terminal.loadAddon(fitAddon);
          terminal.loadAddon(webLinksAddon);
          terminal.open(element);
          notifyReady();
        } catch (error) {
          logger.error(`Failed to initialize terminal [${id}]:`, error);

          // Attempt recovery
          setTimeout(() => {
            try {
              terminal.open(element);
              notifyReady();
              safeFit();
            } catch (retryError) {
              logger.error(`Terminal recovery failed [${id}]:`, retryError);
            }
          }, 100);
        }

        const resizeObserver = new ResizeObserver((entries) => {
          // Debounce resize events
          if (entries.length > 0) {
            safeFit();
          }
        });

        resizeObserverRef.current = resizeObserver;
        resizeObserver.observe(element);

        logger.debug(`Attach [${id}]`);

        return () => {
          try {
            resizeObserver.disconnect();
            terminal.dispose();
          } catch (error) {
            logger.error(`Cleanup error [${id}]:`, error);
          }
        };
        // Run once on mount; everything mutable is held in refs.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);

      useEffect(() => {
        const terminal = terminalRef.current;

        if (!terminal) {
          return;
        }

        // we render a transparent cursor in case the terminal is readonly
        terminal.options.theme = getTerminalTheme(readonly ? { cursor: '#00000000' } : {});

        terminal.options.disableStdin = readonly;
      }, [theme, readonly]);

      useImperativeHandle(ref, () => {
        return {
          reloadStyles: () => {
            const terminal = terminalRef.current;

            if (terminal) {
              terminal.options.theme = getTerminalTheme(readonly ? { cursor: '#00000000' } : {});
            }
          },
          getTerminal: () => {
            return terminalRef.current;
          },
        };
      }, [readonly]);

      return <div className={className} ref={terminalElementRef} />;
    },
  ),
);
