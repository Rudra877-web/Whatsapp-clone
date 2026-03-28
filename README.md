# ChatWave v2 💬
### Full-Featured WhatsApp-Style Chat App

---

## 🚀 How to Run
Open `index.html` in Chrome/Firefox/Edge. No server needed!

---

## ✨ All Features

### 💬 Messaging
- Send & receive text messages
- WhatsApp-style green bubbles
- Read receipts (✓ sent, ✓✓ read)
- Message timestamps
- Unread message badge

### 🖼 File & Media Sharing
- **Send photos/images** — tap 📎 → 🖼
- **Send documents** (PDF, DOC, ZIP) — tap 📎 → 📄
- **Send audio files** — tap 📎 → 🎵
- Image viewer with download button
- File download support

### 🎤 Voice Messages
- Hold the 🎤 mic button to record
- Release to send voice note
- Waveform animation while recording
- Playback with play/pause

### 📞 Voice Calls
- Full-screen voice call UI
- Call timer
- Mute mic / Toggle speaker
- Incoming call notification (if other user calls)
- Call history log in "Calls" tab

### 📹 Video Calls
- Live camera feed (real WebRTC!)
- Picture-in-picture (local video)
- Mute / Camera off buttons
- Fullscreen support
- Call timer

### 😊 Emoji
- Tap 😊 to open emoji picker
- 40+ emojis in 2 rows

### 👤 Profile
- Edit your name/avatar/status
- Choose from 10 emoji avatars
- Status visible to contacts

### 🔍 Search & Navigation
- Search chats by name or email
- Calls tab with call history
- "Call back" button in call log
- Contact info popup

### ➕ Other
- Start new chat by email
- Clear chat
- Mobile responsive
- All data in browser localStorage

---

## 🧪 Test With 2 Users

1. Open `index.html` → Register `alice@test.com`
2. Open **Incognito tab** → Register `bob@test.com`
3. Alice: tap ✏️ → enter `bob@test.com` → Start Chat
4. Send messages, images, voice notes!
5. Try calling: Bob will see incoming call notification

---

## ⚠️ Notes

- **Calls**: Voice/Video use real WebRTC for camera/mic access  
- **Cross-tab signaling**: Uses localStorage — works between tabs in same browser  
- **For real multi-device**: Would need a backend (Node.js + Socket.io + WebRTC signaling server)
- Allow microphone/camera permissions when prompted

---

ChatWave v2 © 2026 🌊
