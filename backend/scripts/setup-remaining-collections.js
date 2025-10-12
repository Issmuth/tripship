require('dotenv').config();
const { Client, Databases, IndexType } = require('node-appwrite');

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);
const databaseId = process.env.APPWRITE_DATABASE_ID;

async function createAttribute(collectionId, attributeData) {
    const { type, key, ...options } = attributeData;

    try {
        console.log(`    Creating ${type} attribute: ${key}...`);

        let result;
        switch (type) {
            case 'string':
                result = await databases.createStringAttribute(
                    databaseId,
                    collectionId,
                    key,
                    options.size,
                    options.required,
                    options.default,
                    options.array
                );
                break;
            case 'integer':
                result = await databases.createIntegerAttribute(
                    databaseId,
                    collectionId,
                    key,
                    options.required,
                    options.min,
                    options.max,
                    options.default,
                    options.array
                );
                break;
            case 'float':
                result = await databases.createFloatAttribute(
                    databaseId,
                    collectionId,
                    key,
                    options.required,
                    options.min,
                    options.max,
                    options.default,
                    options.array
                );
                break;
            case 'boolean':
                result = await databases.createBooleanAttribute(
                    databaseId,
                    collectionId,
                    key,
                    options.required,
                    options.default,
                    options.array
                );
                break;
            case 'datetime':
                result = await databases.createDatetimeAttribute(
                    databaseId,
                    collectionId,
                    key,
                    options.required,
                    options.default,
                    options.array
                );
                break;
            case 'enum':
                result = await databases.createEnumAttribute(
                    databaseId,
                    collectionId,
                    key,
                    options.elements,
                    options.required,
                    options.default,
                    options.array
                );
                break;
        }

        console.log(`      ✓ Attribute '${key}' created`);
        return result;
    } catch (error) {
        if (error.code === 409) {
            console.log(`      ⚠ Attribute '${key}' already exists`);
            return null;
        }
        throw error;
    }
}

async function createIndex(collectionId, indexData) {
    try {
        console.log(`    Creating index: ${indexData.key}...`);

        const result = await databases.createIndex(
            databaseId,
            collectionId,
            indexData.key,
            indexData.type,
            indexData.attributes,
            indexData.orders
        );

        console.log(`      ✓ Index '${indexData.key}' created`);
        return result;
    } catch (error) {
        if (error.code === 409) {
            console.log(`      ⚠ Index '${indexData.key}' already exists`);
            return null;
        }
        throw error;
    }
}

async function waitForAttribute(collectionId, key, maxAttempts = 30) {
    for (let i = 0; i < maxAttempts; i++) {
        try {
            const collection = await databases.getCollection(databaseId, collectionId);
            const attr = collection.attributes.find(a => a.key === key);
            if (attr && attr.status === 'available') {
                return true;
            }
        } catch (error) {
            // Continue waiting
        }
        await new Promise(resolve => setTimeout(resolve, 2000));
    }
    throw new Error(`Attribute ${key} did not become available`);
}

