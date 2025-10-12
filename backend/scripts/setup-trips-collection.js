require('dotenv').config();
const { Client, Databases, IndexType } = require('node-appwrite');

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);
const databaseId = process.env.APPWRITE_DATABASE_ID;
const collectionId = 'trips';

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

async function setupTripsCollection() {
    console.log('Setting up trips collection attributes and indexes...\n');

    const attributes = [
        // String attributes
        { type: 'string', key: 'hostId', size: 255, required: true, array: false },
        { type: 'string', key: 'title', size: 255, required: true, array: false },
        { type: 'string', key: 'description', size: 5000, required: true, array: false },
        { type: 'string', key: 'coverPhotoId', size: 255, required: false, array: false },
        { type: 'string', key: 'destinationName', size: 255, required: true, array: false },
        { type: 'string', key: 'destinationCountry', size: 100, required: true, array: false },
        { type: 'string', key: 'currency', size: 10, required: false, default: 'USD', array: false },

        // Enum attributes
        {
            type: 'enum',
            key: 'status',
            elements: ['draft', 'open', 'full', 'in-progress', 'completed', 'cancelled'],
            required: true,
            default: 'draft',
            array: false
        },
        {
            type: 'enum',
            key: 'visibility',
            elements: ['public', 'friends', 'invite-only'],
            required: true,
            default: 'public',
            array: false
        },
        {
            type: 'enum',
            key: 'genderPreference',
            elements: ['any', 'male', 'female', 'non-binary'],
            required: false,
            default: 'any',
            array: false
        },

        // Date attributes
        { type: 'datetime', key: 'startDate', required: true, array: false },
        { type: 'datetime', key: 'endDate', required: true, array: false },

        // Number attributes
        { type: 'integer', key: 'duration', required: false, min: 1, default: 1, array: false },
        { type: 'integer', key: 'maxMembers', required: true, min: 2, max: 50, array: false },
        { type: 'integer', key: 'currentMembers', required: false, min: 0, default: 1, array: false },
        { type: 'integer', key: 'viewCount', required: false, min: 0, default: 0, array: false },
        { type: 'integer', key: 'joinRequestCount', required: false, min: 0, default: 0, array: false },

        // Budget attributes
        { type: 'float', key: 'budgetMin', required: false, min: 0, array: false },
        { type: 'float', key: 'budgetMax', required: false, min: 0, array: false },

        // Age range attributes
        { type: 'integer', key: 'ageMin', required: false, min: 18, max: 100, array: false },
        { type: 'integer', key: 'ageMax', required: false, min: 18, max: 100, array: false },

        // Coordinates for geospatial queries
        { type: 'float', key: 'latitude', required: false, min: -90, max: 90, array: false },
        { type: 'float', key: 'longitude', required: false, min: -180, max: 180, array: false },

        // Array attributes
        { type: 'string', key: 'memberIds', size: 255, required: false, array: true },
        { type: 'string', key: 'pendingRequestIds', size: 255, required: false, array: true },
        { type: 'string', key: 'photoIds', size: 255, required: false, array: true },
        { type: 'string', key: 'requiredInterests', size: 100, required: false, array: true },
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
        { key: 'idx_hostId', type: IndexType.Key, attributes: ['hostId'], orders: ['ASC'] },
        { key: 'idx_status', type: IndexType.Key, attributes: ['status'], orders: ['ASC'] },
        { key: 'idx_visibility', type: IndexType.Key, attributes: ['visibility'], orders: ['ASC'] },
        { key: 'idx_startDate', type: IndexType.Key, attributes: ['startDate'], orders: ['ASC'] },
        { key: 'idx_requiredInterests', type: IndexType.Fulltext, attributes: ['requiredInterests'], orders: [] },
        { key: 'idx_status_startDate', type: IndexType.Key, attributes: ['status', 'startDate'], orders: ['ASC', 'ASC'] },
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
    console.log('✓ Trips collection setup complete!');
    console.log('='.repeat(60));
    console.log('\nNote: Geospatial indexing on coordinates may need to be configured');
    console.log('separately in the Appwrite Console if not supported via SDK.');
}

setupTripsCollection().catch(error => {
    console.error('\n✗ Setup failed:', error);
    process.exit(1);
});
