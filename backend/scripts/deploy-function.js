/**
 * Script to deploy a single Appwrite Function
 * Usage: node scripts/deploy-function.js <function-name>
 * Example: node scripts/deploy-function.js onUserRegistration
 */

require('dotenv').config();
const sdk = require('node-appwrite');
const fs = require('fs');
const path = require('path');

// ANSI color codes
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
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

function logInfo(message) {
    log(`ℹ ${message}`, colors.blue);
}

function logWarning(message) {
    log(`⚠ ${message}`, colors.yellow);
}

/**
 * Deploy a function to Appwrite
 */
async function deployFunction(functionName) {
    try {
        logInfo(`Starting deployment of function: ${functionName}`);

        // Validate function directory exists
        const functionPath = path.join(__dirname, '..', 'functions', functionName);
        if (!fs.existsSync(functionPath)) {
            logError(`Function directory not found: ${functionPath}`);
            process.exit(1);
        }

        // Initialize Appwrite client
        const client = new sdk.Client()
            .setEndpoint(process.env.APPWRITE_ENDPOINT)
            .setProject(process.env.APPWRITE_PROJECT_ID)
            .setKey(process.env.APPWRITE_API_KEY);

        const functions = new sdk.Functions(client);

        logInfo('Checking if function already exists...');

        // Try to get existing function
        let functionId;
        let existingFunction;

        try {
            // List all functions and find by name
            const functionsList = await functions.list();
            existingFunction = functionsList.functions.find(f => f.name === functionName);

            if (existingFunction) {
                functionId = existingFunction.$id;
                logInfo(`Found existing function with ID: ${functionId}`);
            }
        } catch (err) {
            // Function doesn't exist, will create new one
        }

        // Function configuration based on function name
        const functionConfigs = {
            onUserRegistration: {
                name: 'onUserRegistration',
                runtime: 'node-18.0',
                execute: [],
                events: ['users.*.create'],
                schedule: '',
                timeout: 15,
                enabled: true,
                logging: true,
                entrypoint: 'src/index.js',
            },
        };

        const config = functionConfigs[functionName];
        if (!config) {
            logError(`No configuration found for function: ${functionName}`);
            logInfo('Available functions: ' + Object.keys(functionConfigs).join(', '));
            process.exit(1);
        }

        // Create or update function
        if (existingFunction) {
            logInfo('Updating existing function...');

            await functions.update(
                functionId,
                config.name,
                config.runtime,
                config.execute,
                config.events,
                config.schedule,
                config.timeout,
                config.enabled,
                config.logging,
                config.entrypoint
            );

            logSuccess('Function updated successfully');
        } else {
            logInfo('Creating new function...');

            const newFunction = await functions.create(
                sdk.ID.unique(),
                config.name,
                config.runtime,
                config.execute,
                config.events,
                config.schedule,
                config.timeout,
                config.enabled,
                config.logging,
                config.entrypoint
            );

            functionId = newFunction.$id;
            logSuccess(`Function created successfully with ID: ${functionId}`);
        }

        // Set environment variables
        logInfo('Setting environment variables...');

        const envVars = {
            APPWRITE_ENDPOINT: process.env.APPWRITE_ENDPOINT,
            APPWRITE_PROJECT_ID: process.env.APPWRITE_PROJECT_ID,
            APPWRITE_API_KEY: process.env.APPWRITE_API_KEY,
            APPWRITE_DATABASE_ID: process.env.APPWRITE_DATABASE_ID,
        };

        // Update variables one by one
        for (const [key, value] of Object.entries(envVars)) {
            try {
                await functions.createVariable(functionId, key, value);
                logSuccess(`Set variable: ${key}`);
            } catch (err) {
                if (err.code === 409) {
                    // Variable exists, update it
                    try {
                        // Get variable ID
                        const variables = await functions.listVariables(functionId);
                        const variable = variables.variables.find(v => v.key === key);
                        if (variable) {
                            await functions.updateVariable(functionId, variable.$id, key, value);
                            logSuccess(`Updated variable: ${key}`);
                        }
                    } catch (updateErr) {
                        logWarning(`Could not update variable ${key}: ${updateErr.message}`);
                    }
                } else {
                    logWarning(`Could not set variable ${key}: ${err.message}`);
                }
            }
        }

        logInfo('\n' + '='.repeat(60));
        logSuccess('Function deployment completed!');
        logInfo('='.repeat(60));
        logInfo(`Function ID: ${functionId}`);
        logInfo(`Function Name: ${config.name}`);
        logInfo(`Runtime: ${config.runtime}`);
        logInfo(`Events: ${config.events.join(', ')}`);
        logInfo(`Entrypoint: ${config.entrypoint}`);
        logInfo('\nNext steps:');
        logInfo('1. Upload your function code via Appwrite Console or CLI');
        logInfo('2. Test the function by creating a new user');
        logInfo('3. Check function logs in Appwrite Console');
        logInfo('\nNote: Code deployment must be done via Appwrite Console or CLI');
        logInfo('      This script only creates/updates the function configuration');

    } catch (error) {
        logError('Deployment failed!');
        logError(`Error: ${error.message}`);
        if (error.response) {
            logError(`Response: ${JSON.stringify(error.response, null, 2)}`);
        }
        process.exit(1);
    }
}

// Get function name from command line arguments
const functionName = process.argv[2];

if (!functionName) {
    logError('Please provide a function name');
    logInfo('Usage: node scripts/deploy-function.js <function-name>');
    logInfo('Example: node scripts/deploy-function.js onUserRegistration');
    process.exit(1);
}

// Run deployment
deployFunction(functionName);
