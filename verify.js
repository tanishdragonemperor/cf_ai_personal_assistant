#!/usr/bin/env node

console.log('🔍 Verifying cf_ai_personal_assistant project...\n');

const fs = require('fs');
const path = require('path');

// Required files checklist
const requiredFiles = [
  'README.md',
  'PROMPTS.md', 
  'package.json',
  'wrangler.toml',
  'tsconfig.json',
  'src/workers/index.ts',
  'src/workers/ai-service.ts',
  'src/workers/durable-objects.ts',
  'src/workflows/task-workflow.ts',
  'src/types/index.ts',
  'public/index.html'
];

let allFilesPresent = true;

console.log('📋 Checking required files:');
requiredFiles.forEach(file => {
  const exists = fs.existsSync(file);
  console.log(`${exists ? '✅' : '❌'} ${file}`);
  if (!exists) allFilesPresent = false;
});

console.log('\n🏗️  Architecture Components:');

// Check for AI integration
const aiService = fs.readFileSync('src/workers/ai-service.ts', 'utf8');
const hasLlama = aiService.includes('llama-3.3-70b-instruct');
console.log(`${hasLlama ? '✅' : '❌'} LLM Integration (Workers AI with Llama 3.3)`);

// Check for workflows
const workflowFile = fs.readFileSync('src/workflows/task-workflow.ts', 'utf8');
const hasWorkflow = workflowFile.includes('TaskWorkflow');
console.log(`${hasWorkflow ? '✅' : '❌'} Workflow Coordination`);

// Check for UI
const htmlFile = fs.readFileSync('public/index.html', 'utf8');
const hasChat = htmlFile.includes('chat') && htmlFile.includes('sendMessage');
console.log(`${hasChat ? '✅' : '❌'} User Interface (Chat Interface)`);

// Check for memory/state
const durableObjects = fs.readFileSync('src/workers/durable-objects.ts', 'utf8');
const hasMemory = durableObjects.includes('AssistantState') && durableObjects.includes('ConversationHistory');
console.log(`${hasMemory ? '✅' : '❌'} Memory & State (Durable Objects)`);

console.log('\n📝 Documentation:');

// Check README
const readme = fs.readFileSync('README.md', 'utf8');
const hasSetupInstructions = readme.includes('Setup Instructions') && readme.includes('npm run dev');
console.log(`${hasSetupInstructions ? '✅' : '❌'} README with setup instructions`);

// Check PROMPTS.md
const prompts = fs.readFileSync('PROMPTS.md', 'utf8');
const hasPromptDoc = prompts.includes('AI Prompts Documentation');
console.log(`${hasPromptDoc ? '✅' : '❌'} PROMPTS.md with AI prompts`);

// Check project naming
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const hasCorrectName = packageJson.name === 'cf_ai_personal_assistant';
console.log(`${hasCorrectName ? '✅' : '❌'} Correct project naming (cf_ai_ prefix)`);

console.log('\n🎯 Fast-track Review Requirements:');
console.log(`${hasLlama ? '✅' : '❌'} LLM (Llama 3.3 on Workers AI)`);
console.log(`${hasWorkflow ? '✅' : '❌'} Workflow/coordination (Workflows)`);
console.log(`${hasChat ? '✅' : '❌'} User input via chat (Pages)`);
console.log(`${hasMemory ? '✅' : '❌'} Memory/state (Durable Objects)`);
console.log(`${hasCorrectName ? '✅' : '❌'} Repository name with cf_ai_ prefix`);
console.log(`${hasSetupInstructions ? '✅' : '❌'} README.md with documentation`);
console.log(`${hasPromptDoc ? '✅' : '❌'} PROMPTS.md with AI prompts`);

const allRequirementsMet = hasLlama && hasWorkflow && hasChat && hasMemory && 
                          hasCorrectName && hasSetupInstructions && hasPromptDoc;

console.log('\n' + '='.repeat(50));
if (allFilesPresent && allRequirementsMet) {
  console.log('🎉 SUCCESS: All requirements met for Cloudflare fast-track review!');
  console.log('\n📋 Next steps:');
  console.log('1. Deploy with: npm run deploy');
  console.log('2. Test the application thoroughly'); 
  console.log('3. Submit for fast-track review');
} else {
  console.log('❌ Some requirements are missing. Please review and fix.');
}
console.log('='.repeat(50));