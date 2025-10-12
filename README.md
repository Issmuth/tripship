# Tripship Backend

A comprehensive backend system for a social travel platform built on Appwrite Cloud.

## Overview

Tripship connects solo travelers and adventure seekers through a secure, scalable platform that handles user authentication, trip management, real-time messaging, payment processing, and safety features.

## Tech Stack

- **Backend Platform**: Appwrite Cloud
- **Runtime**: Node.js (for Appwrite Functions)
- **Database**: Appwrite Database (Document-based)
- **Storage**: Appwrite Storage
- **Real-time**: Appwrite Realtime
- **Authentication**: Appwrite Auth
- **Messaging**: Appwrite Messaging

## Prerequisites

- Node.js 18+ installed
- Appwrite Cloud account
- Git installed

## Getting Started

### Quick Start (5 minutes)

```bash
# 1. Install dependencies
npm install

# 2. Configure .env file with your Appwrite credentials
# See QUICKSTART.md for details

# 3. Verify your setup
npm run verify

# 4. Create database schema
npm run setup:all
```

📖 **New to the project?** Start with [QUICKSTART.md](QUICKSTART.md)

📚 **Need detailed instructions?** See [SETUP_GUIDE.md](SETUP_GUIDE.md)

### Detailed Setup Steps

1. **Create Appwrite Cloud Project**
   - Go to [Appwrite Cloud](https://cloud.appwrite.io)
   - Create a new project named "Tripship"
   - Select an appropriate region
   - Create a database named "tripship_db"
   - Generate an API key with full permissions

2. **Configure Environment Variables**
   ```bash
   # Edit .env and add your credentials
   APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
   APPWRITE_PROJECT_ID=your_project_id
   APPWRITE_API_KEY=your_api_key
   APPWRITE_DATABASE_ID=your_database_id
   ```

3. **Install Dependencies**
   ```bash
   npm install
   ```

4. **Verify Setup**
   ```bash
   npm run verify
   ```

5. **Run Setup Scripts**
   ```bash
   # Create database collections
   npm run setup:collections

   # Create storage buckets
   npm run setup:storage

   # Or run both
   npm run setup:all
   ```

## Project Structure

```
tripship-backend/
├── .env                    # Environment variables (not in git)
├── .env.example           # Example environment file
├── .gitignore             # Git ignore rules
├── README.md              # This file
├── package.json           # Node.js dependencies
├── scripts/               # Setup and utility scripts
│   ├── setup-collections.js
│   ├── setup-storage.js
│   └── deploy-functions.js
├── functions/             # Appwrite Functions
│   ├── onUserRegistration/
│   ├── processVerification/
│   ├── handleJoinRequest/
│   └── ...
└── docs/                  # Additional documentation
    ├── api.md
    ├── database-schema.md
    └── deployment.md
```

## Environment Variables

See `.env.example` for a complete list of required environment variables.

### Critical Variables

- `APPWRITE_ENDPOINT`: Your Appwrite Cloud endpoint
- `APPWRITE_PROJECT_ID`: Your project ID
- `APPWRITE_API_KEY`: Server API key with appropriate scopes
- `APPWRITE_DATABASE_ID`: Database ID (default: tripship_db)

### Third-Party Services

Configure these as you integrate each service:

- **Google Maps**: For location services
- **Stripe/Flutterwave**: For payment processing
- **Onfido**: For ID verification
- **Twilio**: For SMS alerts
- **Mixpanel**: For analytics

## Development Workflow

### Running Setup Scripts

```bash
# Set up database collections
npm run setup:collections

# Set up storage buckets
npm run setup:storage
```

### Deploying Functions

```bash
# Deploy all functions
npm run deploy:functions

# Deploy a specific function
npm run deploy:function onUserRegistration
```

### Testing

```bash
# Run unit tests
npm test

# Run integration tests
npm run test:integration

# Run with coverage
npm run test:coverage
```

## Database Collections

The system uses 11 main collections:

1. **users** - Extended user profiles
2. **trips** - Trip information and management
3. **joinRequests** - Trip join requests
4. **messages** - Chat messages
5. **expenses** - Trip expense tracking
6. **reviews** - User reviews and ratings
7. **checkIns** - Safety check-ins
8. **notifications** - User notifications
9. **reports** - Content moderation reports
10. **badges** - User achievement badges
11. **transactions** - Payment transactions

See `docs/database-schema.md` for detailed schema information.

## Storage Buckets

The system uses 5 storage buckets:

1. **profile-photos** - User profile pictures
2. **verification-documents** - ID verification documents
3. **trip-media** - Trip photos and videos
4. **chat-files** - Files shared in chats
5. **receipts** - Expense receipts

## API Documentation

See `docs/api.md` for complete API documentation.

## Security

- All sensitive data is encrypted at rest
- API keys and secrets are stored in environment variables
- Rate limiting is implemented on all endpoints
- Input validation is performed on all user inputs
- File uploads are validated and scanned

## Deployment

See `docs/deployment.md` for production deployment instructions.

## Support

For issues and questions:

- Check the documentation in the `docs/` folder
- Review the design document at `.kiro/specs/tripship-backend/design.md`
- Review the requirements at `.kiro/specs/tripship-backend/requirements.md`

## License

[Your License Here]
