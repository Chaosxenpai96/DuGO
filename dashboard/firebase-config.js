// Paste your Firebase WEB app config here (the apiKey and appId are the two you still need).
// Firebase console > Project settings > General > Your apps > Web app (</>) > SDK setup and configuration.
// These values are not secrets; your Firestore rules are what protect the data.
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "dugo-d2b1d.firebaseapp.com",
  projectId: "dugo-d2b1d",
  appId: "YOUR_APP_ID",
};

// Field names the dashboard reads. These match what the DuGO Android app writes
// (RequestRepository.kt, AuthRepository.kt). Change them if the app changes.
export const FIELDS = {
  collections: { users: "users", requests: "requests" },
  user: {
    name: "fullName",
    role: "role",              // "Blood Donor" counts as a donor; anything else as a blood seeker
    bloodType: "bloodType",
    createdAt: "createdAt",    // the app doesn't write this yet, so sign-up trends stay empty
    lat: "latitude",
    lng: "longitude",
    available: "availableToday",
  },
  request: {
    bloodType: "bloodType",
    status: "status",          // not written by the app; open/fulfilled comes from "fulfilled" below
    fulfilled: "fulfilled",    // true once the poster taps "Mark as Done"
    hospital: "hospital",
    location: "location",      // text only, so requests can't be placed on the map
    urgency: "urgency",        // "Urgent" or "Normal"
    createdAt: "postedAt",     // milliseconds since epoch
    lat: "latitude",
    lng: "longitude",
  },
};

// Map starts here (Dalaguete, Cebu).
export const MAP_CENTER = [9.7627, 123.5348];
