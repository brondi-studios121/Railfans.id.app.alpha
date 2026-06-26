const firebaseConfig = {
  apiKey: "AIzaSyB8sp7t52IBjDYL4OLXj7OZYOcnGpt5AlE",
  authDomain: "railfansidapp.firebaseapp.com",
  projectId: "railfansidapp",
  storageBucket: "railfansidapp.firebasestorage.app",
  messagingSenderId: "473394778388",
  appId: "1:473394778388:web:a5f49c888ac29528b63201",
  measurementId: "G-8RJ5SGMPF2"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();
console.log('🔥 Firebase siap!');