// Collection definitions
const collections = {
    joinRequests: {
        attributes: [
            { type: 'string', key: 'tripId', size: 255, required: true, array: false },
            { type: 'string', key: 'requesterId', size: 255, required: true, array: false },
            {
                type: 'enum',
                key: 'status',
                elements: ['pending', 'accepted', 'declined'],
                required: true,
                default: 'pending',
                array: false
            },
            { type: 'string', key: 'message', size: 1000, required: false, array: false },
            { type: 'string', key: 'responseMessage', size: 1000, required: false, array: false },
            { type: 'datetime', key: 'respondedAt', required: false, array: false },
        ],
        indexes: [
            { key: 'idx_tripId', type: IndexType.Key, attributes: ['tripId'], orders: ['ASC'] },
            { key: 'idx_requesterId', type: IndexType.Key, attributes: ['requesterId'], orders: ['ASC'] },
            { key: 'idx_status', type: IndexType.Key, attributes: ['status'], orders: ['ASC'] },
        ]
    },

    messages: {
        attributes: [
            { type: 'string', key: 'tripId', size: 255, required: true, array: false },
            { type: 'string', key: 'senderId', size: 255, required: true, array: false },
            {
                type: 'enum',
                key: 'type',
                elements: ['text', 'image', 'file', 'poll', 'system'],
                required: true,
                default: 'text',
                array: false
            },
            { type: 'string', key: 'content', size: 10000, required: false, array: false },
            { type: 'string', key: 'fileId', size: 255, required: false, array: false },
            { type: 'string', key: 'fileName', size: 255, required: false, array: false },
            { type: 'integer', key: 'fileSize', required: false, min: 0, array: false },
            { type: 'string', key: 'mimeType', size: 100, required: false, array: false },
            { type: 'string', key: 'pollQuestion', size: 500, required: false, array: false },
            { type: 'string', key: 'pollOptions', size: 200, required: false, array: true },
            { type: 'boolean', key: 'pollAllowMultiple', required: false, default: false, array: false },
            { type: 'datetime', key: 'pollExpiresAt', required: false, array: false },
            { type: 'string', key: 'readBy', size: 255, required: false, array: true },
            { type: 'boolean', key: 'isEdited', required: false, default: false, array: false },
            { type: 'boolean', key: 'isDeleted', required: false, default: false, array: false },
        ],
        indexes: [
            { key: 'idx_tripId', type: IndexType.Key, attributes: ['tripId'], orders: ['ASC'] },
            { key: 'idx_senderId', type: IndexType.Key, attributes: ['senderId'], orders: ['ASC'] },
            { key: 'idx_type', type: IndexType.Key, attributes: ['type'], orders: ['ASC'] },
        ]
    },

    expenses: {
        attributes: [
            { type: 'string', key: 'tripId', size: 255, required: true, array: false },
            { type: 'string', key: 'description', size: 500, required: true, array: false },
            { type: 'float', key: 'amount', required: true, min: 0, array: false },
            { type: 'string', key: 'currency', size: 10, required: true, default: 'USD', array: false },
            {
                type: 'enum',
                key: 'category',
                elements: ['accommodation', 'food', 'transport', 'activity', 'other'],
                required: true,
                default: 'other',
                array: false
            },
            { type: 'string', key: 'paidBy', size: 255, required: true, array: false },
            { type: 'datetime', key: 'paidAt', required: false, array: false },
            {
                type: 'enum',
                key: 'splitType',
                elements: ['equal', 'custom'],
                required: true,
                default: 'equal',
                array: false
            },
            { type: 'string', key: 'splitAmong', size: 255, required: false, array: true },
            { type: 'string', key: 'receiptIds', size: 255, required: false, array: true },
        ],
        indexes: [
            { key: 'idx_tripId', type: IndexType.Key, attributes: ['tripId'], orders: ['ASC'] },
            { key: 'idx_paidBy', type: IndexType.Key, attributes: ['paidBy'], orders: ['ASC'] },
            { key: 'idx_category', type: IndexType.Key, attributes: ['category'], orders: ['ASC'] },
        ]
    },

    reviews: {
        attributes: [
            { type: 'string', key: 'tripId', size: 255, required: true, array: false },
            { type: 'string', key: 'reviewerId', size: 255, required: true, array: false },
            { type: 'string', key: 'reviewedUserId', size: 255, required: true, array: false },
            { type: 'integer', key: 'rating', required: true, min: 1, max: 5, array: false },
            { type: 'string', key: 'comment', size: 2000, required: false, array: false },
            { type: 'string', key: 'conductBadges', size: 50, required: false, array: true },
            { type: 'boolean', key: 'isFlagged', required: false, default: false, array: false },
            { type: 'string', key: 'flagReason', size: 500, required: false, array: false },
            {
                type: 'enum',
                key: 'moderationStatus',
                elements: ['pending', 'approved', 'rejected'],
                required: false,
                default: 'approved',
                array: false
            },
            { type: 'string', key: 'response', size: 2000, required: false, array: false },
            { type: 'datetime', key: 'respondedAt', required: false, array: false },
        ],
        indexes: [
            { key: 'idx_tripId', type: IndexType.Key, attributes: ['tripId'], orders: ['ASC'] },
            { key: 'idx_reviewerId', type: IndexType.Key, attributes: ['reviewerId'], orders: ['ASC'] },
            { key: 'idx_reviewedUserId', type: IndexType.Key, attributes: ['reviewedUserId'], orders: ['ASC'] },
            { key: 'idx_rating', type: IndexType.Key, attributes: ['rating'], orders: ['DESC'] },
            { key: 'idx_moderationStatus', type: IndexType.Key, attributes: ['moderationStatus'], orders: ['ASC'] },
        ]
    },

    checkIns: {
        attributes: [
            { type: 'string', key: 'userId', size: 255, required: true, array: false },
            { type: 'string', key: 'tripId', size: 255, required: false, array: false },
            { type: 'float', key: 'latitude', required: true, min: -90, max: 90, array: false },
            { type: 'float', key: 'longitude', required: true, min: -180, max: 180, array: false },
            { type: 'string', key: 'address', size: 500, required: false, array: false },
            {
                type: 'enum',
                key: 'type',
                elements: ['manual', 'scheduled', 'sos'],
                required: true,
                default: 'manual',
                array: false
            },
            {
                type: 'enum',
                key: 'status',
                elements: ['safe', 'emergency'],
                required: true,
                default: 'safe',
                array: false
            },
            { type: 'string', key: 'message', size: 1000, required: false, array: false },
            { type: 'string', key: 'notifiedContacts', size: 255, required: false, array: true },
        ],
        indexes: [
            { key: 'idx_userId', type: IndexType.Key, attributes: ['userId'], orders: ['ASC'] },
            { key: 'idx_tripId', type: IndexType.Key, attributes: ['tripId'], orders: ['ASC'] },
            { key: 'idx_type', type: IndexType.Key, attributes: ['type'], orders: ['ASC'] },
            { key: 'idx_status', type: IndexType.Key, attributes: ['status'], orders: ['ASC'] },
        ]
    },

    notifications: {
        attributes: [
            { type: 'string', key: 'userId', size: 255, required: true, array: false },
            {
                type: 'enum',
                key: 'type',
                elements: ['message', 'join_request', 'trip_update', 'review', 'safety', 'payment', 'system'],
                required: true,
                array: false
            },
            { type: 'string', key: 'title', size: 255, required: true, array: false },
            { type: 'string', key: 'body', size: 1000, required: true, array: false },
            {
                type: 'enum',
                key: 'relatedEntityType',
                elements: ['trip', 'user', 'message', 'expense', 'review', 'none'],
                required: false,
                default: 'none',
                array: false
            },
            { type: 'string', key: 'relatedEntityId', size: 255, required: false, array: false },
            { type: 'string', key: 'actionUrl', size: 500, required: false, array: false },
            { type: 'boolean', key: 'isRead', required: false, default: false, array: false },
            { type: 'datetime', key: 'readAt', required: false, array: false },
            {
                type: 'enum',
                key: 'priority',
                elements: ['low', 'normal', 'high', 'urgent'],
                required: false,
                default: 'normal',
                array: false
            },
        ],
        indexes: [
            { key: 'idx_userId', type: IndexType.Key, attributes: ['userId'], orders: ['ASC'] },
            { key: 'idx_type', type: IndexType.Key, attributes: ['type'], orders: ['ASC'] },
            { key: 'idx_isRead', type: IndexType.Key, attributes: ['isRead'], orders: ['ASC'] },
            { key: 'idx_priority', type: IndexType.Key, attributes: ['priority'], orders: ['DESC'] },
        ]
    },

    reports: {
        attributes: [
            { type: 'string', key: 'reporterId', size: 255, required: true, array: false },
            { type: 'string', key: 'reportedUserId', size: 255, required: false, array: false },
            {
                type: 'enum',
                key: 'reportedEntityType',
                elements: ['user', 'trip', 'message', 'review'],
                required: true,
                array: false
            },
            { type: 'string', key: 'reportedEntityId', size: 255, required: true, array: false },
            {
                type: 'enum',
                key: 'reason',
                elements: ['spam', 'harassment', 'inappropriate', 'scam', 'safety', 'other'],
                required: true,
                array: false
            },
            { type: 'string', key: 'description', size: 2000, required: true, array: false },
            { type: 'string', key: 'screenshotIds', size: 255, required: false, array: true },
            {
                type: 'enum',
                key: 'status',
                elements: ['pending', 'investigating', 'resolved', 'dismissed'],
                required: false,
                default: 'pending',
                array: false
            },
            { type: 'string', key: 'moderatorId', size: 255, required: false, array: false },
            { type: 'string', key: 'moderatorNotes', size: 2000, required: false, array: false },
            {
                type: 'enum',
                key: 'actionTaken',
                elements: ['none', 'warning', 'suspension', 'ban', 'content_removed'],
                required: false,
                default: 'none',
                array: false
            },
            { type: 'datetime', key: 'resolvedAt', required: false, array: false },
        ],
        indexes: [
            { key: 'idx_reporterId', type: IndexType.Key, attributes: ['reporterId'], orders: ['ASC'] },
            { key: 'idx_reportedUserId', type: IndexType.Key, attributes: ['reportedUserId'], orders: ['ASC'] },
            { key: 'idx_status', type: IndexType.Key, attributes: ['status'], orders: ['ASC'] },
            { key: 'idx_reason', type: IndexType.Key, attributes: ['reason'], orders: ['ASC'] },
        ]
    },

    badges: {
        attributes: [
            { type: 'string', key: 'userId', size: 255, required: true, array: false },
            { type: 'string', key: 'badgeType', size: 100, required: true, array: false },
            { type: 'string', key: 'badgeName', size: 255, required: true, array: false },
            { type: 'string', key: 'badgeDescription', size: 500, required: false, array: false },
            { type: 'string', key: 'badgeIconUrl', size: 500, required: false, array: false },
            { type: 'datetime', key: 'earnedAt', required: true, array: false },
        ],
        indexes: [
            { key: 'idx_userId', type: IndexType.Key, attributes: ['userId'], orders: ['ASC'] },
            { key: 'idx_badgeType', type: IndexType.Key, attributes: ['badgeType'], orders: ['ASC'] },
            { key: 'idx_earnedAt', type: IndexType.Key, attributes: ['earnedAt'], orders: ['DESC'] },
        ]
    },

    transactions: {
        attributes: [
            { type: 'string', key: 'userId', size: 255, required: true, array: false },
            { type: 'string', key: 'tripId', size: 255, required: false, array: false },
            { type: 'string', key: 'expenseId', size: 255, required: false, array: false },
            { type: 'float', key: 'amount', required: true, min: 0, array: false },
            { type: 'string', key: 'currency', size: 10, required: true, default: 'USD', array: false },
            {
                type: 'enum',
                key: 'paymentGateway',
                elements: ['stripe', 'flutterwave', 'paypal'],
                required: true,
                array: false
            },
            { type: 'string', key: 'gatewayTransactionId', size: 255, required: false, array: false },
            { type: 'string', key: 'gatewayStatus', size: 100, required: false, array: false },
            {
                type: 'enum',
                key: 'type',
                elements: ['payment', 'refund', 'escrow_hold', 'escrow_release'],
                required: true,
                default: 'payment',
                array: false
            },
            {
                type: 'enum',
                key: 'status',
                elements: ['pending', 'processing', 'completed', 'failed', 'refunded'],
                required: true,
                default: 'pending',
                array: false
            },
            { type: 'boolean', key: 'isEscrow', required: false, default: false, array: false },
            { type: 'datetime', key: 'escrowReleaseDate', required: false, array: false },
            { type: 'datetime', key: 'escrowReleasedAt', required: false, array: false },
            { type: 'string', key: 'paymentMethod', size: 100, required: false, array: false },
            { type: 'string', key: 'failureReason', size: 500, required: false, array: false },
        ],
        indexes: [
            { key: 'idx_userId', type: IndexType.Key, attributes: ['userId'], orders: ['ASC'] },
            { key: 'idx_tripId', type: IndexType.Key, attributes: ['tripId'], orders: ['ASC'] },
            { key: 'idx_expenseId', type: IndexType.Key, attributes: ['expenseId'], orders: ['ASC'] },
            { key: 'idx_status', type: IndexType.Key, attributes: ['status'], orders: ['ASC'] },
            { key: 'idx_paymentGateway', type: IndexType.Key, attributes: ['paymentGateway'], orders: ['ASC'] },
        ]
    }
};

