// One-time script: gives an existing Firebase Auth user the admin flag.
// Usage:
//   npm install firebase-admin
//   set GOOGLE_APPLICATION_CREDENTIALS to the path of your service account key (.json)
//   node make-admin.js admin@example.com
// Keep the service account key private and never commit it to GitHub.
const { initializeApp, applicationDefault } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

initializeApp({ credential: applicationDefault() });

const email = process.argv[2];
if (!email) { console.error("Usage: node make-admin.js <email>"); process.exit(1); }

const auth = getAuth();
auth.getUserByEmail(email)
  .then((u) => auth.setCustomUserClaims(u.uid, { admin: true }))
  .then(() => console.log(`${email} is now an admin. Sign out and back in on the dashboard.`))
  .catch((e) => { console.error(e.message); process.exit(1); });
