# MK KING MODDED App Store

A Node.js + Express APK catalogue for Render. Visitors can browse/search and download APKs. Only the admin can upload or delete apps.

## Run locally
1. Install Node.js 20 or newer.
2. In this folder run `npm install`.
3. Set environment variables (recommended):
   - `ADMIN_USER=your-admin-name`
   - `ADMIN_PASSWORD=use-a-long-unique-password`
   - `SESSION_SECRET=use-a-long-random-secret`
4. Run `npm start` and open `http://localhost:3000`.

If you do not set credentials, the development defaults are `admin` / `change-this-password`. **Change them before publishing.**

## Deploy to Render
1. Create a GitHub repository and upload all project files (do not upload `node_modules`).
2. In Render choose **New + → Blueprint**, connect the repository, and let Render read `render.yaml`.
3. Enter values for `ADMIN_USER` and `ADMIN_PASSWORD` when Render asks. Use a strong, unique password.
4. Deploy. Open the generated `onrender.com` URL.
5. Open **Admin Panel**, sign in, and upload your APK files.

### Important storage note
The included Blueprint declares a persistent disk at `/var/data` so uploaded APKs and the app catalogue survive restarts/redeploys. Render persistent disks are a paid feature and are not available on the free web-service plan. If you remove the disk to stay on Render Free, uploaded files and catalogue data are stored on the temporary filesystem and can be lost whenever the service restarts or redeploys. Check Render's current pricing before deploying.

## Features
- Public app catalogue, search and category filters
- APK direct download links
- Admin-only upload and delete
- App name, version, category, description and emoji icon
- Upload size limit: 500 MB; APK extension is checked
- JSON catalogue stored alongside APKs

## Security / operational notes
- Set strong environment secrets before deployment.
- Only upload APKs you own or are authorized to distribute. Review files before publishing.
- This starter uses Express's default in-memory session store. For a high-traffic production store, use a persistent session store.
- JSON file storage is intended for a small starter app; use a database and object storage as the catalogue grows.
