require('dotenv').config();
const { Client, Databases } = require('node-appwrite');

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);
const databaseId = process.env.APPWRITE_DATABASE_ID;
const collectionId = 'users';

async function removeUserIdAttribute() {
    try {
        console.log('Removing userId attribute from users collection...\n');

        // First, delete the unique index on userId
        console.log('Step 1: Deleting idx_userId index...');
        try {
            await databases.deleteIndex(databaseId, collectionId, 'idx_userId');
            console.log('✓ Index deleted successfully');
        } catch (error) {
            if (error.code === 404) {
                console.log('⚠ Index not found (may have been deleted already)');
            } else {
                throw error;
            }
        }

        // Wait a moment for the index deletion to complete
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Then delete the userId attribute
        console.log('\nStep 2: Deleting userId attribute...');
        try {
            await databases.deleteAttribute(databaseId, collectionId, 'userId');
            console.log('✓ Attribute deleted successfully');
        } catch (error) {
            if (error.code === 404) {
                console.log('⚠ Attribute not found (may have been deleted already)');
            } else {
                throw error;
            }
        }

        console.log('\n' + '='.repeat(60));
        console.log('✓ userId attribute removed successfully!');
        console.log('='.repeat(60));
        console.log('\nNote: The Auth user ID is now only stored in:');
        console.log('  - badges collection (userId field)');
        console.log('  - notifications collection (userId field)');
        console.log('  - Can be queried from Auth service when needed');

    } catch (error) {
        console.error('\n✗ Error:', error.message);
        if (error.response) {
            console.error('Response:', JSON.stringify(error.response, null, 2));
        }
        process.exit(1);
    }
}

removeUserIdAttribute();
