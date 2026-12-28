# MBLAN26 — project guide for Claude

MBLAN is a Dutch LAN-party site (tournaments, a photo timeline, news, a Discord
bot, and a game per edition). Mobile-first.

## Stack

- **Laravel** (framework reports v13.x), **PHP 8**.
- **Filament v5** admin panel at `/admin` (v5 uses `Filament\Schemas\Schema`, not
  `Filament\Forms\Form` — a stray `Form` type-hint will 500 a form). Access is
  gated by `User::canAccessPanel()` → `role === 'admin'`.
- **Livewire v4** + **Alpine** (Alpine is bundled by Livewire; register custom
  components in the `alpine:init` listener in `resources/js/app.js`).
- **Tailwind** + **Vite**. **Pest** for tests.
- Prod: **Laravel Forge / DigitalOcean**. See memory `mblan-production-infra`.

## House style (important)

Dutch UI copy. Sober — **no decorative emoji** in Discord messages or general
copy (the emoji *reactions* feature is the deliberate exception).

The site is being moved to a new look, see
`docs/superpowers/specs/2026-12-28-schuur-design.md`: smooth graphics, dark
gamer style, cut corners, two neon colours and a font per edition
(`config/worlds.php`). No pixel look, no white cards. `frame-wood` and
`btn-wood` are old names for the new panels and buttons. Both games draw the
images in `public/images/game/hd/`; the original sprites next to them are kept.
Never change the rules of a game: old scores have to stay comparable.

## The barn (front page)

- `/` = `BarnController` + `BarnFeed` + `resources/views/barn.blade.php`.
  `resources/js/barn/index.js` is the page, `scene.js` the three.js scene
  (loaded on demand). Without WebGL2 it shows stills from `public/images/barn`.
- Guests never receive names, scores, photos or news, not even hidden in the
  HTML: `BarnFeed` leaves them out unless `$member` is true.
- A game belongs to one edition (`editions.game`: `maze` or `space`). Results
  count only while that edition is active; later runs go to `game_replays`.
  Never write old games' scores to the active edition.
- Trophies: `TrophyCabinet` = hand-made `Trophy` rows + tournament winners.

## Key domains

- **Tournaments** (`app/Models/Tournament.php`, `TournamentResource` +
  `RelationManager/{UsersRelationManager,RegistrationsRelationManager}`).
  Players *register* (`registrations`) then get scored (`usersWithScores` pivot
  `tournament_user`: score, ranking, team_*). Scoring presets incl. `time`:
  `Tournament::isTimeBased()` stores score as **milliseconds** via
  `App\Support\TimeScore` (min/sec/ms input, `m:ss.mmm` display, lowest wins).
  Team maker (configurable size) can post the line-up to Discord.
- **Photo timeline** (`app/Livewire/Timeline/Feed.php`, `/tijdlijn`). Post/edit
  (own = owner, any = admin) via a modal that can change the photo; scroll chase
  (`timeline-chase.js`), lightbox (`timeline-lightbox.js`), reactions.
- **News** (`NewsController`, `resources/views/news`, `NewsResource`).
- **Reactions** — polymorphic ❤️/😂/🐐 via `HasReactions` trait +
  `<livewire:reactions :model>`. On timeline + news.
- **Discord** — `DiscordWebhookService` (outbound embeds; no-op without
  `discord.webhook_url`) and a bot: `DiscordInteractionController`
  (signed via `VerifyDiscordSignature`), slash commands from
  `App\Support\DiscordCommands`, registered by `discord:register-commands`.
- **Avatars** — no uploaded photo → stable random DiceBear pixel-art
  (`User::defaultProfilePhotoUrl()`); changeable on the profile form.
- **Image uploads** — phone photos are HEIC + large. Frontend forms convert
  HEIC→JPEG and downscale in the browser (`resources/js/image-upload.js`,
  Alpine `imageUpload`); Filament FileUploads use `imageResizeTargetWidth/Height`.
  Server-side `OptimizesImages` trait + `ImageOptimizer` downscale stored images.
  `public/.user.ini` raises PHP upload limits.

## Critical gotchas

- **DEPLOY MUST BUILD ASSETS.** "Works locally, broken on prod" is almost always
  the Forge deploy not running `npm ci && npm run build` (stale Vite bundle →
  Alpine components undefined → upload/edit/timeline break) or not deploying at
  all. Confirm deploy + build before assuming a code bug. See memory
  `mblan-deploy-build-assets`.
- **Worktrees** don't get `vendor/`/`node_modules/` (git-ignored). Either
  `composer install && npm install` in the worktree, or symlink from the main
  checkout (symlinking vendor can break Laravel path resolution — a real install
  is safer). Copy `.env` in too. The dev DB is shared MySQL `mblan`; run
  `php artisan migrate` in the worktree if a new table 500s locally.
- Prefer **in-repo fixes** over hand-editing the server (memory
  `mblan-prefer-in-app-fixes`).

## Workflow

- **TDD**: write a failing Pest test, implement, green. Feature tests use
  `RefreshDatabase` (sqlite :memory:). Filament: `Livewire::test(RelationManager,
  ['ownerRecord'=>$t,'pageClass'=>EditTournament::class])->callTableAction(...)`.
- **Browser-verify UI** with Playwright against a served app (`php artisan serve
  --port=8123`, drive with `playwright-core` + system Chrome `channel:'chrome'`).
  This caught the HEIC bug that unit tests missed — always verify uploads/JS UI
  in a real browser, and screenshot. Use `$CLAUDE_JOB_DIR/tmp` for scratch.
- Commit small, push to `master` when asked.

## Who gets in

New accounts (Discord or e-mail) wait until an admin approves them under Users
in `/admin`. `App\Http\Middleware\EnsureApproved` closes every web route to them
except its short list of public ones; only add a route there if guests may see it.
