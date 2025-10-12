require('dotenv').config();
const { Client, Databases } = require('node-appwrite');

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);
const databaseId = process.env.APPWRITE_DATABASE_ID;

async function checkUsersCollection() {
    try {
        console.log('Checking users collection...\n');

        const collection = await databases.getCollection(databaseId, 'users');

        console.log('Collection ID:', collection.$id);
        console.log('Collection Name:', collection.name);
        console.log('\nAttributes:');
        console.log('Total attributes:', collection.attributes.length);

        if (collection.attributes.length === 0) {
            console.log('\n⚠️  WARNING: No attributes found in users collection!');
            console.log('You need to run: npm run setup:collections:users');
        } else {
            console.log('\nAttribute list:');
            collection.attributes.forEach(attr => {
                console.log(`  - ${attr.key} (${attr.type}) ${attr.status === 'available' ? '✓' : '⏳'}`);
            });
        }

        console.log('\nIndexes:');
        console.log('Total indexes:', collection.indexes.length);
        if (collection.indexes.length > 0) {
            collection.indexes.forEach(idx => {
                console.log(`  - ${idx.key}: ${idx.attributes.join(', ')}`);
            });
        }

    } catch (error) {
        console.error('Error:', error.message);
        if (error.code === 404) {
            console.log('\n⚠️  Users collection not found!');
            console.log('You need to run: npm run setup:collections');
        }
    }
}

checkUsersCollection();
