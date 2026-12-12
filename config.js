// THIS IS THE ONLY FILE YOU EDIT. Change only the text between the quote marks.
// Where to find these 6 values: Firebase -> gear icon -> Project settings -> Your apps -> the web app -> "SDK setup and configuration" -> Config.
window.FIREBASE_CONFIG = {
  apiKey: "PASTE-apiKey-HERE",
  authDomain: "PASTE-authDomain-HERE",
  projectId: "PASTE-projectId-HERE",
  storageBucket: "PASTE-storageBucket-HERE",
  messagingSenderId: "PASTE-messagingSenderId-HERE",
  appId: "PASTE-appId-HERE"
};
// If you have not pasted real values yet, the website simply works without Google sign-in.
if (/PASTE/.test(window.FIREBASE_CONFIG.apiKey)) window.FIREBASE_CONFIG = null;
window.HOST_EMAIL = "sthapatya1001@gmail.com";
window.RECAPTCHA_KEY = "";
