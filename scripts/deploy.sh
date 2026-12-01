#!/usr/bin/env bash
# One-shot deploy to Vercel with a new Turso database.
# Needs: node 20+, and the CLIs `vercel` and `turso`, both signed in (vercel login, turso auth login).
# You are asked for the keys that only you can get: Groq and Clerk. Nothing is written to the repo.
set -euo pipefail
cd "$(dirname "$0")/.."

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing: $1. $2"; exit 1; }; }
need node "Install Node.js 20 or newer."
need vercel "npm i -g vercel && vercel login"
need turso "https://docs.turso.tech/cli/installation, then: turso auth login"

ask() { local v; read -r -s -p "$1: " v; echo >&2; printf '%s' "$v"; }
DB="${1:-groqbotz}"

echo "1/4 Database ($DB)"
turso db show "$DB" >/dev/null 2>&1 || turso db create "$DB"
TURSO_DATABASE_URL="$(turso db show "$DB" --url)"
TURSO_AUTH_TOKEN="$(turso db tokens create "$DB")"

echo "2/4 Keys (input is hidden)"
GROQ_API_KEY="$(ask 'Groq API key (console.groq.com/keys)')"
CLERK_PK="$(ask 'Clerk publishable key (dashboard.clerk.com → API keys)')"
CLERK_SK="$(ask 'Clerk secret key')"
BROWSERBASE_API_KEY="$(ask 'Browserbase API key (optional, Enter to skip)')"
OPENROUTER_API_KEY="$(ask 'OpenRouter API key (optional, Enter to skip)')"
ONLINECOMPILER_API_KEY="$(ask 'onlinecompiler.io API key (optional, Enter to skip)')"
CRON_SECRET="$(node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))")"

echo "3/4 Vercel project and settings"
vercel link --yes
put() { [ -z "$2" ] && return 0; vercel env rm "$1" production --yes >/dev/null 2>&1 || true; printf '%s' "$2" | vercel env add "$1" production >/dev/null; echo "  set $1"; }
put TURSO_DATABASE_URL "$TURSO_DATABASE_URL"
put TURSO_AUTH_TOKEN "$TURSO_AUTH_TOKEN"
put GROQ_API_KEY "$GROQ_API_KEY"
put NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY "$CLERK_PK"
put CLERK_SECRET_KEY "$CLERK_SK"
put NEXT_PUBLIC_CLERK_SIGN_IN_URL "/sign-in"
put CRON_SECRET "$CRON_SECRET"
put BROWSERBASE_API_KEY "$BROWSERBASE_API_KEY"
put OPENROUTER_API_KEY "$OPENROUTER_API_KEY"
put ONLINECOMPILER_API_KEY "$ONLINECOMPILER_API_KEY"

echo "4/4 Deploy"
URL="$(vercel deploy --prod --yes)"
echo
echo "Live: $URL"
echo "Planned tasks need a timer. With the GitHub workflow in this repo, set these repository secrets:"
echo "  APP_URL=<your production URL>"
echo "  CRON_SECRET=$CRON_SECRET"
