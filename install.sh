#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}Installing Health Monitor MCP...${NC}"

# Create necessary directories
echo "Creating directories..."
mkdir -p tokens keys logs test/fixtures test/integration

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "Creating .env file..."
    cat > .env << EOL
# Google OAuth Credentials
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_PROJECT_ID=

# Service Configuration
PORT=3000
HEALTH_CHECK_INTERVAL=300000
WARNING_THRESHOLD=3600000
CRITICAL_THRESHOLD=900000

# Notification Settings
NOTIFICATION_EMAIL_TO=
NOTIFICATION_EMAIL_FROM=
SLACK_WEBHOOK_URL=
EOL
    echo -e "${YELLOW}Please fill in your credentials in the .env file${NC}"
fi

# Install dependencies
echo "Installing dependencies..."
npm install

# Build the project
echo "Building project..."
npm run build

# Check if OAuth key files exist
echo "Checking OAuth key files..."
files=("calendar" "drive" "sheets" "docs")
for service in "${files[@]}"
do
    if [ ! -f "keys/${service}-oauth.keys.json" ]; then
        echo -e "${YELLOW}Warning: Missing keys/${service}-oauth.keys.json${NC}"
        echo "Please add your OAuth keys for ${service}"
    fi
done

# Set up test environment
echo "Setting up test environment..."
mkdir -p test/integration/tokens test/integration/keys

# Create gitignore if it doesn't exist
if [ ! -f .gitignore ]; then
    echo "Creating .gitignore..."
    cat > .gitignore << EOL
# Dependencies
node_modules/

# Build
build/
dist/

# Environment
.env

# Tokens and Keys
tokens/
keys/

# Logs
logs/
*.log

# Test
coverage/
test/fixtures/
test/integration/

# IDE
.vscode/
.idea/

# OS
.DS_Store
Thumbs.db
EOL
fi

# Check npm scripts
echo "Verifying npm scripts..."
if ! grep -q "\"token:refresh\":" package.json; then
    echo -e "${RED}Warning: token:refresh script not found in package.json${NC}"
fi

# Final instructions
echo -e "\n${GREEN}Installation complete!${NC}"
echo -e "${YELLOW}Next steps:${NC}"
echo "1. Fill in your credentials in .env file"
echo "2. Add OAuth key files to the keys/ directory"
echo "3. Run 'npm start' to start the service"
echo "4. Run 'npm run token:refresh' to test token refresh"
echo "5. Visit http://localhost:3000/health to check service status"

echo -e "\n${GREEN}For more information, see README.md${NC}"