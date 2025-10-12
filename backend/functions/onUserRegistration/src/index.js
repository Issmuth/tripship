/**
 * onUserRegistration Function
 * 
 * VERSION: 2.0.0 - userId attribute removed
 * 
 * Triggered by: users.*.create event from Appwrite Auth
 * Purpose: Initialize user profile after registration
 * 
 * Operations:
 * - Create extended profile document in users collection
 * - Initialize default privacy settings and empty arrays
 * - Award "New Member" badge
 * - Send welcome notification
 */

const sdk = require('node-appwrite');

const FUNCTION_VERSION = '2.0.0-no-userId';

/**
 * Main function handler
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
module.exports = async ({ req, res, log, error }) => {
    try {
        // Parse the event data - req.body can be string or object
        let eventData;
        if (typeof req.body === 'string') {
            eventData = JSON.parse(req.body || '{}');
        } else {
            eventData = req.body || {};
        }

        log('='.repeat(60));
        log(`🚀 FUNCTION VERSION: ${FUNCTION_VERSION}`);
        log('='.repeat(60));
        log('Event received:', JSON.stringify(eventData));

        // Extract user ID from the event
        const userId = eventData.$id || eventData.userId;

        if (!userId) {
            error('No user ID found in event data');
            return res.json({ success: false, error: 'No user ID provided' }, 400);
        }

        // Initialize Appwrite client
        const client = new sdk.Client()
            .setEndpoint(process.env.APPWRITE_ENDPOINT)
            .setProject(process.env.APPWRITE_PROJECT_ID)
            .setKey(process.env.APPWRITE_API_KEY);

        const databases = new sdk.Databases(client);
        const databaseId = process.env.APPWRITE_DATABASE_ID;

        // Create extended profile document
        // Note: Only include attributes that exist in the database schema
        // The Auth user ID is stored in badges/notifications for reference
        const profileData = {
            bio: '',
            dateOfBirth: '',
            gender: '',
            phoneNumber: eventData.phone || '',
            profilePhotoId: '',
            coverPhotoId: '',

            // Verification
            verificationLevel: 'email',
            verificationBadges: [],
            idDocumentIds: [],

            // Preferences & Interests
            interests: [],
            travelStyle: [],
            languages: [],

            // Reputation
            reliabilityScore: 100,
            averageRating: 0,
            totalReviews: 0,

            // Conduct badges (stored as individual fields, not nested object)
            conductBadgeFriendly: 0,
            conductBadgeOrganizer: 0,
            conductBadgeAdventurous: 0,
            conductBadgeRespectful: 0,

            // Statistics
            tripsHosted: 0,
            tripsJoined: 0,
            tripsCompleted: 0,

            // Safety
            trustedContacts: [],
            blockedUsers: []
        };

        log('Creating user profile for user:', userId);

        // @ts-ignore - Using valid signature for node-appwrite v20.2.1
        const profile = await databases.createDocument(
            databaseId,
            'users',
            sdk.ID.unique(), // Generate unique document ID
            profileData
        );

        log('Profile created successfully:', profile.$id);

        // Award "New Member" badge
        const badgeData = {
            userId: userId,
            badgeType: 'new_member',
            badgeName: 'New Member',
            badgeDescription: 'Welcome to Tripship! Start your journey.',
            badgeIconUrl: '/badges/new-member.png',
            criteria: {},
            earnedAt: new Date().toISOString()
        };

        log('Creating New Member badge');

        // @ts-ignore - Using valid signature for node-appwrite v20.2.1
        const badge = await databases.createDocument(
            databaseId,
            'badges',
            sdk.ID.unique(),
            badgeData
        );

        log('Badge created successfully:', badge.$id);

        // Send welcome notification
        const notificationData = {
            userId: userId,
            type: 'system',
            title: 'Welcome to Tripship! 🎉',
            body: 'Your account has been created successfully. Complete your profile to start connecting with fellow travelers.',
            relatedEntityType: 'user',
            relatedEntityId: userId,
            actionUrl: '/profile/edit',
            actionData: {},
            isRead: false,
            priority: 'normal'
        };

        log('Creating welcome notification');

        // @ts-ignore - Using valid signature for node-appwrite v20.2.1
        const notification = await databases.createDocument(
            databaseId,
            'notifications',
            sdk.ID.unique(),
            notificationData
        );

        log('Notification created successfully:', notification.$id);

        // Return success response
        return res.json({
            success: true,
            message: 'User profile initialized successfully',
            data: {
                profileId: profile.$id,
                badgeId: badge.$id,
                notificationId: notification.$id
            }
        });

    } catch (err) {
        error('Error in onUserRegistration:', err.message);
        error('Stack trace:', err.stack);

        return res.json({
            success: false,
            error: err.message,
            details: err.response || err.stack
        }, 500);
    }
};
