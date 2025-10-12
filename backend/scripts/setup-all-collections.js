require('dotenv').config();
const { spawn } = require('child_process');
const path = require('path');

/**
 * Master script to set up all database collections in sequence
 * This runs all collection setup scripts in the correct order
 */

const scripts = [
    { name: 'Base Collections', file: 'setup-collections.js' },
    { name: 'Users Collection', file: 'setup-users-collection.js' },
    { name: 'Trips Collection', file: 'setup-trips-collection.js' },
    { name: 'Remaining Collections', file: 'setup-remaining-collections.js' }
];

function runScript(scriptFile) {
    return new Promise((resolve, reject) => {
        console.log(`\n${'='.repeat(70)}`);
        console.log(`Running: ${scriptFile}`);
        console.log('='.repeat(70));

        const scriptPath = path.join(__dirname, scriptFile);
        const child = spawn('node', [scriptPath], {
            stdio: 'inherit',
            shell: true
        });

        child.on('close', (code) => {
            if (code !== 0) {
                reject(new Error(`Script ${scriptFile} exited with code ${code}`));
            } else {
                resolve();
            }
        });

        child.on('error', (error) => {
            reject(error);
        });
    });
}

async function setupAllCollections() {
    console.log('\n' + '='.repeat(70));
    console.log('TRIPSHIP DATABASE SETUP - ALL COLLECTIONS');
    console.log('='.repeat(70));
    console.log('\nThis script will set up all database collections with attributes and indexes.');
    console.log('Please ensure your .env file is configured with valid Appwrite credentials.\n');

    const results = [];

    for (const script of scripts) {
        try {
            console.log(`\n[${results.length + 1}/${scripts.length}] ${script.name}...`);
            await runScript(script.file);
            results.push({ name: script.name, success: true });
            console.log(`\n✓ ${script.name} completed successfully`);
        } catch (error) {
            console.error(`\n✗ ${script.name} failed:`, error.message);
            results.push({ name: script.name, success: false, error: error.message });

            // Ask if user wants to continue
            console.log('\n⚠ A script failed. Stopping setup process.');
            break;
        }
    }

    // Final summary
    console.log('\n\n' + '='.repeat(70));
    console.log('FINAL SETUP SUMMARY');
    console.log('='.repeat(70));

    results.forEach((result, index) => {
        const status = result.success ? '✓' : '✗';
        console.log(`${status} ${index + 1}. ${result.name}${result.error ? ` - ${result.error}` : ''}`);
    });

    const allSuccess = results.every(r => r.success);

    console.log('\n' + '='.repeat(70));

    if (allSuccess) {
        console.log('\n🎉 SUCCESS! All database collections have been set up.');
        console.log('\nNext steps:');
        console.log('  1. Verify collections in Appwrite Console');
        console.log('  2. Run: npm run setup:storage (to set up storage buckets)');
        console.log('  3. Start implementing Appwrite Functions');
    } else {
        console.log('\n⚠ Setup incomplete. Please fix the errors and run again.');
        process.exit(1);
    }
}

setupAllCollections().catch(error => {
    console.error('\n✗ Setup process failed:', error);
    process.exit(1);
});
