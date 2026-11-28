# 📺 NetPlayer IPTV — Live Broadcast & Stream Console

![Status](https://shields.io)
![Platform](https://shields.io)
![License](https://shields.io)

**NetPlayer IPTV** is a modern, browser-based live broadcast and IPTV stream console designed for effortless playback, channel management, and real-time streaming directly from the web—no external media players required.

🔗 **Live Application:** [netplayer-akshay.ai.studio](https://ai.studio)

---

## 📋 Table of Contents
- [Overview](#-overview)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Running Locally](#running-locally)
- [Usage Guide](#-usage-guide)
- [Project Structure](#-project-structure)
- [Troubleshooting](#-troubleshooting)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [Disclaimer](#-disclaimer)
- [License](#-license)

---

## 🔍 Overview

Managing and watching IPTV streams on the web often requires clunky desktop software or browser extensions. **NetPlayer IPTV** solves this by providing a unified, console-style web interface where users can load `.m3u` / `.m3u8` playlists, browse organized channel directories, and stream live broadcasts with adaptive bitrate playback.

---

## ✨ Key Features

- **📡 Live Broadcast Console:** Clean, theater-inspired dashboard built for distraction-free viewing and rapid channel switching.
- **📂 M3U / M3U8 Playlist Parsing:** Import playlists via direct URL or local file upload with automatic channel metadata extraction (logos, groups, and stream links).
- **⚡ Adaptive HLS Streaming:** Smooth, low-latency playback powered by modern HTML5 video and HLS streaming engines.
- **🔎 Search & Category Filtering:** Instantly filter hundreds of live channels by name, category, country, or group tag.
- **⭐ Favorites & Recent Channels:** Bookmark frequently watched channels for one-click access.
- **📱 Fully Responsive UI:** Optimized layout that adapts smoothly across desktop monitors, tablets, and mobile browsers.
- **🎛️ Custom Player Controls:** Built-in controls for volume, mute, theater mode, fullscreen, and stream status diagnostics.

---

## 🛠️ Tech Stack

*(Update this section to reflect your exact dependencies)*

- **Frontend Framework:** React / TypeScript / Next.js *(or Vanilla JS / HTML5 / CSS3)*
- **Styling:** Tailwind CSS
- **Media Engine:** HLS.js / HTML5 `<video>` API
- **Icons:** Lucide Icons / Heroicons
- **Deployment:** Google AI Studio Web Hosting

---

## 🚀 Getting Started

Follow these steps to run a local copy of **NetPlayer IPTV** on your machine.

### Prerequisites
- [Node.js](https://nodejs.org) (v18.0 or higher recommended)
- `npm` or `yarn` package manager

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/akshaynaidu-dev/netplayer-iptv.git
   ```

2. **Navigate into the project directory:**
   ```bash
   cd netplayer-iptv
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

### Running Locally

Start the local development server:
```bash
npm run dev
```
Open your browser and visit `http://localhost:3000` (or the port shown in your terminal).

To create a production build:
```bash
npm run build
```

---

## 📖 Usage Guide

1. **Open the Console:** Launch the app locally or visit [netplayer-akshay.ai.studio](https://ai.studio).
2. **Load a Stream or Playlist:**
   - Paste a valid `.m3u` or `.m3u8` playlist URL into the input bar, **or**
   - Upload a local `.m3u` file from your device, **or**
   - Enter a single direct `.m3u8` live stream link.
3. **Select a Channel:** Browse the channel list or use the search bar to select a broadcast.
4. **Control Playback:** Use the on-screen console controls to adjust volume, toggle fullscreen, or switch channels seamlessly.

---

## 📁 Project Structure

```text
netplayer-iptv/
├── public/              # Static assets, favicons, and icons
├── src/
│   ├── components/      # Reusable UI components (Player, Sidebar, ChannelCard)
│   ├── hooks/           # Custom hooks for HLS playback and playlist parsing
│   ├── utils/           # M3U parser and stream validation helpers
│   ├── App.tsx          # Main application layout and state management
│   └── main.tsx         # Application entry point
├── index.html           # Root HTML template
├── package.json         # Project dependencies and scripts
└── README.md            # Project documentation
```

---

## 🔧 Troubleshooting

| Issue | Possible Cause | Solution |
| :--- | :--- | :--- |
| **Stream fails to load** | CORS restrictions on the stream host | Ensure the stream server allows cross-origin requests or test with a CORS-enabled `.m3u8` URL. |
| **Mixed Content Error** | Loading an `http://` stream on an `https://` site | Use `https://` stream links when accessing the hosted version. |
| **Buffering / Stuttering** | Network bandwidth or server load | Check your internet connection or try a lower-bitrate stream variant. |

---

## 🗺️ Roadmap

- [ ] Electronic Program Guide (EPG / XMLTV) integration
- [ ] Picture-in-Picture (PiP) multi-stream mode
- [ ] Local storage persistence for custom playlists and favorites
- [ ] Keyboard shortcuts for channel surfing (`Up`/`Down` arrows, `M` to mute, `F` for fullscreen)
- [ ] Dark / High-Contrast console themes

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the project.
2. Create your feature branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

---

## ⚠️ Disclaimer

**NetPlayer IPTV** is strictly a client-side media player and stream console interface. This repository and its hosted demo **do not host, provide, store, or distribute** any video streams, television channels, or copyrighted media content. Users are solely responsible for ensuring they have the legal right to access and stream any playlists or URLs loaded into the player.

---

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for more information.
