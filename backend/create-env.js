const fs = require('fs');
const path = require('path');

const envExamplePath = path.join(__dirname, '.env.example');
let envContent = '';
if (fs.existsSync(envExamplePath)) {
  envContent = fs.readFileSync(envExamplePath, 'utf8');
} else {
  envContent = `# Generated from create-env.js\n\n# Server\nPORT=4000\nNODE_ENV=development\nFRONTEND_URL=http://localhost:3000,http://localhost:5173\n\n# Auth\nJWT_SECRET=change-me-in-dev-and-prod\n\n# Database (PostgreSQL)\nDB_HOST=localhost\nDB_PORT=5432\nDB_USERNAME=postgres\nDB_PASSWORD=1234\nDB_NAME=socialai\n\n# AI (Google Gemini)\nENABLE_AI=true\nGEMINI_API_KEY=your-gemini-api-key-here\n\n# Email (disabled by default for local dev)\nEMAIL_ENABLED=false\nEMAIL_PROVIDER=smtp\nEMAIL_FROM=noreply@socialai.com\nEMAIL_FROM_NAME=SocialAI\nSMTP_HOST=smtp.gmail.com\nSMTP_PORT=587\nSMTP_SECURE=false\nSMTP_USER=\nSMTP_PASS=\n# For SendGrid: SENDGRID_API_KEY=\n# For AWS SES: SES_HOST=, SES_USER=, SES_PASS=\n\n# Push Notifications (optional)\nFIREBASE_PROJECT_ID=\nFIREBASE_PRIVATE_KEY=\nFIREBASE_CLIENT_EMAIL=\n\n# Redis (optional)\nREDIS_HOST=localhost\nREDIS_PORT=6379\n\n# Google Maps (optional)\nGOOGLE_MAPS_API_KEY=your-google-maps-api-key-here\n`;
}

const envPath = path.join(__dirname, '.env');

if (fs.existsSync(envPath)) {
  console.log('⚠️  .env file already exists. Skipping creation.');
  console.log('   If you want to recreate it, delete the existing .env file first.');
} else {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ .env file created successfully!');
  console.log('📝 Configuration:');
  console.log('   - Database: localhost:5432/socialai (user: postgres, password: 1234)');
  console.log('   - Gemini API: Placeholder (set GEMINI_API_KEY)');
  console.log('   - Server Port: 4000');
}



