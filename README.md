# Border Complaints: front end

Screens only. There is no backend and no database here. The screens run on made-up sample data inside the browser.

## Folders

| Folder | What it is | Address while developing |
| --- | --- | --- |
| `website/` | Public website: home, how it works, help | http://localhost:5173 |
| `user-portal/` | Registration, complaint form, login and the user's own panel | http://localhost:5174 |
| `admin-panel/` | Staff logins and panels: `src/agency`, `src/director` (MD and two deputies), `src/super-admin` | http://localhost:5175 |
| `shared/` | What all three use: shadcn-style components, colours, header, footer, photos, sample data | |

Colours and sizes are in `shared/src/styles.css`. Components are in `shared/src/components/ui`.

## Run it

Install Node.js 22.12 or newer, open this folder in a terminal, then:

```
npm install
npm run dev
```

Other commands: `npm run build` (makes a `dist` folder in each app) and `npm run typecheck`.

## Try it

- Registration code: `482915`. Use made-up details and any image as the CNIC photo.
- Staff logins are at http://localhost:5175. Any password works.

| Panel | Email |
| --- | --- |
| Agency officer (Sost) | kamran@example.gov.pk |
| Agency officer (Torkham) | sana@example.gov.pk |
| Managing Director | md@example.gov.pk |
| Deputies | ayesha@example.gov.pk, tariq@example.gov.pk |
| Super admin | admin@example.gov.pk |

Changes last until the browser tab is closed. The portal and the admin panel do not see each other's changes, because there is no backend between them.

## Before it goes live

- **Backend.** Every request goes through `shared/src/lib/api.ts`. `shared/src/sample/index.ts` lists each request and the answer the screens expect. Set `VITE_API_URL` (see `.env.example` in each app) and the sample data is no longer used.
- **Security belongs in the backend.** Passwords, email codes, identity checks, CNIC photos and who can see which complaint must all be checked there. The checks in these screens are only for convenience.
- **Captcha.** `Captcha` in `shared/src/components/form.tsx` is a plain tick box. Replace it with a real service.
- **Hosting.** These are single-page apps, so the server must send every unknown address to `index.html`.
- **Footer.** Add the ministry name, address, helpline, email and hours in `shared/src/components/site.tsx`.
- **Photos.** The two photos are samples from Unsplash.
