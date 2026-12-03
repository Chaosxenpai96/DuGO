// One-time script: gives an existing Firebase Auth user the admin flag.
// Usage:
//   npm install firebase-admin
//   export GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccountKey.json
//   node make-admin.js admin@example.com
// Keep the service account key private and never commit it to GitHub.
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault() });

const email = process.argv[2];
if (!email) { console.error("Usage: node make-admin.js <email>"); process.exit(1); }

admin.auth().getUserByEmail(email)
  .then((u) => admin.auth().setCustomUserClaims(u.uid, { admin: true }))
  .then(() => console.log(`${email} is now an admin. Sign out and back in on the dashboard.`))
  .catch((e) => { console.error(e.message); process.exit(1); });