async function setupCollection(collectionId, collectionData) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Setting up ${collectionId} collection`);
    console.log('='.repeat(60));

    const results = {
        attributes: { created: [], existing: [], failed: [] },
        indexes: { created: [], existing: [], failed: [] }
    };

    // Create attributes
    console.log('\n  Creating attributes...');
    for (const attr of collectionData.attributes) {
        try {
            const result = await createAttribute(collectionId, attr);
            if (result) {
                results.attributes.created.push(attr.key);
                await waitForAttribute(collectionId, attr.key);
            } else {
                results.attributes.existing.push(attr.key);
            }
        } catch (error) {
            console.error(`      ✗ Failed to create attribute '${attr.key}':`, error.message);
            results.attributes.failed.push({ key: attr.key, error: error.message });
        }
    }

    console.log(`\n  Attributes - Created: ${results.attributes.created.length}, Existing: ${results.attributes.existing.length}, Failed: ${results.attributes.failed.length}`);

    if (results.attributes.failed.length > 0) {
        console.log('  ⚠ Some attributes failed. Skipping index creation for this collection.');
        return results;
    }

    // Create indexes
    console.log('\n  Creating indexes...');
    for (const index of collectionData.indexes) {
        try {
            const result = await createIndex(collectionId, index);
            if (result) {
                results.indexes.created.push(index.key);
            } else {
                results.indexes.existing.push(index.key);
            }
        } catch (error) {
            console.error(`      ✗ Failed to create index '${index.key}':`, error.message);
            results.indexes.failed.push({ key: index.key, error: error.message });
        }
    }

    console.log(`\n  Indexes - Created: ${results.indexes.created.length}, Existing: ${results.indexes.existing.length}, Failed: ${results.indexes.failed.length}`);
    console.log(`\n  ✓ ${collectionId} collection setup complete!`);

    return results;
}

async function setupAllCollections() {
    console.log('Setting up remaining collections...\n');
    console.log(`Database ID: ${databaseId}\n`);

    const overallResults = {
        collections: [],
        totalAttributes: { created: 0, existing: 0, failed: 0 },
        totalIndexes: { created: 0, existing: 0, failed: 0 }
    };

    for (const [collectionId, collectionData] of Object.entries(collections)) {
        try {
            const results = await setupCollection(collectionId, collectionData);

            overallResults.collections.push({
                id: collectionId,
                success: results.attributes.failed.length === 0
            });

            overallResults.totalAttributes.created += results.attributes.created.length;
            overallResults.totalAttributes.existing += results.attributes.existing.length;
            overallResults.totalAttributes.failed += results.attributes.failed.length;

            overallResults.totalIndexes.created += results.indexes.created.length;
            overallResults.totalIndexes.existing += results.indexes.existing.length;
            overallResults.totalIndexes.failed += results.indexes.failed.length;

        } catch (error) {
            console.error(`\n✗ Failed to setup collection '${collectionId}':`, error.message);
            overallResults.collections.push({
                id: collectionId,
                success: false,
                error: error.message
            });
        }
    }

    // Final summary
    console.log('\n\n' + '='.repeat(60));
    console.log('OVERALL SETUP SUMMARY');
    console.log('='.repeat(60));

    console.log('\nCollections:');
    overallResults.collections.forEach(col => {
        const status = col.success ? '✓' : '✗';
        console.log(`  ${status} ${col.id}${col.error ? ` - ${col.error}` : ''}`);
    });

    console.log('\nTotal Attributes:');
    console.log(`  Created: ${overallResults.totalAttributes.created}`);
    console.log(`  Already Existing: ${overallResults.totalAttributes.existing}`);
    console.log(`  Failed: ${overallResults.totalAttributes.failed}`);

    console.log('\nTotal Indexes:');
    console.log(`  Created: ${overallResults.totalIndexes.created}`);
    console.log(`  Already Existing: ${overallResults.totalIndexes.existing}`);
    console.log(`  Failed: ${overallResults.totalIndexes.failed}`);

    console.log('\n' + '='.repeat(60));

    const failedCollections = overallResults.collections.filter(c => !c.success);
    if (failedCollections.length > 0 || overallResults.totalAttributes.failed > 0) {
        console.log('\n⚠ Some collections or attributes failed. Please review the errors above.');
        process.exit(1);
    } else {
        console.log('\n✓ All remaining collections are ready!');
    }
}

setupAllCollections().catch(error => {
    console.error('\n✗ Setup failed:', error);
    process.exit(1);
});
