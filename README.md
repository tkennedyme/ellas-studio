# Ella's Studio

A writing studio for one young writer: projects with chapters, a notebook of ideas, and a private journal.
It runs as a Home Screen web app on iPad, saves everything on the device (IndexedDB), works offline,
and backs up to Google Drive.

## Files
- `index.html` home, `project.html` writing page (`#<projectId>`), `notebook.html`, `journal.html`, `settings.html`
- `studio.js` storage, Word import/export, helpers
- `drive.js` Google Drive backup (drive.file scope; folder "Ella's Studio")
- `config.js` put the Google OAuth client ID here
- `sw.js` offline cache (stale-while-revalidate: updates show on the next open)
- `manifest.webmanifest`, icons

## Google Drive setup (one time)
1. console.cloud.google.com → new project "Ella's Studio".
2. APIs & Services → Library → enable **Google Drive API**.
3. OAuth consent screen → External → app name, your email → scope `.../auth/drive.file` → add her Google address as a test user (or publish the app).
4. Credentials → Create credentials → OAuth client ID → Web application → Authorised JavaScript origins: the site's address (e.g. `https://<user>.github.io`).
5. Copy the client ID into `config.js`.

## Hosting
Any static host over HTTPS (GitHub Pages, Cloudflare Pages, Netlify). Bump `V` in `sw.js` when you want every device to drop its old cache.
