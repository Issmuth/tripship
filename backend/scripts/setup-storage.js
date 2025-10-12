require('dotenv').config();
const { Client, Storage, Permission, Role } = require('node-appwrite');

// Initialize Appwrite client
const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const storage = new Storage(client);

// Bucket configurations based on design document
const buckets = {
    'profile-photos': {
        name: 'Profile Photos',
        permissions: [
            Permission.read(Role.any()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        fileSecurity: true,
        enabled: true,
        maximumFileSize: 5 * 1024 * 1024, // 5MB in bytes
        allowedFileExtensions: ['jpg', 'jpeg', 'png', 'webp'],
        compression: 'gzip',
        encryption: false,
        antivirus: true
    },
    'verification-documents': {
        name: 'Verification Documents',
        permissions: [
            Permission.read(Role.users()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        fileSecurity: true,
        enabled: true,
        maximumFileSize: 10 * 1024 * 1024, // 10MB in bytes
        allowedFileExtensions: ['jpg', 'jpeg', 'png', 'pdf'],
        compression: 'gzip',
        encryption: true,
        antivirus: true
    },
    'trip-media': {
        name: 'Trip Media',
        permissions: [
            Permission.read(Role.any()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        fileSecurity: true,
        enabled: true,
        maximumFileSize: 20 * 1024 * 1024, // 20MB in bytes
        allowedFileExtensions: ['jpg', 'jpeg', 'png', 'webp', 'mp4', 'mov'],
        compression: 'gzip',
        encryption: false,
        antivirus: true
    },
    'chat-files': {
        name: 'Chat Files',
        permissions: [
            Permission.read(Role.users()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        fileSecurity: true,
        enabled: true,
        maximumFileSize: 50 * 1024 * 1024, // 50MB in bytes
        allowedFileExtensions: [], // All file types allowed
        compression: 'gzip',
        encryption: false,
        antivirus: true
    },
    'receipts': {
        name: 'Receipts',
        permissions: [
            Permission.read(Role.users()),
            Permission.create(Role.users()),
            Permission.update(Role.users()),
            Permission.delete(Role.users())
        ],
        fileSecurity: true,
        enabled: true,
        maximumFileSize: 10 * 1024 * 1024, // 10MB in bytes
        allowedFileExtensions: ['jpg', 'jpeg', 'png', 'pdf'],
        compression: 'gzip',
        encryption: false,
        antivirus: true
    }
};

async function createBucket(bucketId, bucketConfig) {
    try {
        console.log(`Creating bucket: ${bucketConfig.name} (${bucketId})...`);

        const bucket = await storage.createBucket(
            bucketId,
            bucketConfig.name,
            bucketConfig.permissions,
            bucketConfig.fileSecurity,
            bucketConfig.enabled,
            bucketConfig.maximumFileSize,
            bucketConfig.allowedFileExtensions,
            bucketConfig.compression,
            bucketConfig.encryption,
            bucketConfig.antivirus
        );

        console.log(`✓ Bucket '${bucketConfig.name}' created successfully`);
        console.log(`  - ID: ${bucketId}`);
        console.log(`  - Max Size: ${bucketConfig.maximumFileSize / (1024 * 1024)}MB`);
        console.log(`  - Encryption: ${bucketConfig.encryption ? 'Enabled' : 'Disabled'}`);
        console.log(`  - Extensions: ${bucketConfig.allowedFileExtensions.length > 0 ? bucketConfig.allowedFileExtensions.join(', ') : 'All types'}`);
        return bucket;
    } catch (error) {
        if (error.code === 409) {
            console.log(`⚠ Bucket '${bucketConfig.name}' already exists`);
            return null;
        }
        throw error;
    }
}

async function setupStorage() {
    console.log('Starting storage bucket setup...\n');
    console.log(`Appwrite Endpoint: ${process.env.APPWRITE_ENDPOINT}`);
    console.log(`Project ID: ${process.env.APPWRITE_PROJECT_ID}\n`);

    const results = {
        created: [],
        existing: [],
        failed: []
    };

    for (const [bucketId, bucketConfig] of Object.entries(buckets)) {
        try {
            const result = await createBucket(bucketId, bucketConfig);
            if (result) {
                results.created.push({ id: bucketId, name: bucketConfig.name });
            } else {
                results.existing.push({ id: bucketId, name: bucketConfig.name });
            }
            console.log(''); // Empty line for readability
        } catch (error) {
            console.error(`✗ Failed to create bucket '${bucketConfig.name}':`, error.message);
            results.failed.push({ id: bucketId, name: bucketConfig.name, error: error.message });
            console.log(''); // Empty line for readability
        }
    }

    console.log('='.repeat(60));
    console.log('Storage Bucket Setup Summary');
    console.log('='.repeat(60));
    console.log(`Created: ${results.created.length}`);
    console.log(`Already Existing: ${results.existing.length}`);
    console.log(`Failed: ${results.failed.length}`);

    if (results.created.length > 0) {
        console.log('\nCreated Buckets:');
        results.created.forEach(bucket => console.log(`  - ${bucket.name} (${bucket.id})`));
    }

    if (results.existing.length > 0) {
        console.log('\nExisting Buckets:');
        results.existing.forEach(bucket => console.log(`  - ${bucket.name} (${bucket.id})`));
    }

    if (results.failed.length > 0) {
        console.log('\nFailed Buckets:');
        results.failed.forEach(bucket => console.log(`  - ${bucket.name} (${bucket.id}): ${bucket.error}`));
    }

    console.log('\n' + '='.repeat(60));

    if (results.failed.length > 0) {
        console.log('\n⚠ Some buckets failed to create. Please check the errors above.');
        process.exit(1);
    } else {
        console.log('\n✓ All storage buckets are ready!');
        console.log('\nBucket Configuration Summary:');
        console.log('  - profile-photos: Public read, 5MB max, images only');
        console.log('  - verification-documents: User-only read, 10MB max, encrypted');
        console.log('  - trip-media: Public read, 20MB max, images & videos');
        console.log('  - chat-files: Member-only read, 50MB max, all file types');
        console.log('  - receipts: Member-only read, 10MB max, images & PDFs');
        console.log('\nNext steps:');
        console.log('  1. Test file uploads to each bucket');
        console.log('  2. Verify permissions are working correctly');
        console.log('  3. Begin implementing Appwrite Functions');
    }
}

// Run the setup
setupStorage().catch(error => {
    console.error('\n✗ Storage setup failed:', error);
    console.error('Error details:', error.message);
    if (error.response) {
        console.error('Response:', error.response);
    }
    process.exit(1);
});
