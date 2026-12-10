# DuGO Admin Dashboard

A static website that shows live DuGO activity from your Firebase Firestore: users, blood requests, blood type supply and demand, a 30-day trend, and a map around Dalaguete.

## Try it now (no setup)

Open `dashboard/index.html?demo=1` in a browser (or run `npx serve .` and visit `/?demo=1`). It shows sample data.

## Connect it to your real data

1. **Add your Firebase web config.** Firebase console > Project settings > Your apps > add a Web app. Paste the config into `firebase-config.js`.
2. **Field names** in `firebase-config.js` already match what the app writes (`fullName`, `role`, `bloodType`, `availableToday`, `postedAt`, `fulfilled`, `urgency`...). Only change them if the app's data model changes.
3. **Firestore rules:** nothing to change. `firestore.rules` already lets any signed-in user read `users` and `requests`, which is all the dashboard reads.
4. **Create an admin account.**
   - Firebase console > Authentication > Sign-in method: enable Email/Password, then Users > Add user.
   - Run `node make-admin.js your@email.com` (see the comments in that file). This sets the `admin` flag. Without it the dashboard refuses to open, even with the right password.
5. **Publish it** from the repo root: `npm i -g firebase-tools`, `firebase login`, then `firebase deploy --only hosting`. (`firebase.json` already points hosting at this folder.)

Add your hosting domain under Authentication > Settings > Authorized domains if sign-in is blocked.

## Notes

- Everything updates live; there is no refresh button.
- The dashboard only shows counts and message-free data. It does not read the `conversations` collection.
- Donors only appear on the map if they have a location saved (`latitude`/`longitude`, or a `location` GeoPoint).
- - Requests have no coordinates (only a location text), so the map shows donors only. Sign-up trends stay empty until the app saves a `createdAt` timestamp on new profiles.
- The admin check only controls who sees this page. The data itself is readable by any signed-in app user under the current rules.
