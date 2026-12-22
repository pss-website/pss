# PSS Cambodia Website

The website of Promoting Skills for Success (PSS Cambodia), with:

- the public site in **English, Khmer and French** (Home, About, Team, Programs, Impact, Get Involved, Careers, Contact);
- an **admin area** to edit page text, images, documents, team and partner lists, and to post jobs and read applications;
- a **Careers** section where people apply online with their CV;
- **offline support** and an installable app (PWA).

It runs as two Docker containers on one server:

```text
 Visitors ──HTTPS──► nginx (on the server, also serves the other apps)
                        │  127.0.0.1:8380
                        ▼
                       web  (Caddy)  ── serves the website
                        └── /api ──► api  (Node.js + SQLite)
                                        └── volume "pss-data": database, CVs, uploads, admin account
```

## Contents

1. [Deploy on a server with Docker](#1-deploy-on-a-server-with-docker)
2. [Everyday tasks](#2-everyday-tasks)
3. [Using the admin area](#3-using-the-admin-area)
4. [Local development](#4-local-development)
5. [Reference](#5-reference)
6. [Troubleshooting](#6-troubleshooting)

---

## 1. Deploy on a server with Docker

### What you need

- The website address is **<https://www.promotingskillsforsuccess.org/>**. The address without
  `www` redirects to it.
- The server **15.235.207.82**, where both `promotingskillsforsuccess.org` and
  `www.promotingskillsforsuccess.org` already point. It runs **nginx** (with Let's Encrypt
  certificates from certbot) and other apps in Docker. nginx currently serves an older copy of
  this website (no API, no admin, no Careers database); this deployment replaces it.
- About **1 GB free RAM** and **5 GB free disk** on the server.

How it fits in with the other apps:

- The website runs in its own two containers (`pss-website-web`, `pss-website-api`), with its
  own network and volumes, all named `pss-…`. It does not touch the other apps.
- It does **not** use ports 80 or 443. It listens only on `127.0.0.1:8380`, which the internet
  cannot reach. nginx keeps handling HTTPS for every domain and forwards this one to it.

All commands below are run on the server, in a terminal.

### Step 1: Check Docker

Docker is already installed for the other apps. Check that Compose works:

```bash
docker compose version
```

### Step 2: Get the code

```bash
git clone https://github.com/pss-website/pss.git pss-website
cd pss-website
```

All later commands are run in this `pss-website` folder.

### Step 3: Choose the port

```bash
cp .env.example .env
sudo ss -ltnp | grep :8380
```

If the second command prints **nothing**, port 8380 is free: go to Step 4.

If it prints a line, another app uses 8380. Choose another number (e.g. 8381), then put it in
both places:

- `.env`: `WEB_PORT=8381` (edit with `nano .env`; save with `Ctrl+O`, `Enter`, `Ctrl+X`);
- `deploy/nginx-site.conf`: `proxy_pass http://127.0.0.1:8381;`.

### Step 4: Build

```bash
docker compose build
```

The first build takes a few minutes.

### Step 5: Create the admin account

```bash
docker compose run --rm api node set-admin.js
```

Type a username (e.g. `admin`) and a password of **at least 10 characters**, twice. Keep the
password somewhere safe: it cannot be recovered, only replaced (see
[Change the admin password](#change-the-admin-password)).

### Step 6: Start the website

```bash
docker compose up -d
curl -s http://127.0.0.1:8380/api/health
```

The `curl` command must print `{"ok":true}`; use your port if you changed it. The public
website doesn't change yet: nginx still serves the old copy until Step 7.

### Step 7: Point nginx to the new website

1. Find the nginx site file that serves the domain now:

   ```bash
   grep -l promotingskillsforsuccess /etc/nginx/sites-enabled/* /etc/nginx/conf.d/*.conf 2>/dev/null
   ```

2. Keep a copy of it, then turn it off. In these commands, replace `<old-file>` with the path
   that the previous command printed:

   ```bash
   sudo cp <old-file> ~/nginx-pss-old.conf
   sudo rm <old-file>
   ```

   If the path printed was in `sites-enabled/`, this removes only the link; the original stays in
   `sites-available/`.

3. Install the new site file and check it:

   ```bash
   sudo cp deploy/nginx-site.conf /etc/nginx/sites-available/pss
   sudo ln -sf /etc/nginx/sites-available/pss /etc/nginx/sites-enabled/pss
   sudo nginx -t
   ```

   `nginx -t` must end with `test is successful`. If it reports a missing certificate file, run
   `sudo certbot certificates` and correct the two `ssl_certificate` lines in
   `/etc/nginx/sites-available/pss`.

4. Apply it. A reload doesn't interrupt the other apps:

   ```bash
   sudo systemctl reload nginx
   ```

5. Make sure certificate renewal still works:

   ```bash
   sudo certbot renew --dry-run
   ```

**To go back to the old site:** `sudo rm /etc/nginx/sites-enabled/pss`, copy
`~/nginx-pss-old.conf` back to where it was, then `sudo nginx -t && sudo systemctl reload nginx`.

### Step 8: Check it works

Open in a browser:

| Address                                                | What you should see            |
| ------------------------------------------------------ | ------------------------------ |
| `https://www.promotingskillsforsuccess.org/`           | The home page                  |
| `https://promotingskillsforsuccess.org/`               | Redirects to the `www` address |
| `https://www.promotingskillsforsuccess.org/admin`      | The admin sign-in page         |
| `https://www.promotingskillsforsuccess.org/api/health` | `{"ok":true}`                  |

Visitors who still have the old site open get the new one on their next visit. The containers
restart automatically when the server reboots. If something is wrong, see
[Troubleshooting](#6-troubleshooting).

### Optional: bring existing data from another computer

If you already used the site locally (jobs, edited text, uploaded images), copy it to the
server so you don't start empty:

1. On the old computer, stop the API, then copy the folder `server/data/` and the file
   `server/.env` to the server, into the `pss-website/server/` folder, for example:

   ```bash
   scp -r server/data server/.env user@your-server:~/pss-website/server/
   ```

2. On the server, load them into Docker:

   ```bash
   docker compose stop api
   docker run --rm -v pss-data:/data -v "$PWD/server":/src:ro alpine sh -c \
     "rm -rf /data/* /data/.[!.]* && cp -r /src/data/. /data/ && cp /src/.env /data/.env && chown -R 1000:1000 /data"
   docker compose start api
   ```

The admin account from the old computer comes along too (it is stored in `server/.env`).

---

## 2. Everyday tasks

Run these in the `pss-website` folder on the server.

### Update to a new version

```bash
git pull
docker compose build
docker compose up -d
```

Data is kept. Visitors with the site open see an "Update" button to load the new version.

### Change the admin password

```bash
docker compose run --rm api node set-admin.js
docker compose restart api
```

This also signs out everyone who is signed in.

### See status and logs

```bash
docker compose ps                 # are the containers running?
docker compose logs -f api        # API messages (Ctrl+C to stop watching)
docker compose logs -f web        # web server messages
```

### Stop, start, restart

```bash
docker compose stop               # stop the website
docker compose start              # start it again
docker compose restart            # restart both containers
```

### Back up

Everything the site stores (database, CVs, uploaded images and documents, admin account) is in
the Docker volume `pss-data`. To save it to `backups/` (the site is offline for a few seconds):

```bash
mkdir -p backups
docker compose stop api
docker run --rm -v pss-data:/data -v "$PWD/backups":/backup alpine \
  tar czf /backup/pss-data-$(date +%F).tar.gz -C /data .
docker compose start api
```

Copy the `backups/` files to another place (another computer or cloud storage) regularly.

To back up automatically every night at 2:00, run `crontab -e` and add one line (change the
folder path to yours):

```cron
0 2 * * * cd /home/ubuntu/pss-website && docker compose stop api && docker run --rm -v pss-data:/data -v "$PWD/backups":/backup alpine tar czf /backup/pss-data-$(date +\%F).tar.gz -C /data . ; docker compose start api
```

### Restore a backup

This **replaces** all current data with the backup:

```bash
docker compose stop api
docker run --rm -v pss-data:/data -v "$PWD/backups":/backup alpine sh -c \
  "rm -rf /data/* /data/.[!.]* && tar xzf /backup/pss-data-2026-12-22.tar.gz -C /data"
docker compose start api
```

Change `pss-data-2026-12-22.tar.gz` to the name of your backup file.

### Move to a new server

1. Make a backup on the old server and copy the file to the new server's `pss-website/backups/`.
2. Follow [section 1](#1-deploy-on-a-server-with-docker) on the new server, but **skip Step 5**.
3. Restore the backup (above), then change the two DNS A records to the new server (not the
   MX records, which carry the email).

---

## 3. Using the admin area

Go to `https://<your-domain>/admin` and sign in. One sign-in lasts 8 hours or until the browser
tab is closed.

| Page                 | Address           | What you can do                                                                                   |
| -------------------- | ----------------- | ------------------------------------------------------------------------------------------------- |
| Website content      | `/admin/content`  | Edit any text on any page in English, Khmer and French; replace images and PDFs; edit the team, partner logos, alumni stories, programs and impacts |
| Careers              | `/admin/careers`  | Post, edit, hide and delete jobs; read applications and download CVs                              |

Good to know:

- **Restore original** undoes an edit and brings back the built-in text, image or list.
- Jobs show on the Careers page only when their status is **Published** and the deadline has not
  passed.
- "About the role", "Responsibilities" and "Requirements" use a rich text editor (bold, headings,
  lists, links, tables).
- Applicants can upload a CV (PDF, DOC or DOCX, up to 5 MB) or email
  <info@promotingskillsforsuccess.org> instead.
- Replaced images: PNG, JPG, WEBP or GIF; documents: PDF; up to 10 MB each.
- After 10 wrong passwords from one IP address within 15 minutes, sign-in is blocked from that
  address for 15 minutes.

---

## 4. Local development

You need [Node.js](https://nodejs.org/) `20.19+` or `22.12+`.

First time only:

```bash
npm install                          # website dependencies
npm run server:install               # API dependencies
cp server/.env.example server/.env
npm run set-admin                    # choose the admin username and password
```

Every time, in two terminals:

```bash
npm run server                       # terminal 1: API on http://localhost:3000
npm run dev                          # terminal 2: website on http://localhost:5173
```

Open `http://localhost:5173/pss_cambodia_website/`. The admin is at
`http://localhost:5173/pss_cambodia_website/admin`.

Other commands:

| Command             | What it does                                                         |
| ------------------- | -------------------------------------------------------------------- |
| `npm run build`     | Builds the website into `dist/`                                      |
| `npm run preview`   | Serves the built site on `http://localhost:4173` (to test the PWA)   |
| `npm run set-admin` | Sets or changes the local admin account                              |

To test the Docker setup on your own computer, use other ports so they don't clash with
anything running locally:

```bash
WEB_PORT=8088 docker compose up -d --build
docker compose run --rm api node set-admin.js
docker compose restart api
# open http://localhost:8088
docker compose down -v               # remove it again, with its test data
```

---

## 5. Reference

### Files for deployment

| File                     | Purpose                                                              |
| ------------------------ | -------------------------------------------------------------------- |
| `docker-compose.yml`     | Defines the `web` and `api` containers and the data volumes          |
| `.env` (from `.env.example`) | The port nginx forwards to                                       |
| `Dockerfile`             | Builds the website and packages it with Caddy                        |
| `deploy/Caddyfile`       | Web server rules: `/api` forwarding, caching, security headers      |
| `deploy/nginx-site.conf` | nginx site on the server: HTTPS, `www` redirect, forwarding (Step 7) |
| `server/Dockerfile`      | Packages the API                                                     |

### Settings in `.env`

| Setting    | Default | Meaning |
| ---------- | ------- | ------- |
| `WEB_PORT` | `8380`  | Port on 127.0.0.1 where nginx reaches the website. Must match `proxy_pass` in `deploy/nginx-site.conf` |

### Where data is stored

| Docker volume      | Contents                                                                 |
| ------------------ | ------------------------------------------------------------------------ |
| `pss-data`         | `pss.db` (database), `uploads/` (CVs), `media/` (replaced images and PDFs), `.env` (admin account) |
| `pss-caddy-data`   | Caddy working files (nothing to back up)                                 |
| `pss-caddy-config` | Caddy runtime settings                                                   |

In local development the same data is in `server/data/` and `server/.env` (both ignored by git).

### Database tables

| Table          | Contents                                                                  |
| -------------- | ------------------------------------------------------------------------- |
| `jobs`         | Job posts (title, department, location, type, description, deadline, status) |
| `applications` | Applications (name, email, phone, cover letter, CV file, review status)   |
| `content`      | Edited page text (overrides `src/i18n/*.json`)                            |
| `media`        | Replaced images and documents                                             |
| `lists`        | Edited team, partner and story lists (overrides `src/content/lists.js`)   |
| `sessions`     | Admin sign-ins                                                            |

If the API cannot be reached, the website shows its built-in text, images and lists.

### Security

- Only a scrypt hash of the admin password is stored, never the password itself.
- Rich text from the job editor is cleaned on the server and again in the browser, so it cannot
  contain scripts.
- Caddy sends `nosniff`, `SAMEORIGIN` and referrer-policy headers, and the API container runs
  as a non-root user.

### Progressive web app (PWA)

- **Install**: Chrome/Edge show an install icon in the address bar; on Android use "Add to Home
  screen"; on iPhone use Share → "Add to Home Screen".
- **Offline**: the code and styles are stored on the first visit; photos, PDFs and fonts when
  first viewed; page text, lists and jobs from the last online visit. Admin pages and sending an
  application need a connection.
- **Updates**: after a new deploy, open pages show "A new version of the website is available"
  with an **Update** button. Nothing reloads on its own, so unsaved admin changes are never lost.
- Needs HTTPS (or `localhost`). Configured in `vite.config.js`; icons are in `public/icons/`.

### Project structure

```text
pss-website/
├── docker-compose.yml, Dockerfile, .env.example   Docker deployment
├── deploy/Caddyfile                                Web server configuration
├── public/                                         Files copied as-is (icons, logo)
├── src/                                            The website (Vue 3)
│   ├── views/                                      One file per page
│   ├── components/                                 Page sections, admin editors
│   ├── i18n/                                       Built-in text: en.json, kh.json, fr.json
│   ├── content/lists.js                            Built-in team, partner and story lists
│   ├── assets/                                     Styles, images, PDFs
│   ├── services/                                   API calls
│   └── router/                                     Page addresses
└── server/                                         The API (Node.js, Express, SQLite)
    ├── index.js                                    Jobs and applications
    ├── content.js                                  Website content (text, media, lists)
    ├── auth.js, set-admin.js                       Admin account and sign-in
    └── Dockerfile
```

Built with Vue 3, Vite 7, Vue Router, vue-i18n, Tailwind CSS 4, GSAP, Tiptap (rich text),
Express 5, better-sqlite3 and Caddy 2.

### GitHub Pages (old setup)

`npm run deploy` still publishes the website alone to GitHub Pages at `/pss_cambodia_website/`.
GitHub Pages cannot run the API, so it would have to be hosted elsewhere: build with
`VITE_API_URL=https://<api-host>/api npm run deploy` and set `CORS_ORIGINS` in `server/.env`.
The Docker setup above is simpler and recommended.

---

## 6. Troubleshooting

### `docker compose ps` shows `api` restarting

Run `docker compose logs api`. If it says *No admin account is set up*, do
[Step 5](#step-5-create-the-admin-account), then `docker compose up -d`.

### The site shows "502 Bad Gateway"

nginx cannot reach the website containers.

- Run `docker compose ps`: both containers must be `Up`. If not, run `docker compose up -d`.
- Run `curl -s http://127.0.0.1:8380/api/health`: it must print `{"ok":true}`.
- Check that `WEB_PORT` in `.env` and `proxy_pass` in `/etc/nginx/sites-available/pss` use the
  same port.

### The old website still shows

Another nginx site file still serves the domain. Repeat
[Step 7](#step-7-point-nginx-to-the-new-website), point 1: only `/etc/nginx/sites-enabled/pss`
may mention promotingskillsforsuccess. Then run `sudo nginx -t && sudo systemctl reload nginx`.

### CV or image uploads fail with "413 Request Entity Too Large"

nginx is limiting the upload size. Check that `client_max_body_size 12m;` is in
`/etc/nginx/sites-available/pss`, then reload nginx.

### "Port is already allocated" when starting

Another app uses port 8380. Choose another port: see [Step 3](#step-3-choose-the-port).

### Changes don't show after an update

Click **Update** in the notice at the bottom of the page, or reload with `Ctrl+Shift+R`.

### Forgot the admin password

Set a new one: see [Change the admin password](#change-the-admin-password).

### Sign-in says "Too many attempts"

Wait 15 minutes, or run `docker compose restart api` to clear the counter.

### Running out of disk space

Remove old images left by updates: `docker image prune -f`. Delete old files in `backups/`
after copying them elsewhere.
