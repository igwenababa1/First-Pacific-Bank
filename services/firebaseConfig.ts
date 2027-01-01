export interface FirebasePublicWebConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  firestoreDatabaseId: string;
  storageBucket: string;
  messagingSenderId: string;
  measurementId: string;
}

// Populated at Vite dev/build transform time from workspace firebase-applet-config.json
export const firebaseConfig: FirebasePublicWebConfig = {
  projectId: '',
  appId: '',
  apiKey: '',
  authDomain: '',
  databaseURL: '',
  firestoreDatabaseId: '',
  storageBucket: '',
  messagingSenderId: '',
  measurementId: '',
};

export default firebaseConfig;
