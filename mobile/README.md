# SocialAI Mobile App

React Native mobile application for SocialAI - Network & Meet.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- React Native development environment set up
- iOS: Xcode and CocoaPods
- Android: Android Studio and Android SDK

### Installation

```bash
# Install dependencies
npm install

# iOS only
cd ios && pod install && cd ..

# Start Metro bundler
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android
```

## 📁 Project Structure

```
src/
├── screens/          # All screen components
│   ├── Auth/        # Login & Register
│   ├── Chat/        # Chat list, chat screen, group feed
│   ├── Visits/      # Visits list & detail
│   ├── Events/      # Events list, detail, create
│   ├── AIAgent/     # AI chat interface
│   └── Profile/     # User profiles
├── components/      # Reusable components
│   └── common/      # Button, Input, LoadingSpinner
├── services/        # API & business logic
├── hooks/           # Custom React hooks
├── navigation/      # Navigation setup
└── utils/           # Helpers & constants
```

## 🔌 Backend Integration

The app connects to the NestJS backend API. Make sure:
1. Backend is running on `http://localhost:3000` (or update `API_BASE_URL` in `.env`)
2. Database is set up and running
3. Environment variables are configured

## 📱 Features

- ✅ Authentication (Login/Register)
- ✅ Real-time Chat (WebSocket)
- ✅ Events Management
- ✅ Location-based Visits
- ✅ AI Agent Chat
- ✅ User Profiles
- ✅ Offline Support (SQLite)
- ✅ Push Notifications (Firebase)

## 🎨 Design

The app follows a clean, modern design with:
- Blue primary color (#2563eb)
- WhatsApp-like chat interface
- Card-based layouts
- Smooth animations
- Consistent spacing and typography

## 📝 Environment Variables

Copy `.env.example` to `.env` and configure:
- `API_BASE_URL` - Backend API URL
- `SOCKET_URL` - WebSocket URL
- Firebase configuration
- RevenueCat keys (for subscriptions)

## 🧪 Testing

```bash
npm test
```

## 📦 Building

### iOS
```bash
cd ios && pod install && cd ..
npm run ios:build
```

### Android
```bash
npm run android:build
```

## 🐛 Troubleshooting

### Metro bundler issues
```bash
npm start -- --reset-cache
```

### iOS build issues
```bash
cd ios
pod deintegrate
pod install
cd ..
```

### Android build issues
```bash
cd android
./gradlew clean
cd ..
```

## 📚 Documentation

- [Technical Implementation Guide](../TECHNICAL_IMPLEMENTATION_GUIDE.md)
- [Setup Instructions](../SETUP_INSTRUCTIONS.md)
- [UI Implementation Summary](../UI_IMPLEMENTATION_SUMMARY.md)







