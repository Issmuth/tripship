require('dotenv').config();
const { Client, Databases, IndexType } = require('node-appwrite');

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);
const databaseId = process.env.APPWRITE_DATABASE_ID;
const collectionId = 'users';

async function createAttribute(attributeData) {
    const { type, key, ...options } = attributeData;

    try {
        console.log(`  Creating ${type} attribute: ${key}...`);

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

        console.log(`    ✓ Attribute '${key}' created`);
        return result;
    } catch (error) {
        if (error.code === 409) {
            console.log(`    ⚠ Attribute '${key}' already exists`);
            return null;
        }
        throw error;
    }
}

async function createIndex(indexData) {
    try {
        console.log(`  Creating index: ${indexData.key}...`);

        const result = await databases.createIndex(
            databaseId,
            collectionId,
            indexData.key,
            indexData.type,
            indexData.attributes,
            indexData.orders
        );

        console.log(`    ✓ Index '${indexData.key}' created`);
        return result;
    } catch (error) {
        if (error.code === 409) {
            console.log(`    ⚠ Index '${indexData.key}' already exists`);
            return null;
        }
        throw error;
    }
}

// Wait for attribute to be available
async function waitForAttribute(key, maxAttempts = 30) {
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

async function setupUsersCollection() {
    console.log('Setting up users collection attributes and indexes...\n');

    const attributes = [
        // String attributes
        // Note: userId removed - Auth user ID is stored in badges/notifications, not in profile
        { type: 'string', key: 'bio', size: 1000, required: false, array: false },
        { type: 'string', key: 'dateOfBirth', size: 50, required: false, array: false },
        { type: 'string', key: 'gender', size: 50, required: false, array: false },
        { type: 'string', key: 'phoneNumber', size: 50, required: false, array: false },
        { type: 'string', key: 'profilePhotoId', size: 255, required: false, array: false },
        { type: 'string', key: 'coverPhotoId', size: 255, required: false, array: false },

        // Enum attribute for verification level
        {
            type: 'enum',
            key: 'verificationLevel',
            elements: ['none', 'email', 'phone', 'id', 'social', 'face'],
            required: true,
            array: false
        },

        // Array attributes
        { type: 'string', key: 'verificationBadges', size: 100, required: false, array: true },
        { type: 'string', key: 'idDocumentIds', size: 255, required: false, array: true },
        { type: 'string', key: 'interests', size: 100, required: false, array: true },
        { type: 'string', key: 'travelStyle', size: 100, required: false, array: true },
        { type: 'string', key: 'languages', size: 50, required: false, array: true },
        { type: 'string', key: 'trustedContacts', size: 255, required: false, array: true },
        { type: 'string', key: 'blockedUsers', size: 255, required: false, array: true },

        // Number attributes
        { type: 'integer', key: 'reliabilityScore', required: false, min: 0, max: 100, default: 0, array: false },
        { type: 'float', key: 'averageRating', required: false, min: 0, max: 5, default: 0, array: false },
        { type: 'integer', key: 'totalReviews', required: false, min: 0, default: 0, array: false },
        { type: 'integer', key: 'tripsHosted', required: false, min: 0, default: 0, array: false },
        { type: 'integer', key: 'tripsJoined', required: false, min: 0, default: 0, array: false },
        { type: 'integer', key: 'tripsCompleted', required: false, min: 0, default: 0, array: false },
        { type: 'integer', key: 'conductBadgeFriendly', required: false, min: 0, default: 0, array: false },
        { type: 'integer', key: 'conductBadgeOrganizer', required: false, min: 0, default: 0, array: false },
        { type: 'integer', key: 'conductBadgeAdventurous', required: false, min: 0, default: 0, array: false },
        { type: 'integer', key: 'conductBadgeRespectful', required: false, min: 0, default: 0, array: false },
    ];

    console.log('Creating attributes...\n');

    const results = {
        created: [],
        existing: [],
        failed: []
    };

    for (const attr of attributes) {
        try {
            const result = await createAttribute(attr);
            if (result) {
                results.created.push(attr.key);
                // Wait for attribute to be available before continuing
                await waitForAttribute(attr.key);
            } else {
                results.existing.push(attr.key);
            }
        } catch (error) {
            console.error(`    ✗ Failed to create attribute '${attr.key}':`, error.message);
            results.failed.push({ key: attr.key, error: error.message });
        }
    }

    console.log('\n' + '='.repeat(60));
    console.log('Attribute Creation Summary');
    console.log('='.repeat(60));
    console.log(`Created: ${results.created.length}`);
    console.log(`Already Existing: ${results.existing.length}`);
    console.log(`Failed: ${results.failed.length}`);

    if (results.failed.length > 0) {
        console.log('\n⚠ Some attributes failed. Skipping index creation.');
        process.exit(1);
    }

    // Create indexes
    console.log('\n\nCreating indexes...\n');

    const indexes = [
        // Note: idx_userId removed - no longer needed since userId attribute was removed
        { key: 'idx_verificationLevel', type: IndexType.Key, attributes: ['verificationLevel'], orders: ['ASC'] },
        { key: 'idx_interests', type: IndexType.Fulltext, attributes: ['interests'], orders: [] },
        { key: 'idx_reliabilityScore', type: IndexType.Key, attributes: ['reliabilityScore'], orders: ['DESC'] },
        { key: 'idx_averageRating', type: IndexType.Key, attributes: ['averageRating'], orders: ['DESC'] }
    ];

    const indexResults = {
        created: [],
        existing: [],
        failed: []
    };

    for (const index of indexes) {
        try {
            const result = await createIndex(index);
            if (result) {
                indexResults.created.push(index.key);
            } else {
                indexResults.existing.push(index.key);
            }
        } catch (error) {
            console.error(`    ✗ Failed to create index '${index.key}':`, error.message);
            indexResults.failed.push({ key: index.key, error: error.message });
        }
    }

    console.log('\n' + '='.repeat(60));
    console.log('Index Creation Summary');
    console.log('='.repeat(60));
    console.log(`Created: ${indexResults.created.length}`);
    console.log(`Already Existing: ${indexResults.existing.length}`);
    console.log(`Failed: ${indexResults.failed.length}`);

    console.log('\n' + '='.repeat(60));
    console.log('✓ Users collection setup complete!');
    console.log('='.repeat(60));
}

setupUsersCollection().catch(error => {
    console.error('\n✗ Setup failed:', error);
    process.exit(1);
});
