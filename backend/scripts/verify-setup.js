#!/usr/bin/env node

/**
 * Verification Script for Appwrite Setup
 * 
 * This script verifies that your Appwrite Cloud project is properly configured
 * and that the connection is working correctly.
 */

require('dotenv').config();
const sdk = require('node-appwrite');
const { Query } = sdk;

// ANSI color codes for terminal output
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
};

function log(message, color = colors.reset) {
    console.log(`${color}${message}${colors.reset}`);
}

function logSuccess(message) {
    log(`✓ ${message}`, colors.green);
}

function logError(message) {
    log(`✗ ${message}`, colors.red);
}

function logWarning(message) {
    log(`⚠ ${message}`, colors.yellow);
}

function logInfo(message) {
    log(`ℹ ${message}`, colors.cyan);
}

async function verifySetup() {
    log('\n=== Tripship Backend Setup Verification ===\n', colors.blue);

    let hasErrors = false;

    // Step 1: Check environment variables
    log('Step 1: Checking environment variables...', colors.cyan);

    const requiredVars = [
        'APPWRITE_ENDPOINT',
        'APPWRITE_PROJECT_ID',
        'APPWRITE_API_KEY',
        'APPWRITE_DATABASE_ID',
    ];

    const optionalVars = [
        'GOOGLE_MAPS_API_KEY',
        'STRIPE_SECRET_KEY',
        'ONFIDO_API_TOKEN',
        'TWILIO_ACCOUNT_SID',
        'JWT_SECRET',
        'ENCRYPTION_KEY',
    ];

    for (const varName of requiredVars) {
        if (process.env[varName]) {
            logSuccess(`${varName} is set`);
        } else {
            logError(`${varName} is missing`);
            hasErrors = true;
        }
    }

    log('\nOptional environment variables:', colors.cyan);
    for (const varName of optionalVars) {
        if (process.env[varName]) {
            logSuccess(`${varName} is set`);
        } else {
            logWarning(`${varName} is not set (optional)`);
        }
    }

    if (hasErrors) {
        log('\n❌ Setup verification failed. Please configure missing environment variables.\n', colors.red);
        log('See SETUP_GUIDE.md for detailed instructions.\n', colors.yellow);
        process.exit(1);
    }

    // Step 2: Test Appwrite connection
    log('\nStep 2: Testing Appwrite connection...', colors.cyan);

    try {
        const client = new sdk.Client()
            .setEndpoint(process.env.APPWRITE_ENDPOINT)
            .setProject(process.env.APPWRITE_PROJECT_ID)
            .setKey(process.env.APPWRITE_API_KEY);

        const databases = new sdk.Databases(client);
        const storage = new sdk.Storage(client);
        const users = new sdk.Users(client);

        // Test database access
        try {
            // Try to list collections in the database to verify it exists
            const collections = await databases.listCollections(
                process.env.APPWRITE_DATABASE_ID,
                []  // Empty queries array
            );
            logSuccess('Database connection successful');
            if (collections.total === 0) {
                logInfo('No collections found yet (will be created in Task 2)');
            }
        } catch (error) {
            if (error.code === 404) {
                logError('Database not found. Please create the database in Appwrite Cloud.');
                logInfo(`Expected Database ID: ${process.env.APPWRITE_DATABASE_ID}`);
            } else {
                logError(`Database connection failed: ${error.message}`);
                logInfo(`Error details: ${error.type || 'unknown'}`);
            }
            hasErrors = true;
        }

        // Test storage access
        try {
            const buckets = await storage.listBuckets(
                []  // Empty queries array
            );
            logSuccess('Storage connection successful');
            if (buckets.total === 0) {
                logInfo('No storage buckets found yet (will be created in Task 3)');
            }
        } catch (error) {
            logError(`Storage connection failed: ${error.message}`);
            logInfo(`Error details: ${error.type || 'unknown'}`);
            hasErrors = true;
        }

        // Test users access
        try {
            const usersList = await users.list(
                []  // Empty queries array
            );
            logSuccess('Users API connection successful');
            if (usersList.total === 0) {
                logInfo('No users found yet (expected for new project)');
            }
        } catch (error) {
            logError(`Users API connection failed: ${error.message}`);
            logInfo(`Error details: ${error.type || 'unknown'}`);
            hasErrors = true;
        }

    } catch (error) {
        logError(`Appwrite connection failed: ${error.message}`);
        hasErrors = true;
    }

    // Step 3: Check Node.js version
    log('\nStep 3: Checking Node.js version...', colors.cyan);
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.split('.')[0].substring(1));

    if (majorVersion >= 18) {
        logSuccess(`Node.js version ${nodeVersion} (meets requirement: >=18.0.0)`);
    } else {
        logError(`Node.js version ${nodeVersion} is too old. Please upgrade to 18.0.0 or higher.`);
        hasErrors = true;
    }

    // Step 4: Check npm version
    log('\nStep 4: Checking npm version...', colors.cyan);
    try {
        const { execSync } = require('child_process');
        const npmVersion = execSync('npm --version', { encoding: 'utf-8' }).trim();
        const npmMajor = parseInt(npmVersion.split('.')[0]);

        if (npmMajor >= 9) {
            logSuccess(`npm version ${npmVersion} (meets requirement: >=9.0.0)`);
        } else {
            logWarning(`npm version ${npmVersion} is older than recommended (9.0.0+)`);
        }
    } catch (error) {
        logWarning('Could not check npm version');
    }

    // Final summary
    log('\n=== Verification Summary ===\n', colors.blue);

    if (hasErrors) {
        log('❌ Setup verification failed. Please fix the errors above.\n', colors.red);
        log('For help, see SETUP_GUIDE.md or visit https://appwrite.io/docs\n', colors.yellow);
        process.exit(1);
    } else {
        log('✅ All checks passed! Your Appwrite setup is ready.\n', colors.green);
        log('Next steps:', colors.cyan);
        log('  1. Run: npm run setup:collections', colors.reset);
        log('  2. Run: npm run setup:storage', colors.reset);
        log('  3. Start implementing backend functions\n', colors.reset);
        process.exit(0);
    }
}

// Run verification
verifySetup().catch((error) => {
    logError(`Unexpected error: ${error.message}`);
    console.error(error);
    process.exit(1);
});
