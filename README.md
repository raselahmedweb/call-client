# ChatApp Frontend

Production-grade React Native (Expo SDK 54) mobile chat application.

## Tech Stack

- **Framework**: React Native + Expo SDK 54
- **Routing**: Expo Router v4
- **State**: Redux Toolkit
- **Realtime**: Socket.IO client
- **Calling**: react-native-webrtc (WebRTC)
- **Notifications**: Expo Notifications
- **Storage**: Expo SecureStore (tokens)
- **Media**: Expo Image Picker, Expo Document Picker
- **Animations**: React Native Reanimated 3

## Project Structure

```
app/
├── _layout.tsx            # Root — Provider + AppBootstrap
├── (auth)/
│   ├── login.tsx          # Email sign-in
│   ├── register.tsx       # Account creation
│   └── verify-otp.tsx     # 6-digit OTP screen
└── (app)/
    ├── (tabs)/
    │   ├── chats.tsx       # Chat list
    │   ├── calls.tsx       # Call history
    │   ├── contacts.tsx    # Contacts management
    │   └── settings.tsx    # Profile + logout
    ├── chat/[chatId].tsx   # Chat conversation
    ├── call/[callId].tsx   # Active audio/video call
    ├── call/incoming.tsx   # Incoming call overlay
    └── profile/[userId].tsx # User profile view

components/
├── AppBootstrap.tsx        # Auth guard + socket/push init
└── chat/
    ├── MessageBubble.tsx   # Individual message with media
    └── TypingIndicator.tsx # Animated dots

store/slices/
├── authSlice.ts    # User + token state
├── chatSlice.ts    # Chats + messages (optimistic UI)
├── callSlice.ts    # Incoming/active call state
├── contactSlice.ts # Contacts
├── presenceSlice.ts # Online status
└── notificationSlice.ts # Push notifications

services/
├── api.ts          # Fetch client with token refresh
├── socket.ts       # Socket.IO singleton
├── tokenStorage.ts # SecureStore wrapper
├── notifications.ts # Expo push registration
└── media.ts        # File upload helper

hooks/
├── redux.ts        # Typed useAppSelector/Dispatch
├── useTheme.ts     # Dark/light color scheme
├── useSocket.ts    # Global socket event → Redux
└── useTyping.ts    # Debounced typing indicator
```

## Setup

### 1. Install dependencies

```bash
cd frontend
npm install
```

### 2. Environment variables

```bash
cp .env.example .env
```

Edit `.env`:
```
EXPO_PUBLIC_API_URL=http://YOUR_BACKEND_IP:5000/api/v1
EXPO_PUBLIC_SOCKET_URL=http://YOUR_BACKEND_IP:5000
```

> On physical device use your machine's local IP (not `localhost`).

### 3. Development build (required for WebRTC + SecureStore)

WebRTC requires a **development build** (not Expo Go). 

**Android:**
```bash
npx expo run:android
```

**iOS (Mac required):**
```bash
npx expo run:ios
```

Or via EAS:
```bash
npm install -g eas-cli
eas login
eas build --platform android --profile development
```

### 4. Running the dev server

After installing the dev build on your device:
```bash
npx expo start --dev-client
```

### 5. Building a preview APK

```bash
eas build --platform android --profile preview
```

Download the APK from the EAS dashboard and install on your device.

### 6. Production build

**Android (AAB for Play Store):**
```bash
eas build --platform android --profile production
```

**iOS (IPA for App Store):**
```bash
eas build --platform ios --profile production
```

## WebRTC Notes

- `react-native-webrtc` requires a **development build** — it will NOT work in Expo Go
- STUN servers (Google) are preconfigured and free
- For production: add TURN servers (e.g. Twilio, Metered.ca free tier) to `ICE_SERVERS` in `call/[callId].tsx` for NAT traversal behind firewalls

## Push Notifications Notes

- Expo Push Service is **free** with no server SDK required
- Notifications work foreground, background, and when app is closed
- For call notifications to wake the device screen on Android, a foreground service is recommended for production

## Dark Mode

The app fully supports system dark/light mode via `useColorScheme()` and the `Colors` token map in `constants/theme.ts`.

## Features Implemented

- ✅ Email OTP authentication (register + login)
- ✅ JWT access/refresh token storage in SecureStore
- ✅ Real-time messaging via Socket.IO
- ✅ Optimistic UI message sending
- ✅ Typing indicators with debounce
- ✅ Online/offline presence
- ✅ Read & delivered receipts
- ✅ Image, video, file, voice message types (upload via Cloudinary)
- ✅ Delete own messages
- ✅ Infinite scroll message pagination
- ✅ Contact management (add by phone number)
- ✅ WebRTC audio & video calls with full signaling
- ✅ Incoming call screen with accept/decline
- ✅ Expo push notifications (messages + calls)
- ✅ Dark/light mode
- ✅ User profile view
- ✅ Settings screen with avatar upload
