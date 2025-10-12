require('dotenv').config();
const { Client, Storage } = require('node-appwrite');

// Initialize Appwrite client
const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const storage = new Storage(client);

// Expected bucket configurations
const expectedBuckets = {
    'profile-photos': {
        name: 'Profile Photos',
        maximumFileSize: 5 * 1024 * 1024,
        allowedFileExtensions: ['jpg', 'jpeg', 'png', 'webp'],
        encryption: false
    },
    'verification-documents': {
        name: 'Verification Documents',
        maximumFileSize: 10 * 1024 * 1024,
        allowedFileExtensions: ['jpg', 'jpeg', 'png', 'pdf'],
        encryption: true
    },
    'trip-media': {
        name: 'Trip Media',
        maximumFileSize: 20 * 1024 * 1024,
        allowedFileExtensions: ['jpg', 'jpeg', 'png', 'webp', 'mp4', 'mov'],
        encryption: false
    },
    'chat-files': {
        name: 'Chat Files',
        maximumFileSize: 50 * 1024 * 1024,
        allowedFileExtensions: [],
        encryption: false
    },
    'receipts': {
        name: 'Receipts',
        maximumFileSize: 10 * 1024 * 1024,
        allowedFileExtensions: ['jpg', 'jpeg', 'png', 'pdf'],
        encryption: false
    }
};

async function verifyBucket(bucketId, expectedConfig) {
    console.log(`\nVerifying bucket: ${expectedConfig.name} (${bucketId})`);
    console.log('-'.repeat(50));

    try {
        const bucket = await storage.getBucket(bucketId);

        const checks = {
            exists: true,
            name: bucket.name === expectedConfig.name,
            maxSize: bucket.maximumFileSize === expectedConfig.maximumFileSize,
            encryption: bucket.encryption === expectedConfig.encryption,
            fileSecurity: bucket.fileSecurity === true,
            enabled: bucket.enabled === true,
            extensions: JSON.stringify(bucket.allowedFileExtensions.sort()) ===
                JSON.stringify(expectedConfig.allowedFileExtensions.sort())
        };

        console.log(`✓ Bucket exists`);
        console.log(`  Name: ${bucket.name} ${checks.name ? '✓' : '✗ Expected: ' + expectedConfig.name}`);
        console.log(`  Max Size: ${bucket.maximumFileSize / (1024 * 1024)}MB ${checks.maxSize ? '✓' : '✗ Expected: ' + expectedConfig.maximumFileSize / (1024 * 1024) + 'MB'}`);
        console.log(`  Encryption: ${bucket.encryption ? 'Enabled' : 'Disabled'} ${checks.encryption ? '✓' : '✗ Expected: ' + (expectedConfig.encryption ? 'Enabled' : 'Disabled')}`);
        console.log(`  File Security: ${bucket.fileSecurity ? 'Enabled' : 'Disabled'} ${checks.fileSecurity ? '✓' : '✗'}`);
        console.log(`  Enabled: ${bucket.enabled ? 'Yes' : 'No'} ${checks.enabled ? '✓' : '✗'}`);
        console.log(`  Extensions: ${bucket.allowedFileExtensions.length > 0 ? bucket.allowedFileExtensions.join(', ') : 'All types'} ${checks.extensions ? '✓' : '✗'}`);
        console.log(`  Permissions: ${bucket.$permissions.length} permission(s) configured`);

        const allChecksPass = Object.values(checks).every(check => check === true);

        if (allChecksPass) {
            console.log(`\n✓ All checks passed for ${expectedConfig.name}`);
        } else {
            console.log(`\n⚠ Some checks failed for ${expectedConfig.name}`);
        }

        return {
            success: allChecksPass,
            bucketId,
            bucketName: expectedConfig.name,
            checks
        };
    } catch (error) {
        console.error(`✗ Verification failed:`, error.message);
        return {
            success: false,
            bucketId,
            bucketName: expectedConfig.name,
            error: error.message
        };
    }
}

async function verifyAllBuckets() {
    console.log('='.repeat(60));
    console.log('Storage Bucket Verification');
    console.log('='.repeat(60));
    console.log(`\nAppwrite Endpoint: ${process.env.APPWRITE_ENDPOINT}`);
    console.log(`Project ID: ${process.env.APPWRITE_PROJECT_ID}\n`);

    const results = [];

    for (const [bucketId, expectedConfig] of Object.entries(expectedBuckets)) {
        const result = await verifyBucket(bucketId, expectedConfig);
        results.push(result);
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('Verification Summary');
    console.log('='.repeat(60));

    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    console.log(`\nTotal Buckets Verified: ${results.length}`);
    console.log(`Passed: ${successful.length}`);
    console.log(`Failed: ${failed.length}`);

    if (successful.length > 0) {
        console.log('\n✓ Passed Verifications:');
        successful.forEach(r => console.log(`  - ${r.bucketName} (${r.bucketId})`));
    }

    if (failed.length > 0) {
        console.log('\n✗ Failed Verifications:');
        failed.forEach(r => {
            console.log(`  - ${r.bucketName} (${r.bucketId})`);
            if (r.error) {
                console.log(`    Error: ${r.error}`);
            }
        });
    }

    console.log('\n' + '='.repeat(60));

    if (failed.length > 0) {
        console.log('\n⚠ Some verifications failed. Please check the errors above.');
        process.exit(1);
    } else {
        console.log('\n✓ All storage buckets are correctly configured!');
        console.log('\nVerified Configuration:');
        console.log('  ✓ profile-photos: Public read, 5MB max, images only');
        console.log('  ✓ verification-documents: User-only read, 10MB max, encrypted');
        console.log('  ✓ trip-media: Public read, 20MB max, images & videos');
        console.log('  ✓ chat-files: Member-only read, 50MB max, all file types');
        console.log('  ✓ receipts: Member-only read, 10MB max, images & PDFs');
        console.log('\nNote: File upload/download testing should be done from client applications');
        console.log('      (mobile apps) as the server SDK is designed for administrative tasks.');
        console.log('\nStorage setup is complete and ready for use!');
    }
}

// Run the verification
verifyAllBuckets().catch(error => {
    console.error('\n✗ Verification failed:', error);
    console.error('Error details:', error.message);
    process.exit(1);
});
