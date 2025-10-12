/**
 * Unit tests for onUserRegistration Function
 */

const handler = require('../src/index.js');

// Mock node-appwrite
jest.mock('node-appwrite', () => {
    const mockCreateDocument = jest.fn();

    return {
        Client: jest.fn().mockImplementation(() => ({
            setEndpoint: jest.fn().mockReturnThis(),
            setProject: jest.fn().mockReturnThis(),
            setKey: jest.fn().mockReturnThis(),
        })),
        Databases: jest.fn().mockImplementation(() => ({
            createDocument: mockCreateDocument,
        })),
        ID: {
            unique: jest.fn(() => 'mock-unique-id'),
        },
    };
});

describe('onUserRegistration Function', () => {
    let mockReq;
    let mockRes;
    let mockLog;
    let mockError;
    let mockCreateDocument;

    beforeEach(() => {
        // Reset mocks
        jest.clearAllMocks();

        // Setup environment variables
        process.env.APPWRITE_ENDPOINT = 'https://cloud.appwrite.io/v1';
        process.env.APPWRITE_PROJECT_ID = 'test-project-id';
        process.env.APPWRITE_API_KEY = 'test-api-key';
        process.env.APPWRITE_DATABASE_ID = 'test-database-id';

        // Mock request object
        mockReq = {
            body: JSON.stringify({
                $id: 'test-user-id',
                email: 'test@example.com',
                phone: '+1234567890',
            }),
        };

        // Mock response object
        mockRes = {
            json: jest.fn(),
        };

        // Mock logging functions
        mockLog = jest.fn();
        mockError = jest.fn();

        // Get the mocked createDocument function
        const sdk = require('node-appwrite');
        mockCreateDocument = new sdk.Databases().createDocument;
    });

    describe('Successful Profile Initialization', () => {
        test('should create user profile with default values', async () => {
            // Mock successful document creation
            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' }) // Profile
                .mockResolvedValueOnce({ $id: 'badge-id' }) // Badge
                .mockResolvedValueOnce({ $id: 'notification-id' }); // Notification

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            // Verify profile creation
            expect(mockCreateDocument).toHaveBeenCalledWith(
                'test-database-id',
                'users',
                'test-user-id',
                expect.objectContaining({
                    userId: 'test-user-id',
                    bio: '',
                    verificationLevel: 'email',
                    reliabilityScore: 100,
                    averageRating: 0,
                    totalReviews: 0,
                    tripsHosted: 0,
                    tripsJoined: 0,
                    tripsCompleted: 0,
                    interests: [],
                    travelStyle: [],
                    languages: [],
                    verificationBadges: [],
                    idDocumentIds: [],
                    trustedContacts: [],
                    blockedUsers: [],
                })
            );

            // Verify privacy settings
            expect(mockCreateDocument).toHaveBeenCalledWith(
                'test-database-id',
                'users',
                'test-user-id',
                expect.objectContaining({
                    privacySettings: {
                        profileVisibility: 'public',
                        showLocation: true,
                        showPastTrips: true,
                    },
                })
            );

            // Verify conduct badges initialization
            expect(mockCreateDocument).toHaveBeenCalledWith(
                'test-database-id',
                'users',
                'test-user-id',
                expect.objectContaining({
                    conductBadges: {
                        friendly: 0,
                        organizer: 0,
                        adventurous: 0,
                        respectful: 0,
                    },
                })
            );
        });

        test('should award "New Member" badge', async () => {
            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            // Verify badge creation
            expect(mockCreateDocument).toHaveBeenCalledWith(
                'test-database-id',
                'badges',
                'mock-unique-id',
                expect.objectContaining({
                    userId: 'test-user-id',
                    badgeType: 'new_member',
                    badgeName: 'New Member',
                    badgeDescription: 'Welcome to Tripship! Start your journey.',
                    criteria: {},
                })
            );
        });

        test('should send welcome notification', async () => {
            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            // Verify notification creation
            expect(mockCreateDocument).toHaveBeenCalledWith(
                'test-database-id',
                'notifications',
                'mock-unique-id',
                expect.objectContaining({
                    userId: 'test-user-id',
                    type: 'system',
                    title: 'Welcome to Tripship! 🎉',
                    body: expect.stringContaining('Your account has been created successfully'),
                    relatedEntityType: 'user',
                    relatedEntityId: 'test-user-id',
                    isRead: false,
                    priority: 'normal',
                })
            );
        });

        test('should return success response with all IDs', async () => {
            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockRes.json).toHaveBeenCalledWith({
                success: true,
                message: 'User profile initialized successfully',
                data: {
                    profileId: 'test-user-id',
                    badgeId: 'badge-id',
                    notificationId: 'notification-id',
                },
            });
        });

        test('should log all operations', async () => {
            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockLog).toHaveBeenCalledWith('Event received:', expect.any(String));
            expect(mockLog).toHaveBeenCalledWith('Creating user profile for user:', 'test-user-id');
            expect(mockLog).toHaveBeenCalledWith('Profile created successfully:', 'test-user-id');
            expect(mockLog).toHaveBeenCalledWith('Creating New Member badge');
            expect(mockLog).toHaveBeenCalledWith('Badge created successfully:', 'badge-id');
            expect(mockLog).toHaveBeenCalledWith('Creating welcome notification');
            expect(mockLog).toHaveBeenCalledWith('Notification created successfully:', 'notification-id');
        });
    });

    describe('Error Handling', () => {
        test('should handle missing user ID', async () => {
            mockReq.body = JSON.stringify({});

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockError).toHaveBeenCalledWith('No user ID found in event data');
            expect(mockRes.json).toHaveBeenCalledWith(
                { success: false, error: 'No user ID provided' },
                400
            );
        });

        test('should handle profile creation failure', async () => {
            const testError = new Error('Database connection failed');
            mockCreateDocument.mockRejectedValueOnce(testError);

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockError).toHaveBeenCalledWith('Error in onUserRegistration:', 'Database connection failed');
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                    error: 'Database connection failed',
                }),
                500
            );
        });

        test('should handle badge creation failure', async () => {
            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' }) // Profile succeeds
                .mockRejectedValueOnce(new Error('Badge creation failed')); // Badge fails

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockError).toHaveBeenCalledWith('Error in onUserRegistration:', 'Badge creation failed');
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                    error: 'Badge creation failed',
                }),
                500
            );
        });

        test('should handle notification creation failure', async () => {
            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' }) // Profile succeeds
                .mockResolvedValueOnce({ $id: 'badge-id' }) // Badge succeeds
                .mockRejectedValueOnce(new Error('Notification creation failed')); // Notification fails

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockError).toHaveBeenCalledWith('Error in onUserRegistration:', 'Notification creation failed');
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                    error: 'Notification creation failed',
                }),
                500
            );
        });

        test('should handle invalid JSON in request body', async () => {
            mockReq.body = 'invalid json';

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockError).toHaveBeenCalled();
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                }),
                500
            );
        });
    });

    describe('Phone Number Handling', () => {
        test('should include phone number from event data', async () => {
            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockCreateDocument).toHaveBeenCalledWith(
                'test-database-id',
                'users',
                'test-user-id',
                expect.objectContaining({
                    phoneNumber: '+1234567890',
                })
            );
        });

        test('should handle missing phone number', async () => {
            mockReq.body = JSON.stringify({
                $id: 'test-user-id',
                email: 'test@example.com',
            });

            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockCreateDocument).toHaveBeenCalledWith(
                'test-database-id',
                'users',
                'test-user-id',
                expect.objectContaining({
                    phoneNumber: '',
                })
            );
        });
    });

    describe('Alternative User ID Formats', () => {
        test('should handle userId field instead of $id', async () => {
            mockReq.body = JSON.stringify({
                userId: 'alternative-user-id',
                email: 'test@example.com',
            });

            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'alternative-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockCreateDocument).toHaveBeenCalledWith(
                'test-database-id',
                'users',
                'alternative-user-id',
                expect.objectContaining({
                    userId: 'alternative-user-id',
                })
            );
        });
    });

    describe('Requirements Validation', () => {
        test('should satisfy Requirement 1.1 - User account creation', async () => {
            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            // Verify user profile is created in response to Auth event
            expect(mockCreateDocument).toHaveBeenCalledWith(
                expect.any(String),
                'users',
                expect.any(String),
                expect.any(Object)
            );
        });

        test('should satisfy Requirement 1.5 - Profile information storage', async () => {
            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            // Verify all required profile fields are initialized
            expect(mockCreateDocument).toHaveBeenCalledWith(
                expect.any(String),
                'users',
                expect.any(String),
                expect.objectContaining({
                    userId: expect.any(String),
                    bio: expect.any(String),
                    verificationLevel: expect.any(String),
                    interests: expect.any(Array),
                    travelStyle: expect.any(Array),
                    languages: expect.any(Array),
                    reliabilityScore: expect.any(Number),
                    averageRating: expect.any(Number),
                    privacySettings: expect.any(Object),
                    emergencyContact: expect.any(Object),
                })
            );
        });

        test('should satisfy Requirement 14.1 - Badge award system', async () => {
            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            // Verify badge is awarded
            expect(mockCreateDocument).toHaveBeenCalledWith(
                expect.any(String),
                'badges',
                expect.any(String),
                expect.objectContaining({
                    userId: 'test-user-id',
                    badgeType: 'new_member',
                    badgeName: expect.any(String),
                    earnedAt: expect.any(String),
                })
            );
        });
    });

    describe('Request Body Format Handling', () => {
        test('should handle req.body as object (not string)', async () => {
            // Appwrite sometimes passes body as already-parsed object
            mockReq.body = {
                $id: 'test-user-id',
                email: 'test@example.com',
                phone: '+1234567890',
            };

            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockCreateDocument).toHaveBeenCalledWith(
                'test-database-id',
                'users',
                'test-user-id',
                expect.objectContaining({
                    userId: 'test-user-id',
                })
            );
        });

        test('should handle req.body as string', async () => {
            // This is the default format in tests
            mockReq.body = JSON.stringify({
                $id: 'test-user-id',
                email: 'test@example.com',
            });

            mockCreateDocument
                .mockResolvedValueOnce({ $id: 'test-user-id' })
                .mockResolvedValueOnce({ $id: 'badge-id' })
                .mockResolvedValueOnce({ $id: 'notification-id' });

            await handler({ req: mockReq, res: mockRes, log: mockLog, error: mockError });

            expect(mockCreateDocument).toHaveBeenCalledWith(
                'test-database-id',
                'users',
                'test-user-id',
                expect.objectContaining({
                    userId: 'test-user-id',
                })
            );
        });
    });
});
