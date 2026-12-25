#!/bin/sh
# Creates the first Owner on the live site. Needs `npx supabase login` on this computer. Keys are never shown or saved.
# Run: npm run owner:create:live -- --email you@example.com --name "Your Name"
cd "$(dirname "$0")/.." || exit 1
ref=$(sed -n 's/.*"project_id": "\([a-z]\{20\}\)".*/\1/p' supabase/config.jsonc | head -1)
key=$(npx supabase projects api-keys --remote="$ref" --reveal --output-format json 2>/dev/null | grep -o 'sb_secret_[A-Za-z0-9_-]*' | head -1)
[ -n "$ref" ] && [ -n "$key" ] || { echo "Couldn't reach the live database. Run 'npx supabase login' first."; exit 1; }
echo "Creating an Owner on the LIVE site."
NEXT_PUBLIC_SUPABASE_URL="https://$ref.supabase.co" SUPABASE_SECRET_KEY="$key" exec npx tsx scripts/create-owner.ts "$@"
