# groqbotz

Host your own AI bots for free. A small, complete chat app in the spirit of Grok's bots: make bots with their own face, instructions and skills, let them work together, give them tools, a browser and a schedule. It runs on free plans only: Groq (and optionally OpenRouter) for the models, Vercel for hosting, Turso for the database and Clerk for login.

Built by [Emplex](https://emplex.nl). MIT licensed. The interface is in Dutch; the code and comments are in English.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Femplex-nl%2Fgroqbotz&env=GROQ_API_KEY,TURSO_DATABASE_URL,TURSO_AUTH_TOKEN,NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,CLERK_SECRET_KEY,CRON_SECRET&envDescription=See%20the%20README%20for%20where%20to%20get%20each%20key&envLink=https%3A%2F%2Fgithub.com%2Femplex-nl%2Fgroqbotz%23setup)

## Features

- **Bots**: name, avatar, description, instructions and model per bot. Each bot opens on its latest chat.
- **Teamwork**: bots know each other and can ask another bot for help.
- **Bots that build bots**: a bot can create new bots and edit the ones it made itself, never the others.
- **Planned tasks**: "every morning at 8:00 …", "in 20 minutes …". One-off, daily, weekly or every N minutes. The result lands in the chat, with a push notification.
- **Skills**: real skill packs. A bot sees each skill's name and description and loads the full procedure only when a task calls for it. 20 are built in; write your own in the Marketplace.
- **`@` and `$` in chat**: type `@` to tag another bot (it gets consulted for that message) and `$` to call a skill directly.
- **Marketplace**: 18 ready-made bots, 20 skills and 64 MCP servers (Google Workspace, Notion, Linear, Stripe, GitHub and more), plus your own skills and MCP servers. MCP sign-in uses OAuth 2.1 with dynamic client registration and PKCE.
- **Browser**: with a Browserbase key each bot gets its own cloud browser. You watch it live in the bot's settings and can click and type yourself, for example to sign in.
- **Run scripts**: a bot can execute code (Python, JavaScript, SQL and more) in a sandbox to calculate, process data and test what it writes.
- **Web search** and page reading on every model (keyless, through Exa's public MCP server), **voice input** through Groq Whisper.
- **Installable app (PWA)** with push notifications, light and dark theme.

## What it costs

Nothing on the free plans, within their limits. The tight one is Groq: about 8000 tokens per minute on the large model, so a few quick messages in a row can hit it; the app waits and retries once. Browserbase's free plan gives one browser hour per month. Check each provider for its current limits.

## Setup

You need accounts at [Groq](https://console.groq.com), [Turso](https://turso.tech), [Clerk](https://clerk.com) and [Vercel](https://vercel.com). All have a free plan.

### Option 1: script

```bash
git clone https://github.com/emplex-nl/groqbotz && cd groqbotz
npm i -g vercel && vercel login
turso auth login          # install: https://docs.turso.tech/cli/installation
./scripts/deploy.sh
```

The script creates the database, asks for your Groq and Clerk keys (hidden input), sets everything in Vercel and deploys.

### Option 2: button

Use the Deploy button above and fill in the variables from `.env.example`.

### Option 3: run locally

```bash
cp .env.example .env.local   # fill it in
npm install
npm run dev
```

The database tables are created on first use; there is no migration step.

### Environment variables

| Variable | Needed | For |
|---|---|---|
| `GROQ_API_KEY` | yes | models and voice |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | yes | database |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | yes | login |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | yes | set to `/sign-in` |
| `CRON_SECRET` | for planned tasks | protects `/api/cron` |
| `BROWSERBASE_API_KEY` | for the browser | cloud browser per bot |
| `OPENROUTER_API_KEY` | for OpenRouter models | free, cheap and mid-priced models next to Groq ([openrouter.ai](https://openrouter.ai)) |
| `NEXT_PUBLIC_MODELS` | no | your own list of selectable models, see below |
| `ONLINECOMPILER_API_KEY` | for Run scripts | sandboxed code execution ([onlinecompiler.io](https://api.onlinecompiler.io), free plan) |
| `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` | for Google MCP servers | a Google Cloud OAuth client (web application) with redirect `https://<your-app>/api/mcp/callback` |
| `PUSH_CONTACT` | no | `mailto:` address sent with push notifications |

### Models

The models a bot can pick are a plain list in `lib/models.js`. Change it there, or set `NEXT_PUBLIC_MODELS` to a JSON array without touching the code:

```json
[
  { "value": "openai/gpt-oss-120b", "label": "GPT-OSS 120B", "hint": "Groq, free" },
  { "value": "openrouter:google/gemma-4-31b-it:free", "label": "Gemma 4 31B", "hint": "OpenRouter, free" },
  { "value": "openrouter:anthropic/claude-haiku-5.5", "label": "Claude Haiku 5.5", "hint": "OpenRouter, paid" }
]
```

A `value` starting with `openrouter:` goes to OpenRouter (any model id from [openrouter.ai/models](https://openrouter.ai/models)); everything else goes to Groq. The first entry is the default for new bots. The built-in list has three free Groq models, three free OpenRouter models, three cheap and three mid-priced ones. Free OpenRouter models are rate-limited and sometimes busy; paid ones need credits on your OpenRouter account. Web search works on every model.

### Planned tasks need a timer

Vercel's free plan runs a cron once a day at most, so something has to call `POST /api/cron` with `Authorization: Bearer <CRON_SECRET>` every few minutes. The repo ships a GitHub Actions workflow (`.github/workflows/cron.yml`) that does this every 5 minutes: add the repository secrets `APP_URL` and `CRON_SECRET` in your fork. Any other timer works too, for example a cron job running:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://your-app.vercel.app/api/cron
```

## Architecture

```mermaid
flowchart LR
  U[Browser / installed app] -->|Clerk session| N[Next.js on Vercel]
  N -->|chat, tools| G[Groq]
  N -->|SQL over HTTP| T[(Turso)]
  N -->|MCP over HTTPS| M[MCP servers]
  N -->|sessions + CDP| B[Browserbase]
  C[Timer] -->|POST /api/cron| N
  N -->|web push| U
```

- **Next.js 15 App Router**, React 19, [Lobe UI](https://ui.lobehub.com) for the components. The page is one client app (`components/App.jsx`); everything else is API routes.
- **One answer = one turn** (`lib/turn.js`): build the bot's tools, call Groq with streaming, run the tool calls, repeat up to five rounds. The chat route streams it to the browser as NDJSON; the cron route runs the same turn with nobody watching.
- **Tools a bot can have**: `ask_bot`, `create_bot` / `update_bot`, `schedule_task` / `list_tasks` / `cancel_task`, `use_skill`, `browser_open` / `browser_read` / `browser_click` / `browser_type`, `run_script`, `web_search` / `web_fetch`, and every tool of the MCP servers switched on for it.
- **MCP client** (`lib/mcp.js`): Streamable HTTP, https only, private addresses refused, tool schemas trimmed to keep requests small. **OAuth** in `lib/oauth.js`.
- **Browser** (`lib/browser.js`): Browserbase REST for sessions and the live view, plain Chrome DevTools Protocol over a WebSocket to drive the page. No Playwright.
- **Data** (`lib/db.js`): tables `bots`, `chats`, `messages`, `addons`, `tasks`, `browsers`, `push_subs`, `app_config`. Every row belongs to a Clerk user id; every route checks it.

| Path | What |
|---|---|
| `components/App.jsx` | shell, sidebar, chat, composer |
| `components/Settings.jsx` | bot settings: profile, behaviour, abilities, browser, tasks |
| `components/Shop.jsx` | Marketplace |
| `lib/catalog.js` | the bots, skills and MCP servers on offer |
| `lib/turn.js` | the model and tool loop |
| `lib/schedule.js` | when a task runs next (Europe/Amsterdam) |
| `app/api/*` | routes: bots, chats, chat, addons, mcp callback, tasks, cron, browser, push, transcribe |
| `public/sw.js` | service worker: install, cache, notifications |

## Good to know

- Tokens of connected services are stored in your own Turso database and never sent to the browser.
- Build with `next build --turbopack`; the webpack CSS minifier cannot handle Lobe UI's CSS.
- Models are listed in `lib/models.js`; change them there when Groq's free line-up changes.
- The time zone for planned tasks is set in `lib/schedule.js`.

## License

MIT, see [LICENSE](LICENSE). Not affiliated with xAI, Groq or any of the listed services.
