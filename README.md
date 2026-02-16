# 📖 Qurany Web Application (PWA)

A modern, fast, and completely ad-free Progressive Web Application (PWA) designed to provide a seamless Quran reading and listening experience. Built with **ASP.NET Core Razor Pages**, this project demonstrates clean architecture, external API integration, and offline-first capabilities.

🔗 **Live Demo:** [Click Here to Visit the App](https://qurany.runasp.net)

## ✨ Key Features

* **Smart Offline Mode (PWA):** Utilizes Service Workers to cache visited Surahs and the UI. Users can read previously opened Surahs even without an internet connection.
* **Synchronized Audio & Text:** Custom-built Vanilla JS audio engine that highlights each verse dynamically as the reciter reads.
* **Server-Side Caching:** Implemented `IMemoryCache` in ASP.NET Core to cache API responses, drastically reducing load times and preventing rate-limiting from external APIs.
* **Resilient API Integration:** Robust error handling and fallback mechanisms (Try-Catch) when fetching data from `api.quran.com` and `api.alquran.cloud`.
* **Responsive UI/UX:** Fully responsive design built with Bootstrap 5 and custom CSS, ensuring a native-app-like experience on mobile devices.
* **Multiple Reciters:** Dynamically loads audio files for different renowned reciters with real-time switching capabilities.

## 🛠️ Tech Stack

* **Backend:** C#, ASP.NET Core 10, Razor Pages
* **Frontend:** HTML5, Bootstrap 5, Vanilla JavaScript, CSS3
* **APIs:** Quran.com API (Verses & Audio), AlQuran.cloud API (Tafsir)
* **Performance:** IMemoryCache, Service Workers (PWA)

## 🚀 How It Works Under the Hood

1. **Data Fetching:** The backend acts as a proxy, fetching Quranic text and Tafsir from third-party APIs and caching them in memory for 24-72 hours.
2. **Audio Sync:** The frontend JavaScript calculates the exact audio file URL using a smart routing algorithm to prevent 404 errors caused by API endpoint variations.
3. **Double-Tap Logic:** Custom event listeners differentiate between a single click (plays audio) and a rapid double-click (opens Tafsir modal), bypassing default mobile browser zoom behaviors.

## 👨‍💻 Developed By

**Yousef Nour**
*Software Developer | Passionate about building impactful and scalable web applications.*
