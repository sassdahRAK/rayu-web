# 16. Telegram Bot

The Telegram bridge links a bot to your Rayu-CLI (or Rayucode extension)
session so you can drive it remotely from your phone: send prompts, watch the
answers stream back (text, thinking, generated media), and answer the session's
permission/plan/question prompts — all from a normal Telegram chat.

## Two ways to get a bot

| Mode | What you need | How messages flow |
|------|---------------|-------------------|
| **Shared Rayu bot** (default) | A signed-in Rayu account (`/login`). No bot token, no setup. | The CLI talks to the Rayu backend, which relays to/from the official shared bot — its `@username` is derived from the backend's `RAYU_SHARED_BOT_TOKEN` and shown in the pairing dialog. |
| **Bring-your-own bot** | A token from [@BotFather](https://t.me/BotFather). | The CLI talks to the Telegram Bot API directly and polls for your messages. |

## Pairing

1. In a Rayu session run:
   ```
   /telegram-bot
   ```
2. **Shared bot (default):** Rayu fetches a pairing code from the backend and
   shows a **QR code** plus a deep link. Scan it or open
   `https://t.me/<bot_username>?start=<code>` in Telegram and press **Start**.
3. **Own bot:** press `b` in the dialog, paste the token from @BotFather
   (looks like `123456789:ABCDef...`), then scan the QR / open the link with
   your own bot. The pairing code expires after ~10 minutes — rerun
   `/telegram-bot` for a fresh one.
4. Once the chat is linked, the CLI detects it, activates the bridge, and
   closes the dialog. The link (chat id, bot username, mode) is stored in
   `~/.rayu/telegram.json`. If the bot behind your link ever changes, Rayu
   notices the recorded `linkedBotUsername` mismatch and re-pairs instead of
   silently talking to the wrong bot.

## What you can do from the chat

Just type a prompt — it runs in the session as if you had typed it at the
keyboard, and the reply streams back. Beyond prompts, the bot understands:

| Command | Effect |
|---------|--------|
| `/interrupt` | Stop the AI right now (like pressing Esc) |
| `/sessions` | List your open Rayu sessions |
| `/switch <n>` | Point the chat at a different session |
| `/status` | Show which session the chat is driving |
| `/connect`, `/model [name]`, `/provider` | Switch provider / model remotely |
| `/disconnect` (or `/stop`) | Unlink this chat from the CLI |

Nearly all normal slash commands (`/compact`, `/clear`, `/context`, …) also
work from the chat — the bridge mirrors the CLI command registry, except a few
terminal-only ones for safety (see Security).

## Unlinking

In the CLI session:

```
/disconnect-telegram
```

This unlinks the Telegram chat, stops the bridge, and clears the stored
credentials. (From the phone you can simply send `/disconnect` in the chat.)

## Security notes

- **Only the linked chat can drive the session.** Pairing is opt-in and the
  chat id is fixed at link time; messages from anyone else are ignored.
- **Credentials are written with owner-only permissions** (`0600`); a BYO
  token is readable only by your user.
- **Some commands are terminal-only.** `/telegram-remote-uninstall` (which
  toggles whether `/uninstall` from the chat can remove Rayu from this
  machine) and `/logout` are deliberately blocked from Telegram — a chat must
  never be able to grant itself those capabilities or sign itself out of the
  account remotely.
- **Machine teardown is opt-in.** The `/uninstall` control in the chat works
  only if you previously enabled it by running `/telegram-remote-uninstall`
  at the machine itself.
- Treat the linked phone number as a control channel for that machine: if you
  get a new phone, run `/disconnect-telegram` first.

Next: [VS Code Extension →](./17-vscode-extension.md)
