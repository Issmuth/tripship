# TripShip

The backend for TripShip, a social travel platform where people plan trips together, ask to join each other's trips, chat, split costs and leave reviews. It runs on Appwrite Cloud.

## What's here

All the code lives in `backend/`.

- **Setup scripts** that create the Appwrite database: 11 collections (users, trips, join requests, messages, expenses, reviews, check-ins, notifications, reports, badges and transactions) and 5 storage buckets (profile photos, verification documents, trip media, chat files and receipts)
- **`onUserRegistration`**, an Appwrite function that runs when someone signs up. It creates their profile, sets private defaults, gives them a "New Member" badge and sends a welcome notification. It has Jest tests.

## Set it up

You need an Appwrite Cloud project and an API key. Add a `.env` file in `backend/`:

```env
APPWRITE_ENDPOINT=
APPWRITE_PROJECT_ID=
APPWRITE_API_KEY=
APPWRITE_DATABASE_ID=
```

Then:

```bash
cd backend
npm install
npm run setup:all         # create the collections and buckets
npm run verify            # check that everything is in place
npm run deploy:function   # deploy onUserRegistration
npm test
```
