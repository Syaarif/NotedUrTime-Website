# NotedUrTime

NotedUrTime is a pixel-art daily scheduler built with SvelteKit, Svelte 5 runes, and Tailwind CSS v4. Schedule tasks as quests, earn XP, grow a virtual tree, progress through ranks, and chat with friends.

## Development

```sh
npm install
npm run dev
```

## Validation

```sh
npm run check
npm run build
```

Application state is cached locally in the browser under `notedurtime_state_v1`. Demo mode stays local; authenticated accounts use Supabase for profile, forest, quest, friendship, and chat data.

Tree growth is tracked per tree in the saved `forest` collection. A new species can be planted after the active tree reaches Stage 5; older completed trees remain in the forest gallery. Existing saved state without a `forest` collection is migrated on load. On mobile, the friend list and chat use separate views; desktop keeps the split layout.

## Pixel-art assets

The supplied `Assets/` files are copied to `static/Assets/` and served from `/Assets/...`. Pixel-art images use the `pixel-art` class, and the local Press Start 2P and VT323 fonts are registered as offline font fallbacks.

The asset set includes only one Maple tree image (`tree_maple.webp`), so it is reused for all Maple growth stages. The `badges/` folder is empty; rank badges continue to use their existing SVGs. Task status is still stored as the existing `done` boolean, so the skipped icon is shown in the status legend without adding a skipped field to saved state.

## Supabase

Configure `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY` in `.env`. Sign Up and Sign In use the email address entered in the form. The current signup flow expects Supabase to return a session immediately, so configure email confirmation accordingly. The app uses only the public/anon key—never put a service-role key in client configuration.

Enable Row Level Security and add policies for authenticated users to manage their own profile, trees, quests, friendships, and messages. The friend search also needs authenticated profile lookup by username, and the `messages` table must have Realtime enabled. Supabase errors are surfaced in the UI; the local Demo remains available without an account.
