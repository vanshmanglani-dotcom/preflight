/** Public Firebase web config. These values are meant to ship to the browser; they are not secrets. */
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "AIzaSyDUJ1gMznuJf2VOqY-m857h9vq17jAx0sw",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "preflight-513620.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "preflight-513620",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "1:661113031615:web:c3b8bd9aa80b8538b0ef0a",
};
