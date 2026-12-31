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
                                        └── volume "pss-data": database (incl. admin account), CVs, uploads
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

### Step 3: Settings: admin address and port

```bash
cp .env.example .env
nano .env
```

**Admin address.** `ADMIN_PATH=pss-admin` is the **starting** address of the admin pages:
`https://www.promotingskillsforsuccess.org/pss-admin` (`/admin` shows "page not found"). You can
put a harder-to-guess one here (3-64 lowercase letters, numbers, `-` or `_`). It is used once, when
the admin account is created in Step 5; after that the admin changes it in the website. Save with
`Ctrl+O`, `Enter`, then quit with `Ctrl+X`.

**Port.** Check that port 8380 is free:

```bash
sudo ss -ltnp | grep :8380
```

If this prints **nothing**, port 8380 is free: go to Step 4.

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

Type a username (e.g. `admin`) and a password of **at least 10 characters**, twice. Give the
username and password to the person who manages the website. They can change the password
themselves later, from the admin pages. A forgotten password cannot be recovered, only reset with
this same command (see [Change the admin password](#change-the-admin-password)).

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
| `https://www.promotingskillsforsuccess.org/pss-admin`  | The admin sign-in page         |
| `https://www.promotingskillsforsuccess.org/admin`      | "Page not found"               |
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

The admin account from the old computer comes along too. For the live site, set a new password
afterwards (see [Change the admin password](#change-the-admin-password)).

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

**The admin does it in the website:** sign in, click **Security** (top right, next to
**Sign out**), tab **Password**, type the current password and the new one twice. The new password
works at once. Other browsers signed in with the account are signed out; the one used stays
signed in.

**Forgotten password, lost phone, or to change the username:** reset it on the server:

```bash
docker compose run --rm api node set-admin.js
```

It works at once, without a restart, and signs everyone out. It also turns two-step sign-in off;
the admin can turn it on again afterwards.

### Two-step sign-in (recommended)

With two-step sign-in on, signing in needs the password **and** a 6-digit code from an app on the
admin's phone. Someone who steals or guesses the password still cannot sign in.

To turn it on, the admin:

1. Installs an authenticator app on their phone: **Google Authenticator** or
   **Microsoft Authenticator** (free).
2. Signs in, clicks **Security**, tab **Two-step sign-in**, types the password, **Continue**.
3. In the app, adds an account and scans the QR code shown, then types the 6-digit code the app
   shows and clicks **Turn on**.

From then on, after the password the sign-in page asks for the code from the app. A new code
appears every 30 seconds; each code works only once.

To turn it off: **Security** → **Two-step sign-in** → **Turn off** (needs the password and a code).
If the phone is lost, reset the account on the server (see above).

### Change the admin address

**The admin does it in the website:** **Security** → tab **Address**, type the new address
(e.g. `office-pss-2027`) and the password, **Change address**. It works at once, without a
rebuild: the old address shows "page not found", other browsers are signed out, and the admin
continues at the new address. Bookmark it.

The address is **not** in the website's code: the browser asks the server whether an unknown
address is the admin one, and the server answers only yes or no (60 wrong guesses per 15 minutes
per IP, then always no). So the address can only be found by guessing: choose one that is hard to
guess.

**Forgot the address?** Look it up, or change it, on the server:

```bash
docker compose run --rm api node admin-path.js                 # shows it
docker compose run --rm api node admin-path.js office-pss-2027 # changes it (signs everyone out)
```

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
   The admin address comes back with the backup.
3. Restore the backup (above), then change the two DNS A records to the new server (not the
   MX records, which carry the email).

---

## 3. Using the admin area

Go to the admin address, `https://www.promotingskillsforsuccess.org/pss-admin` unless it was
changed ([Change the admin address](#change-the-admin-address)), and sign in. One sign-in lasts 8 hours or until the browser tab is closed.

| Page                 | Address           | What you can do                                                                                   |
| -------------------- | ----------------- | ------------------------------------------------------------------------------------------------- |
| Website content      | `/pss-admin/content` | Edit any text on any page in English, Khmer and French; replace images and PDFs; edit the team, partner logos, alumni stories, programs and impacts |
| Careers              | `/pss-admin/careers` | Post, edit, hide and delete jobs; read applications, download CVs and certificates                          |
| Messages             | `/pss-admin/messages` | Read messages sent from the Contact page form, reply by email, mark them done, delete them |
| News & Events        | `/pss-admin/blog`    | One on/off switch for both. **News** tab: write posts in English, Khmer and French, manage categories. **Events** tab: create events with an agenda, see who registered, mark who came, export to Excel |

Good to know:

- **Security** (top right): change the password, turn
  [two-step sign-in](#two-step-sign-in-recommended) on or off, and change the admin address.
- **Restore original** undoes an edit and brings back the built-in text, image or list.
- Jobs show on the Careers page only when their status is **Published** and the deadline has not
  passed.
- "About the role", "Responsibilities" and "Requirements" use a rich text editor (bold, headings,
  lists, links, tables).
- **News & Events on/off:** one switch for both. While it is **off** (the default), visitors see
  no "News & Events" link, and `/blog` and `/events` show "page not found". The signed-in admin
  can still open them to preview (a dark "Preview" bar shows at the bottom). Switching it **on**
  shows "News & Events" in the menu (with News and Events under it) and both links in the footer
  at once. Switching off again hides them; nothing is deleted.
- **Messages:** the Contact page form saves each message on the server. **Messages** in the
  admin menu shows how many are new (a red bubble, the number in the browser tab title, and a pop-up
  when one arrives while the admin is open; it checks every 30 seconds). Opening a message marks it read; **Reply by email** opens
  your email app with the sender's address and their message quoted (the website itself sends no
  emails, so nobody is notified: check Messages regularly). **Mark as done** when it is handled,
  and delete messages you no longer need. Spam protection: 5 messages per visitor per 10 minutes,
  200 per hour in total. Messages sent within seconds of opening the page with a hidden field filled
  in (what bots do) go to the **Spam** filter instead of the inbox: they are kept, and **Not spam**
  moves one back.
- **Get Involved / Donate on/off:** the donation page (`/get-involved`) is reached from the orange
  **Donate** button in the top bar (a heart on phones), a floating **Donate** button that appears
  bottom right when visitors scroll, the footer link and the home page button (it is not in the
  menu). In **Website content** > **Page text** > **Get Involved**, the switch at the top hides
  all of them, and
  `/get-involved` shows "page not found", also when signed in; **Preview page** next to the switch
  shows it to the admin only. It is **off**
  by default: switch it on when the page is ready. The text and QR code are kept while it is off.
- **Blog posts:** a **Draft** is hidden; **Published** shows from the publish date (a later date
  schedules the post). English title and text are required; Khmer and French are optional and
  fall back to English. Optional cover image, images inside the text (up to 8 MB each). Events
  with dates, agenda and registration go in the **Events** tab instead. **Preview** in the editor
  shows the post in each language before saving.
- **Photo album:** for events with many photos, add up to 60 in **Photo album** (select many at
  once). They show as a grid under the text; visitors open any photo full screen and swipe or use
  the arrow keys. Two or more images in a row inside the text also show as a grid.
- **Pin to top:** to show an important post first, turn on **Pin to top** in the post's
  settings, or choose **Pin to top** in its ⋯ menu. Pinned posts come before all others on the
  Blog page (the most recently pinned becomes the big featured story) and carry a "Pinned" label.
  **Unpin** puts the post back in date order.
- **Categories** (News, Events, Workshops, Digital Fresk, Climate Fresk, Gender Awareness at
  first): rename, recolour, reorder, add or remove them with **Categories**. A category that
  still has posts can't be removed.
- **Events:** each event has a date (and optional last day, times, place and map link), a
  description, an **Agenda** and **Registration**
  settings: number of seats (empty = no limit), last day to register, and what happens when it's
  full (**waiting list** or **close**). Add up to 10 extra questions to the form: **Short text**,
  **One choice** (e.g. Gender: Male / Female, with an optional "Other" box to write in),
  or **Yes / No** with up to 3 extra boxes shown after "Yes", each required or not (e.g.
  **Generation**, required, and **Class**, optional). Every form always asks full name, gender,
  email, phone and organisation / institution (required) and position / role (optional). The eye button hides a question from the
  form without deleting it (e.g. Dietary requirements), so it can be shown again later. **Duplicate** in the ⋯ menu copies an event for the next session.
- **Agenda:** sessions and breaks, each with times, a title and short description (3 languages),
  speaker and room. Items are grouped under **Morning** (before 12:00), **Afternoon** (12:00 to
  17:00) and **Evening** from their start time. For an event over several days, set its **Last
  day**: the agenda then has a tab per day (Day 1, Day 2...) in the admin and on the website.
  Breaks show as quiet, slim rows. Each session can have **Objectives** (one per line, up to 10),
  shown as a checklist.
- **Agenda PDF:** **Download PDF** on the event page opens the agenda as an A4 document (PSS
  letterhead, one table per day, objectives, page numbers) in English, Khmer or French. The
  print window opens: choose **Save as PDF**. The address is `/events/<event>/agenda`.
- **Registrations:** free, and accepted straight away while seats are left. Each person gets a
  6-character code and a QR code to show at the entrance; **Save ticket** saves them as an
  image for the phone's photos. Choose the **Ticket design** of each event in **Registration**: Khmer
  Empire, Modern, Career fair, Workshop, graduation (Diploma, Caps in the sky, Black and gold, Lotus honour, Class book), technology (Code, iPhone app, Android app, AI and robots,
  Cyber security; with the pictures of the photo frames), or a landscape: Sunset, Mountain, Sky, Summer,
  Winter, Sea, Rice field, Golden rice, or a province (see **Province tickets and photo frames** below) (drawn in `src/components/events/tickets`; to add
  one, also add its id to `TICKET_STYLES` in `src/components/events/ticket.js` and `server/events.js`).
  The Angkor Wat photo (Balon Greyjoy, public domain) and Apsara photo (LayannAlkasaji, CC0) are from
  Wikimedia Commons, like the landscapes: Ethan Robertson (sunset), Philipp Reiner (mountain),
  Kaushik Panchal (sky), Sarah Bürvenich (summer), Jonathan Bean (winter), Elise Iovenko (sea), all
  CC0; DHN (rice field) and Balon Greyjoy (golden rice), public domain. The same phone or email can't register twice for an
  event. When someone registered is cancelled or deleted, the first person on the waiting list
  moves up automatically and is marked "Moved up from the waiting list": call them, because the
  website sends **no emails**. Use **Export to Excel** for a list. The form asks people to agree that PSS keeps their details. Delete
  registrations you no longer need (deleting an event deletes its registrations too).
- **Graduation tickets and photo frames:** names and colours are in `src/components/events/tickets/graduates.js`, the drawings in
  `graduation.js` there and in `src/components/events/frames`. The year in large letters is the one in the title, or else in the date.
  The flying caps are cut out of [Nile C Kinnick High School Class of 2026 Graduation](https://commons.wikimedia.org/wiki/File:Nile_C_Kinnick_High_School_Class_of_2026_Graduation_(9733093).jpg),
  U.S. Navy photo by Quinton Lee, public domain.
- **Province tickets and photo frames:** the list, with the names, colours and photo credits, is `src/components/events/tickets/provinces.js`;
  to add a province, follow the note at its top. The photos are from Wikimedia Commons, cut and with small colour
  changes. CC BY licences ask to name the photographer: the ticket does it in small letters on the photo, so keep that line.
  - Phnom Penh: [Wat Phnom (1)](https://commons.wikimedia.org/wiki/File%3AWat_Phnom_%281%29.jpg), Radosław Botev, CC BY 3.0 pl
  - Siem Reap: [Ta Prohm (III)](https://commons.wikimedia.org/wiki/File%3ATa_Prohm_%28III%29.jpg), Supanut Arunoprayote, CC BY 4.0
  - Battambang: [Aerial view of Battambang city](https://commons.wikimedia.org/wiki/File%3AAerial_view_of_Battambang_city.jpg), Maharaja1994, CC BY 4.0
  - Kampot: [Bokor view](https://commons.wikimedia.org/wiki/File%3ABokor_view.jpg), Petr Ruzicka, CC BY 2.0
  - Kep: [Cambodia (50447026987)](https://commons.wikimedia.org/wiki/File%3ACambodia_%2850447026987%29.jpg), Nina R, CC BY 2.0
  - Kampong Som: [Koh Rong - Cambodia (50925115453)](https://commons.wikimedia.org/wiki/File%3AKoh_Rong_-_Cambodia_%2850925115453%29.jpg), Rômulo Gama Ferreira, CC BY 2.0
  - Mondulkiri: [Chrey Thom Waterfall Mondulkiri](https://commons.wikimedia.org/wiki/File%3AChrey_Thom_Waterfall_Mondulkiri.jpg), wikirictor, Public domain
  - Pursat: [Pursat Jade Ptel Roundabout](https://commons.wikimedia.org/wiki/File%3APursat_Jade_Ptel_Roundabout.png), Camsep7, CC0
  - Kampong Cham: [Kampong Cham, Cambodia. 3](https://commons.wikimedia.org/wiki/File%3AKampong_Cham%2C_Cambodia._3.jpg), James Antrobus, CC BY 2.0
  - Kampong Chhnang: [Kong Rei Mountain by Sovithya - panoramio](https://commons.wikimedia.org/wiki/File%3AKong_Rei_Mountain_by_Sovithya_-_panoramio.jpg), sovithya, CC BY 3.0
  - Prey Veng: [Kor An Doeuk, Cambodia - panoramio](https://commons.wikimedia.org/wiki/File%3AKor_An_Doeuk%2C_Cambodia_-_panoramio.jpg), Fumihiko Ueno, CC BY 3.0
  - Kampong Thom: [01222025 Sambour, Prasat Srang Preah Praying Rain, Hindu temple Central Cambodia - 2](https://commons.wikimedia.org/wiki/File%3A01222025_Sambour%2C_Prasat_Srang_Preah_Praying_Rain%2C_Hindu_temple_Central_Cambodia_-_2.jpg), Ms Sarah Welch, CC0
  - Kandal: [Chet Dey Mak Proum](https://commons.wikimedia.org/wiki/File%3AChet_Dey_Mak_Proum.jpg), n ole, CC BY 2.0
  - Pailin: [Eight Doors Direction Temple (Phnom Yat)](https://commons.wikimedia.org/wiki/File%3AEight_Doors_Direction_Temple_%28Phnom_Yat%29.jpg), Kiensvay, CC0
- **Photo frames:** in the event's **Photo frames** tab, choose ready-made frames (Khmer Empire, Khmer
  New Year, Water Festival, technology, seasons, provinces, ...) or add your own PNG with a see-through middle. Visitors open
  `/events/<event>/frame`, add their photo, move and zoom it, then save or share it. The colours of the
  photo follow the frame (`grade.js`; visitors can turn this off), and
  skin is made a little smoother (`retouch.js`; a slider sets how much, 0 = off). The photo stays
  in their browser; the server never gets it. Frames are drawn in `src/components/events/frames`; to
  add one, also add its id to `FRAMES` in `index.js` there and `FRAME_STYLES` in `server/events.js`.
  Pictures (all CC0). From WordPress Photos: Bayon by Aditya Kane, lotus
  and glass towers by CHiSA, marigolds by Bikram, golden lights by Nilo Velez, balloons by Awais Asghar,
  handshake by kylerunner, pencils by onikart, graduation cap and circuit board
  by Topher, Buddha by mriduljp, rower by Fanny Nyayic, golden water by Tiffany Bridge, clay pot by Shaddam
  Hossain, network cables by Moses Cursor Ssebunya, servers by Scott McKeown, robot arm by Manjil Aryal.
  Khmer pagoda in Stung Trung: U.S. Marine Corps, public domain (Wikimedia Commons). Others: angkunh seed
  (iNaturalist), frangipani by alexei_tm
  (iNaturalist), fireworks by Aaron Burden and Travel Photographer (StockSnap), rice ears by leaf0605
  and gerardgaya (iNaturalist).
  Snowy pines by Tyson Dudley, snow by Patrick Hendry (Unsplash, on Wikimedia Commons);
  the wave is the summer photo. Sunset, mountains, clouds and beach are the ticket photos; the leaves
  are "Tropical palm (Unsplash)" from Wikimedia Commons, CC0. The two rice fields are the ticket photos.
- **Check-in at the door:** in **Registrations**, the **Door volunteers** strip shows the
  event's 6-digit PIN. **Copy link and PIN** and send it to the volunteers; they open the link
  (`/checkin/<event>`) on a phone, enter the PIN and check people in four ways:
  - **Scan** the QR code on the person's ticket with the phone camera;
  - **Code**: type the 6 characters (it checks in by itself after the 6th);
  - **Search** by name, phone or organisation (only the last 3 digits of phones are shown);
  - **Walk-in**: add someone who didn't register (name, gender, phone, organisation).

  Each check-in can be undone. The admin, already signed in, opens it from the **Check-in**
  button without a PIN. The PIN only opens check-in for that one event, not the admin area;
  **New PIN** signs out every volunteer (do it after the event). The camera needs HTTPS:
  it works on the live website and on `localhost`, not on a plain `http://` address. The
  **Came** column fills in by itself, and you can still tick it by hand.
- **Attendance sheet:** the **Attendance sheet** button (also **Sheet** on the check-in screen)
  prints everyone registered on landscape A4: name, gender, organisation, position, phone, code,
  a tick box and a signature column, plus empty rows for walk-ins. Keep it as a backup if the
  internet is down. It has phone numbers: keep the paper safe and shred it after the event.
- Applicants give a Cambodian mobile number, their expected salary, a cover letter and a CV (PDF,
  DOC or DOCX, up to 5 MB), and can add up to 5 certificates (PDF, JPG or PNG, up to 5 MB each).
  Everyone applies with the form: the Careers pages no longer offer applying by email.
- **Sharing on Facebook, Telegram, WhatsApp, etc.:** a shared job, news post or event shows a
  picture (1200 x 630) made automatically from its title, date, place and cover photo. For a
  job, upload the photo in the job editor (**Photo for sharing**); without one it uses the standard
  photo (`server/assets/photo.jpg`). Shared from the Khmer or French site, the preview is
  in that language. These services remember old previews: to refresh one, paste the link in
  Facebook's [Sharing Debugger](https://developers.facebook.com/tools/debug/) and click **Scrape
  Again**, or send it to **@WebpageBot** in Telegram.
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
`http://localhost:5173/pss_cambodia_website/admin` (the local admin address starts as `admin`; see
it with `npm run admin-path`, or change it in **Security**).

Other commands:

| Command             | What it does                                                         |
| ------------------- | -------------------------------------------------------------------- |
| `npm run build`     | Builds the website into `dist/`                                      |
| `npm run preview`   | Serves the built site on `http://localhost:4173` (to test the PWA)   |
| `npm run set-admin` | Creates the local admin account, or resets its password              |
| `npm run admin-path` | Shows the local admin address (`npm run admin-path -- new-address` changes it) |

To test the Docker setup on your own computer, use other ports so they don't clash with
anything running locally:

```bash
WEB_PORT=8088 docker compose up -d --build
docker compose run --rm api node set-admin.js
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
| `ADMIN_PATH` | `pss-admin` | Starting address of the admin pages, used when the account is created. Then changed in the admin |
| `WEB_PORT` | `8380`  | Port on 127.0.0.1 where nginx reaches the website. Must match `proxy_pass` in `deploy/nginx-site.conf` |

### Where data is stored

| Docker volume      | Contents                                                                 |
| ------------------ | ------------------------------------------------------------------------ |
| `pss-data`         | `pss.db` (database), `uploads/` (CVs and certificates), `media/` (replaced images and PDFs), `blog/` (blog images), `events/` (event images), `jobs/` (job photos), `.env` (optional settings) |
| `pss-caddy-data`   | Caddy working files (nothing to back up)                                 |
| `pss-caddy-config` | Caddy runtime settings                                                   |

In local development the same data is in `server/data/` (ignored by git).

### Database tables

| Table          | Contents                                                                  |
| -------------- | ------------------------------------------------------------------------- |
| `jobs`         | Job posts (title, department, location, reporting to, type, announcement, description, deadline, status) |
| `applications` | Applications (name, email, phone, expected salary, cover letter, CV, certificates, review status)   |
| `content`      | Edited page text (overrides `src/i18n/*.json`)                            |
| `media`        | Replaced images and documents                                             |
| `lists`        | Edited team, partner and story lists (overrides `src/content/lists.js`)   |
| `blog_posts`   | Blog posts (texts in 3 languages, category, status, dates, cover, pinned)  |
| `blog_categories` | Blog categories (names in 3 languages, colour, order)                 |
| `events`       | Events (texts in 3 languages, dates, place, agenda, registration settings, check-in PIN) |
| `event_registrations` | People who registered (name, gender, phone, email, organisation, position, answers, status, check-in time) |
| `contact_messages` | Messages from the Contact page (name, email, subject, message, status new / read / done) |
| `settings`     | Site switches (`blog_enabled`: News & Events; `get_involved_enabled`: Get Involved / Donate) |
| `admin_account` | The admin username, password hash, two-step secret and admin address (one row) |
| `sessions`     | Admin sign-ins                                                            |

If the API cannot be reached, the website shows its built-in text, images and lists.

### Security

- Only a scrypt hash of the admin password is stored, never the password itself.
- Optional two-step sign-in with an authenticator app (TOTP); each code works only once.
- The admin address is kept on the server, not in the website's code, and can only be found by
  guessing (limited per IP). The admin pages ask search engines not to list them. The real
  protection stays the sign-in, checked by the server on every admin request.
- Changing the password in the admin asks for the current password, and wrong tries count towards
  the sign-in limit, so a computer left signed in is not enough to take over the account.
- Rich text from the job editor is cleaned on the server and again in the browser, so it cannot
  contain scripts.
- Door volunteers sign in with the event's check-in PIN: it opens check-in for that event only,
  wrong PINs are limited per IP, sign-ins last 18 hours and end when a new PIN is made or the
  API restarts.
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
    ├── blog.js                                     Blog posts, categories, images, on/off switch
    ├── events.js                                   Events, agenda, registrations, waiting list, on/off switch
    ├── auth.js, totp.js                            Admin account, sign-in, two-step codes, admin address
    ├── set-admin.js, admin-path.js                 Server commands: reset the account, show/change the address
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

nginx is limiting the upload size. Check that `client_max_body_size 35m;` is in
`/etc/nginx/sites-available/pss`, then reload nginx.

### The admin address shows "page not found"

- The address may have been changed in **Security**. Look it up on the server:
  `docker compose run --rm api node admin-path.js`.
- After many mistyped addresses, the server answers "no" for 15 minutes from that connection. Wait,
  or try from another network.
- Editing `ADMIN_PATH` in `.env` does not change an existing address: use **Security** or
  `admin-path.js`.

### "Port is already allocated" when starting

Another app uses port 8380. Choose another port: see [Step 3](#step-3-choose-the-port).

### Changes don't show after an update

Click **Update** in the notice at the bottom of the page, or reload with `Ctrl+Shift+R`.

### Lost the phone with the authenticator app

Reset the account on the server: `docker compose run --rm api node set-admin.js`. This turns
two-step sign-in off; sign in with the password, then turn it on again with the new phone.

### Forgot the admin password

Reset it on the server: `docker compose run --rm api node set-admin.js`. See
[Change the admin password](#change-the-admin-password).

### Sign-in says "Too many attempts"

Wait 15 minutes, or run `docker compose restart api` to clear the counter.

### Running out of disk space

Remove old images left by updates: `docker image prune -f`. Delete old files in `backups/`
after copying them elsewhere.
