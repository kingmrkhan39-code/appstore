# MK KING MODDED Premium Store v2

## Features
- Premium dark/purple responsive store design.
- Admin uploads APK files; server attempts to extract app name, version and icon from APK metadata. If a particular APK cannot be parsed, its filename and a default icon are used. Name/version can be overridden.
- Admin sets each app's price in PKR.
- Buy & Download creates a unique purchase request and opens WhatsApp to **+92 315 0596250** with app, amount and request ID.
- Admin manually checks payment, then approves or rejects the request in Admin → Payment requests. The customer's open page polls for approval and reveals the download link only when approved.
- Separate Hosting & Tools section. Admin pastes a URL; display name defaults to its domain and favicon is fetched automatically.
- Search and category filtering.

## Local
Requires Node.js 20+.
```bash
npm install
ADMIN_USER=youradmin ADMIN_PASSWORD='your-strong-password' SESSION_SECRET='long-random-secret' npm start
```
Open http://localhost:3000. Development fallback credentials are admin / change-this-password. Change them before public deployment.

## Render
1. Upload project to GitHub (exclude node_modules and data).
2. On Render choose New → Blueprint and connect the repository.
3. Set ADMIN_USER and a strong ADMIN_PASSWORD when prompted.
4. Deploy and open the generated URL.
5. Use Admin login to upload APKs and add hosting links.

## Important
- Payment confirmation is manual, not an automatic payment gateway. WhatsApp opens on the customer's device; the app does not send messages automatically. Only approve after independently confirming payment.
- Render persistent disks are paid and unavailable on the Free web-service plan. The included Blueprint declares a persistent disk mounted at /var/data. Without persistent storage, uploaded APKs and JSON data can be lost on restarts/redeploys.
- The website icon is fetched from Google's favicon endpoint. It is not a screenshot/preview of the whole website, and some sites may not publish a favicon.
- APK metadata extraction is best-effort and may not work with every APK.
- This starter uses JSON files and Express's in-memory session store; production-scale deployment should use a database, persistent session store and object storage.
- Only distribute APKs you own or are authorized to distribute.
