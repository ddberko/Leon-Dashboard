#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '../data');
const TASKS_FILE = path.join(DATA_DIR, 'tasks.json');
const HISTORY_FILE = path.join(DATA_DIR, 'task_history.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Helper to read tasks
function readTasks() {
    if (!fs.existsSync(TASKS_FILE)) {
        return [];
    }
    try {
        const data = fs.readFileSync(TASKS_FILE, 'utf8');
        return JSON.parse(data) || [];
    } catch (error) {
        console.error('Error reading tasks:', error.message);
        return [];
    }
}

// Helper to save tasks
function saveTasks(tasks) {
    fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2));
}

// Helper to log history
function logHistory(action, task) {
    const entry = {
        timestamp: new Date().toISOString(),
        action,
        task_id: task.id,
        task_title: task.title,
        details: task
    };

    let history = [];
    if (fs.existsSync(HISTORY_FILE)) {
        try {
            const data = fs.readFileSync(HISTORY_FILE, 'utf8');
            history = JSON.parse(data);
            if (!Array.isArray(history)) history = [];
        } catch (e) {
            history = [];
        }
    }
    history.push(entry);
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
}

function listTasks() {
    const tasks = readTasks();
    if (tasks.length === 0) {
        console.log("No tasks found.");
        return;
    }
    
    // Group by status
    const byStatus = {
        'todo': [],
        'in-progress': [],
        'done': [],
        'other': []
    };

    tasks.forEach(t => {
        const s = (t.status || 'other').toLowerCase();
        if (byStatus[s]) byStatus[s].push(t);
        else byStatus['other'].push(t);
    });

    console.log("\n=== TASKS ===\n");
    for (const [status, items] of Object.entries(byStatus)) {
        if (items.length > 0) {
            console.log(`[${status.toUpperCase()}]`);
            items.forEach(t => {
                console.log(`  - ${t.id}: ${t.title} ${t.details ? `(${t.details})` : ''}`);
            });
            console.log('');
        }
    }
}

function addTask(status, title, details) {
    const tasks = readTasks();
    const newTask = {
        id: crypto.randomUUID().slice(0, 8), // Short ID for ease of use
        title,
        status: status.toLowerCase(),
        details: details || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    };

    tasks.push(newTask);
    saveTasks(tasks);
    logHistory('add', newTask);
    console.log(`Task added: [${newTask.id}] ${newTask.title}`);
}

function moveTask(id, newStatus) {
    const tasks = readTasks();
    const taskIndex = tasks.findIndex(t => t.id === id);
    
    if (taskIndex === -1) {
        console.error(`Task not found: ${id}`);
        process.exit(1);
    }

    const task = tasks[taskIndex];
    const oldStatus = task.status;
    task.status = newStatus.toLowerCase();
    task.updated_at = new Date().toISOString();

    saveTasks(tasks);
    logHistory('move', { ...task, old_status: oldStatus });
    console.log(`Task moved: [${id}] from ${oldStatus} -> ${newStatus}`);
}

function deleteTask(id) {
    const tasks = readTasks();
    const taskIndex = tasks.findIndex(t => t.id === id);
    
    if (taskIndex === -1) {
        console.error(`Task not found: ${id}`);
        process.exit(1);
    }

    const task = tasks[taskIndex];
    tasks.splice(taskIndex, 1);
    
    saveTasks(tasks);
    logHistory('delete', task);
    console.log(`Task deleted: [${id}] ${task.title}`);
}

// CLI Argument Parsing
const args = process.argv.slice(2);
const command = args[0];

switch (command) {
    case 'list':
        listTasks();
        break;
    case 'add':
        // add <status> <title> [details]
        if (args.length < 3) {
            console.log('Usage: add <status> <title> [details]');
            process.exit(1);
        }
        addTask(args[1], args[2], args[3]);
        break;
    case 'move':
        // move <id> <status>
        if (args.length < 3) {
            console.log('Usage: move <id> <status>');
            process.exit(1);
        }
        moveTask(args[1], args[2]);
        break;
    case 'delete':
        // delete <id>
        if (args.length < 2) {
            console.log('Usage: delete <id>');
            process.exit(1);
        }
        deleteTask(args[1]);
        break;
    default:
        console.log('Unknown command. Available: list, add, move, delete');
        console.log('Examples:');
        console.log('  node task-manager.js add todo "Fix login bug" "Check auth.ts"');
        console.log('  node task-manager.js move 1a2b3c done');
}
