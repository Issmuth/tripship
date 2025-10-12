require('dotenv').config();
const { Client, Databases, Permission, Role } = require('node-appwrite');

// Initialize Appwrite client
const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);
const databaseId = process.env.APPWRITE_DATABASE_ID;

// Collection definitions with permissions
const collections = {
    users: {
        name: 'users',
        permissions: [
            Permission.read(Role.any()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        documentSecurity: true
    },
    trips: {
        name: 'trips',
        permissions: [
            Permission.read(Role.any()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        documentSecurity: true
    },
    joinRequests: {
        name: 'joinRequests',
        permissions: [
            Permission.read(Role.users()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        documentSecurity: true
    },
    messages: {
        name: 'messages',
        permissions: [
            Permission.read(Role.users()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        documentSecurity: true
    },
    expenses: {
        name: 'expenses',
        permissions: [
            Permission.read(Role.users()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        documentSecurity: true
    },
    reviews: {
        name: 'reviews',
        permissions: [
            Permission.read(Role.any()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        documentSecurity: true
    },
    checkIns: {
        name: 'checkIns',
        permissions: [
            Permission.read(Role.users()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        documentSecurity: true
    },
    notifications: {
        name: 'notifications',
        permissions: [
            Permission.read(Role.users()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        documentSecurity: true
    },
    reports: {
        name: 'reports',
        permissions: [
            Permission.read(Role.users()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        documentSecurity: true
    },
    badges: {
        name: 'badges',
        permissions: [
            Permission.read(Role.any()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        documentSecurity: true
    },
    transactions: {
        name: 'transactions',
        permissions: [
            Permission.read(Role.users()),
            Permission.create(Role.users()),
            Permission.update(Role.users())
        ],
        documentSecurity: true
    }
};

async function createCollection(collectionId, collectionData) {
    try {
        console.log(`Creating collection: ${collectionData.name}...`);

        const collection = await databases.createCollection(
            databaseId,
            collectionId,
            collectionData.name,
            collectionData.permissions,
            collectionData.documentSecurity
        );

        console.log(`✓ Collection '${collectionData.name}' created successfully`);
        return collection;
    } catch (error) {
        if (error.code === 409) {
            console.log(`⚠ Collection '${collectionData.name}' already exists`);
            return null;
        }
        throw error;
    }
}

async function setupCollections() {
    console.log('Starting database collection setup...\n');
    console.log(`Database ID: ${databaseId}\n`);

    const results = {
        created: [],
        existing: [],
        failed: []
    };

    for (const [collectionId, collectionData] of Object.entries(collections)) {
        try {
            const result = await createCollection(collectionId, collectionData);
            if (result) {
                results.created.push(collectionData.name);
            } else {
                results.existing.push(collectionData.name);
            }
        } catch (error) {
            console.error(`✗ Failed to create collection '${collectionData.name}':`, error.message);
            results.failed.push({ name: collectionData.name, error: error.message });
        }
    }

    console.log('\n' + '='.repeat(60));
    console.log('Collection Setup Summary');
    console.log('='.repeat(60));
    console.log(`Created: ${results.created.length}`);
    console.log(`Already Existing: ${results.existing.length}`);
    console.log(`Failed: ${results.failed.length}`);

    if (results.created.length > 0) {
        console.log('\nCreated Collections:');
        results.created.forEach(name => console.log(`  - ${name}`));
    }

    if (results.existing.length > 0) {
        console.log('\nExisting Collections:');
        results.existing.forEach(name => console.log(`  - ${name}`));
    }

    if (results.failed.length > 0) {
        console.log('\nFailed Collections:');
        results.failed.forEach(item => console.log(`  - ${item.name}: ${item.error}`));
    }

    console.log('\n' + '='.repeat(60));

    if (results.failed.length > 0) {
        console.log('\n⚠ Some collections failed to create. Please check the errors above.');
        process.exit(1);
    } else {
        console.log('\n✓ All collections are ready!');
        console.log('\nNext steps:');
        console.log('  1. Run attribute setup scripts for each collection');
        console.log('  2. Run: npm run setup:storage');
    }
}

// Run the setup
setupCollections().catch(error => {
    console.error('\n✗ Setup failed:', error);
    process.exit(1);
});
