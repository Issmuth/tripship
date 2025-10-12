# Deployment Guide for onUserRegistration Function

## Prerequisites

Before deploying this function, ensure you have:

1. ✅ Completed database setup (all collections created)
2. ✅ Completed storage setup (all buckets created)
3. ✅ Valid Appwrite Cloud credentials in `.env` file
4. ✅ Appwrite CLI installed (optional, for code deployment)

## Deployment Methods

### Method 1: Using Appwrite Console (Recommended for First Time)

#### Step 1: Create the Function

1. Go to [Appwrite Console](https://cloud.appwrite.io)
2. Navigate to your project
3. Go to **Functions** in the sidebar
4. Click **Create Function**
5. Configure the function:
   - **Name**: `onUserRegistration`
   - **Runtime**: `Node.js 18.0`
   - **Entrypoint**: `src/index.js`
   - **Events**: Add `users.*.create`
   - **Timeout**: `15` seconds
   - **Execute Access**: Leave empty (triggered by events only)

#### Step 2: Set Environment Variables

In the function settings, add these environment variables:

```
APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
APPWRITE_PROJECT_ID=your-project-id
APPWRITE_API_KEY=your-api-key
APPWRITE_DATABASE_ID=your-database-id
```

#### Step 3: Upload Function Code

**Option A: Manual Upload**

1. Create a zip file of the function directory:

   ```bash
   # From backend/functions/onUserRegistration directory
   zip -r onUserRegistration.zip . -x "node_modules/*" -x "coverage/*" -x "__tests__/*"
   ```

2. In Appwrite Console, go to the function's **Deployments** tab
3. Click **Create Deployment**
4. Upload the zip file
5. Set **Entrypoint**: `src/index.js`
6. Click **Deploy**

**Option B: Using Git (if connected)**

1. Connect your Git repository in Appwrite Console
2. Set the root directory to `backend/functions/onUserRegistration`
3. Set entrypoint to `src/index.js`
4. Deploy from your branch

#### Step 4: Activate the Deployment

1. Once the build completes, go to **Deployments** tab
2. Click **Activate** on the successful deployment
3. The function is now live!

### Method 2: Using Appwrite CLI

#### Step 1: Install Appwrite CLI

```bash
npm install -g appwrite-cli
```

#### Step 2: Login to Appwrite

```bash
appwrite login
```

Follow the prompts to authenticate.

#### Step 3: Initialize Function (First Time Only)

```bash
# From backend/functions/onUserRegistration directory
appwrite init function
```

Select your project and configure:

- Function ID: `onUserRegistration`
- Name: `onUserRegistration`
- Runtime: `node-18.0`
- Entrypoint: `src/index.js`
- Events: `users.*.create`

#### Step 4: Deploy the Function

```bash
# From backend/functions/onUserRegistration directory
appwrite deploy function
```

This will:

1. Build the function
2. Upload the code
3. Create a new deployment
4. Activate it automatically

#### Step 5: Set Environment Variables

```bash
appwrite functions createVariable \
  --functionId onUserRegistration \
  --key APPWRITE_ENDPOINT \
  --value "https://cloud.appwrite.io/v1"

appwrite functions createVariable \
  --functionId onUserRegistration \
  --key APPWRITE_PROJECT_ID \
  --value "your-project-id"

appwrite functions createVariable \
  --functionId onUserRegistration \
  --key APPWRITE_API_KEY \
  --value "your-api-key"

appwrite functions createVariable \
  --functionId onUserRegistration \
  --key APPWRITE_DATABASE_ID \
  --value "your-database-id"
```

### Method 3: Using Deployment Script (Configuration Only)

Our custom script creates/updates the function configuration but doesn't upload code:

```bash
# From backend directory
node scripts/deploy-function.js onUserRegistration
```

This will:

- Create or update the function configuration
- Set environment variables
- Configure events and runtime

**Note**: You still need to upload code via Console or CLI.

## Testing the Function

### Test 1: Create a Test User

Use Appwrite Console or SDK to create a test user:

**Using Console:**

1. Go to **Auth** → **Users**
2. Click **Create User**
3. Enter email and password
4. Click **Create**

**Using SDK (Node.js):**

```javascript
const sdk = require("node-appwrite");

const client = new sdk.Client()
  .setEndpoint("https://cloud.appwrite.io/v1")
  .setProject("your-project-id")
  .setKey("your-api-key");

const users = new sdk.Users(client);

const user = await users.create(
  sdk.ID.unique(),
  "test@example.com",
  "+1234567890",
  "password123",
  "Test User"
);

console.log("User created:", user.$id);
```

### Test 2: Verify Function Execution

1. Go to **Functions** → **onUserRegistration** → **Executions**
2. You should see a new execution triggered by the user creation
3. Check the execution status (should be "Completed")
4. View logs to see the function output

### Test 3: Verify Database Records

Check that the function created the expected records:

**1. User Profile:**

```javascript
const databases = new sdk.Databases(client);

const profile = await databases.getDocument(
  "your-database-id",
  "users",
  "user-id"
);

console.log("Profile:", profile);
```

Expected fields:

- `userId`: User's ID
- `verificationLevel`: 'email'
- `reliabilityScore`: 100
- `privacySettings`: Object with default values

**2. New Member Badge:**

```javascript
const badges = await databases.listDocuments("your-database-id", "badges", [
  sdk.Query.equal("userId", "user-id"),
]);

console.log("Badges:", badges.documents);
```

Expected: One badge with `badgeType: 'new_member'`

**3. Welcome Notification:**

```javascript
const notifications = await databases.listDocuments(
  "your-database-id",
  "notifications",
  [sdk.Query.equal("userId", "user-id")]
);

console.log("Notifications:", notifications.documents);
```

Expected: One notification with welcome message

### Test 4: Check Function Logs

In Appwrite Console:

1. Go to **Functions** → **onUserRegistration** → **Executions**
2. Click on the latest execution
3. View the **Logs** tab

Expected log entries:

```
Event received: {...}
Creating user profile for user: user-id
Profile created successfully: user-id
Creating New Member badge
Badge created successfully: badge-id
Creating welcome notification
Notification created successfully: notification-id
```

## Troubleshooting

### Function Not Triggering

**Problem**: Function doesn't execute when user is created

**Solutions**:

1. Verify the function is **enabled** in settings
2. Check that event `users.*.create` is configured
3. Ensure the deployment is **activated**
4. Check function timeout (should be at least 15 seconds)

### Environment Variables Not Set

**Problem**: Function fails with "undefined" errors

**Solutions**:

1. Verify all environment variables are set in function settings
2. Check variable names match exactly (case-sensitive)
3. Redeploy the function after setting variables

### Profile Already Exists Error

**Problem**: Function fails with "Document already exists"

**Solutions**:

1. This is expected if the function runs multiple times for the same user
2. The function is not idempotent by design (first-time setup only)
3. Delete the existing profile document and try again
4. Or modify the function to check if profile exists first

### Permission Denied Errors

**Problem**: Function can't create documents

**Solutions**:

1. Verify API key has full permissions
2. Check collection permissions allow server-side writes
3. Ensure the API key is not expired

### Timeout Errors

**Problem**: Function execution times out

**Solutions**:

1. Increase timeout in function settings (max 900 seconds)
2. Check Appwrite Cloud status for performance issues
3. Optimize function code if needed

## Monitoring

### View Execution History

```bash
appwrite functions listExecutions --functionId onUserRegistration
```

### View Function Logs

```bash
appwrite functions getExecution \
  --functionId onUserRegistration \
  --executionId execution-id
```

### Set Up Alerts

In Appwrite Console:

1. Go to **Functions** → **onUserRegistration** → **Settings**
2. Enable **Logging**
3. Configure alerts for failed executions (if available)

## Updating the Function

### Update Code

1. Make changes to `src/index.js`
2. Run tests: `npm test`
3. Deploy using one of the methods above

### Update Configuration

To change events, timeout, or other settings:

**Using Console:**

1. Go to function settings
2. Update the configuration
3. Save changes

**Using CLI:**

```bash
appwrite functions update \
  --functionId onUserRegistration \
  --name onUserRegistration \
  --runtime node-18.0 \
  --events "users.*.create" \
  --timeout 15
```

## Best Practices

1. **Test Locally First**: Run unit tests before deploying
2. **Use Staging**: Test in a staging project before production
3. **Monitor Logs**: Regularly check execution logs for errors
4. **Version Control**: Tag deployments in Git
5. **Environment Variables**: Never hardcode credentials
6. **Error Handling**: Function includes comprehensive error handling
7. **Idempotency**: Consider making the function idempotent for production

## Next Steps

After successful deployment:

1. ✅ Test with multiple user registrations
2. ✅ Monitor function performance and logs
3. ✅ Implement other functions (verification, join requests, etc.)
4. ✅ Set up automated testing in CI/CD
5. ✅ Configure production monitoring and alerts

## Support

For issues:

- Check [Appwrite Documentation](https://appwrite.io/docs/functions)
- Review function logs in Console
- Check [Appwrite Discord](https://appwrite.io/discord)
- Review the function's README.md for details
