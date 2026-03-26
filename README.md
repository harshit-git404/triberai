# SocialAI

A full-stack social app with AI assistance, events, chat, maps, and mobile + web clients.

## Features

### Authentication & Users
- Email/password auth with JWT access + refresh tokens (rotation and chain revocation).
- Email verification flow: send, verify, and resend; welcome email on success.
- Current-user endpoint and guarded routes via `JwtAuthGuard`.
- Profile update (name/bio/etc.) restricted to the owner.
- Avatar upload with file size/type validation and local storage at `uploads/avatars/`.
- User search by name/email; basic filtering helpers in `UsersService`.

### Real‑Time Chat & Messaging
- Chat CRUD: create direct/group chats; list chats for the current user.
- Messages: list recent messages per chat and send messages via REST.
- Socket.IO gateway with JWT auth: join/leave rooms, broadcast messages, typing indicators.
- Chat membership and roles (admin/member) persisted via TypeORM entities.

### AI Assistant
- Secured AI routes: converse, execute action, decline action.
- Google Generative AI (Gemini) integration with in‑memory conversation history and cleanup.
- Tool‑driven actions the AI can propose/execute:
  - `create_event` (title, optional description/date/location)
  - `update_event_details` (description/date/location)
  - `find_users` (interest/location filters)
  - `find_events` (category/time filters)
- Action proposals surfaced to the client before execution.

### Events
- Event CRUD with host authorization.
- Join and leave events; simple attendee management.
- Nearby events by geo radius.
- Place suggestions for events powered by the Maps service.

### Maps & Places
- Text search, nearby search, and place details via Google Maps APIs.
- Geocoding and reverse geocoding helpers.
- Photo URL generation from Google photo references.

### Visits (Check‑ins)
- Check‑in with smart enrichment from `placeId`, address geocoding, or reverse geocoding.
- Check‑out support and active‑visit queries by proximity (haversine filter in app code).
- Attendees at the same place (active visits with matching location).

### Notifications & Email
- Pluggable email transport (SMTP, SendGrid, AWS SES) via Nodemailer.
- Templated emails: verification, password reset, welcome.
- Configurable sender and base frontend URL via environment.

### Health & System
- `/health` endpoint reporting uptime and DB connectivity.
- Centralized config for third‑party APIs (Gemini, Google Maps, Email providers).

### Mobile App (React Native)
- Auth storage and token refresh via Axios interceptors.
- Chat API integration plus Socket.IO client for messages and typing events.
- Location services: permission handling, current location, and watch position.
- Maps client wrappers for search/nearby/details/geocode.
- Push notifications integration (FCM + Notifee) with channels and handlers.
- Subscriptions (RevenueCat) helpers for tiers and entitlement checks.
- Screen structure for AI Agent, Auth, Chat, Events, Profile, and Visits.

### Web App (Vite + React)
- Core UI building blocks: `ChatScreen`, `GroupFeed`, and `Layout` components.
- Mock chat data layer for local UX with AI call stubs.
- Gemini helper utilities for summaries/agent responses (client‑side mock/dev usage).

### Data & Scripts
- TypeORM entities for users, chats, messages, events, and visits.
- Database bootstrap scripts and helpers under `backend/scripts` and `setup-database.*`.
- Environment setup helper `backend/create-env.js`.

## Tech Stack
- Backend: NestJS, TypeORM, Socket.IO, Nodemailer, Axios.
- AI: Google Generative AI (Gemini 2.5 Flash).
- Maps: Google Maps Platform (Places/Geocoding APIs).
- Mobile: React Native, Axios, AsyncStorage, Notifee, Firebase Messaging, RevenueCat.
- Web: Vite + React + TypeScript.

## Notes
- Some client stubs include mock data and may target dev endpoints; production integration uses the secured backend routes shown above.
- Configure required API keys (`GEMINI_API_KEY`, `GOOGLE_MAPS_API_KEY`, email provider creds, etc.) via environment before running.
