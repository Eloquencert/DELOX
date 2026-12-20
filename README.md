# Delox

Real-time Kanban boards for teams: workspaces with roles, projects, tasks, comments, chat, notifications and an activity history. The interface is available in English and Ukrainian. The full specification is in [Project.md](Project.md).

**Stack:** Laravel 13, Octane, Reverb, PostgreSQL, Redis, Inertia, React, TypeScript, Tailwind CSS 4.

## Run locally

You need Docker, PHP 8.5 and Composer.

```bash
cp .env.example .env
composer install
./vendor/bin/sail up -d
./vendor/bin/sail artisan key:generate
./vendor/bin/sail artisan migrate --seed
./vendor/bin/sail artisan storage:link
./vendor/bin/sail npm install
./vendor/bin/sail npm run dev
```

Open <http://localhost>. The seeded account is `demo@delox.test` with the password `password`.

Sail also starts Reverb (WebSockets, port 8080) and the scheduler that sends due-date reminders. With `MAIL_MAILER=log`, verification emails are written to `storage/logs/laravel.log`.

`REVERB_HOST` is the address PHP uses inside Docker (`reverb`); `VITE_REVERB_HOST` is the one the browser uses (`localhost`).

## Checks

```bash
./vendor/bin/sail test
./vendor/bin/sail npm run build
./vendor/bin/sail pint
```
