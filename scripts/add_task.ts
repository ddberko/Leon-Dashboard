#!/usr/bin/env node

/**
 * Script to add a task to Jean-Claude Monitor via API.
 * Usage: ./scripts/add_task.ts <title> [status] [description] [owner] [tags] [priority]
 * Example: ./scripts/add_task.ts "Fix bug" "In Progress" "Details here" "Jean-Claude" "bug,ui" "High"
 */

const args = process.argv.slice(2);
const title = args[0];
const statusArg = args[1] || 'Backlog';
const description = args[2] || '';
const owner = args[3] || 'Jean-Claude';
const tagsStr = args[4] || '';
const priorityArg = args[5] || 'Medium';

if (!title) {
  console.error('Usage: ./scripts/add_task.ts <title> [status] [description] [owner] [tags] [priority]');
  process.exit(1);
}

const validStatuses = ['Recurring', 'Backlog', 'In Progress', 'Review', 'Done'];
const finalStatus = validStatuses.find(s => s.toLowerCase() === statusArg.toLowerCase()) || 'Backlog';

const validPriorities = ['Low', 'Medium', 'High'];
const finalPriority = validPriorities.find(p => p.toLowerCase() === priorityArg.toLowerCase()) || 'Medium';

const tags = tagsStr.split(',').map(t => t.trim()).filter(Boolean);

async function main() {
  try {
    // Note: Using NODE_TLS_REJECT_UNAUTHORIZED=0 for local self-signed certs
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

    const response = await fetch('https://localhost:3001/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        title, 
        status: finalStatus, 
        description, 
        owner, 
        tags, 
        priority: finalPriority 
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`);
    }

    const data = await response.json();
    console.log('✅ Task added successfully:');
    console.log(JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('❌ Error adding task:', error);
    process.exit(1);
  }
}

main();
