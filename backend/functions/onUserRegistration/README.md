# onUserRegistration Function

## Overview

This Appwrite Function is triggered automatically when a new user registers via Appwrite Auth. It initializes the user's extended profile, awards the "New Member" badge, and sends a welcome notification.

## Trigger

- **Event**: `users.*.create` (Appwrite Auth)
- **Type**: Event-driven (automatic)

## Operations

1. **Create Extended Profile**: Creates a document in the `users` collection with default values
2. **Initialize Privacy Settings**: Sets default privacy preferences
3. **Award Badge**: Creates a "New Member" badge in the `badges` collection
4. **Send Notification**: Creates a welcome notification in the `notifications` collection

## Environment Variables

Required environment variables (configured in Appwrite Console):

- `APPWRITE_ENDPOINT` - Appwrite API endpoint
- `APPWRITE_PROJECT_ID` - Project ID
- `APPWRITE_API_KEY` - API key with database permissions
- `APPWRITE_DATABASE_ID` - Database ID

## Default Profile Values

### Verification

- `verificationLevel`: 'email' (initial level)
- `verificationBadges`: []
- `reliabilityScore`: 100 (starts at perfect score)

### Reputation

- `averageRating`: 0
- `totalReviews`: 0
- `conductBadges`: All set to 0

### Statistics

- `tripsHosted`: 0
- `tripsJoined`: 0
- `tripsCompleted`: 0

### Privacy Settings

- `profileVisibility`: 'public'
- `showLocation`: true
- `showPastTrips`: true

## Response Format

### Success Response

```json
{
  "success": true,
  "message": "User profile initialized successfully",
  "data": {
    "profileId": "user-id",
    "badgeId": "badge-id",
    "notificationId": "notification-id"
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": "Error message",
  "details": "Detailed error information"
}
```

## Testing

Run unit tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm test:watch
```

Generate coverage report:

```bash
npm test:coverage
```

## Deployment

### Using Appwrite CLI

1. Install Appwrite CLI:

```bash
npm install -g appwrite-cli
```

2. Login to Appwrite:

```bash
appwrite login
```

3. Deploy the function:

```bash
appwrite deploy function
```

### Manual Deployment

1. Go to Appwrite Console → Functions
2. Click "Create Function"
3. Configure:
   - Name: `onUserRegistration`
   - Runtime: `Node.js 18.0`
   - Events: `users.*.create`
   - Timeout: 15 seconds
4. Upload the function code
5. Set environment variables
6. Enable the function

## Error Handling

The function includes comprehensive error handling:

- Validates user ID from event data
- Catches and logs all errors
- Returns appropriate HTTP status codes
- Provides detailed error messages for debugging

## Logging

The function logs:

- Event data received
- User ID being processed
- Each operation (profile creation, badge award, notification)
- Success confirmations
- Error messages and stack traces

## Requirements Satisfied

- **1.1**: User account creation in Appwrite Auth
- **1.5**: Profile information storage and management
- **14.1**: Badge award system initialization

## Related Collections

- `users` - Extended user profiles
- `badges` - User achievement badges
- `notifications` - User notifications

## Notes

- The function uses the user's Auth ID as the document ID in the users collection for easy reference
- All operations are atomic - if any step fails, the error is logged and returned
- The function is idempotent - running it multiple times for the same user will fail gracefully if the profile already exists
