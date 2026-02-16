import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

interface SkillEntry {
  enabled?: boolean;
  apiKey?: string;
  env?: Record<string, string>;
  [key: string]: unknown;
}

interface SkillInfo {
  name: string;
  enabled: boolean;
  hasApiKey: boolean;
  hasEnv: boolean;
  envKeys: string[];
  config: Record<string, unknown>;
  description?: string;
  location?: string;
}

export async function GET() {
  try {
    const openclawConfigPath = path.join(process.env.HOME || '', '.openclaw', 'openclaw.json');
    const configContent = fs.readFileSync(openclawConfigPath, 'utf-8');
    const config = JSON.parse(configContent);

    const skillEntries: Record<string, SkillEntry> = config.skills?.entries || {};
    
    // Get available skills from the skills directories
    const globalSkillsPath = path.join(process.env.HOME || '', '.openclaw', 'lib', 'node_modules', 'openclaw', 'skills');
    const workspaceSkillsPath = path.join(process.env.HOME || '', '.openclaw', 'workspace', 'skills');
    
    const availableSkills: Record<string, { description?: string; location: string }> = {};
    
    // Scan global skills
    if (fs.existsSync(globalSkillsPath)) {
      const globalDirs = fs.readdirSync(globalSkillsPath, { withFileTypes: true })
        .filter(d => d.isDirectory());
      
      for (const dir of globalDirs) {
        const skillMdPath = path.join(globalSkillsPath, dir.name, 'SKILL.md');
        if (fs.existsSync(skillMdPath)) {
          const content = fs.readFileSync(skillMdPath, 'utf-8');
          const descMatch = content.match(/description:\s*(.+)/i);
          availableSkills[dir.name] = {
            description: descMatch ? descMatch[1].trim() : undefined,
            location: skillMdPath
          };
        }
      }
    }
    
    // Scan workspace skills
    if (fs.existsSync(workspaceSkillsPath)) {
      const workspaceDirs = fs.readdirSync(workspaceSkillsPath, { withFileTypes: true })
        .filter(d => d.isDirectory());
      
      for (const dir of workspaceDirs) {
        const skillMdPath = path.join(workspaceSkillsPath, dir.name, 'SKILL.md');
        if (fs.existsSync(skillMdPath)) {
          const content = fs.readFileSync(skillMdPath, 'utf-8');
          const descMatch = content.match(/description:\s*(.+)/i);
          availableSkills[dir.name] = {
            description: descMatch ? descMatch[1].trim() : undefined,
            location: skillMdPath
          };
        }
      }
    }

    // Merge configured skills with available skills
    const allSkillNames = new Set([
      ...Object.keys(skillEntries),
      ...Object.keys(availableSkills)
    ]);

    const skills: SkillInfo[] = Array.from(allSkillNames).map(name => {
      const entry = skillEntries[name] || {};
      const available = availableSkills[name];
      
      // Filter out sensitive data
      const safeConfig: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(entry)) {
        if (key === 'apiKey') {
          safeConfig[key] = value ? '••••••••' : undefined;
        } else if (key === 'env') {
          const safeEnv: Record<string, string> = {};
          for (const [envKey, envValue] of Object.entries(value as Record<string, string>)) {
            if (envKey.toLowerCase().includes('key') || envKey.toLowerCase().includes('secret') || envKey.toLowerCase().includes('token')) {
              safeEnv[envKey] = '••••••••';
            } else {
              safeEnv[envKey] = envValue;
            }
          }
          safeConfig[key] = safeEnv;
        } else {
          safeConfig[key] = value;
        }
      }

      return {
        name,
        enabled: entry.enabled !== false,
        hasApiKey: !!entry.apiKey,
        hasEnv: !!entry.env && Object.keys(entry.env).length > 0,
        envKeys: entry.env ? Object.keys(entry.env) : [],
        config: safeConfig,
        description: available?.description,
        location: available?.location ? (available.location.includes('workspace') ? 'workspace' : 'global') : 'config-only'
      };
    }).sort((a, b) => {
      // Enabled first, then alphabetically
      if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    return NextResponse.json({ skills });
  } catch (error) {
    console.error('Error loading skills:', error);
    return NextResponse.json({ error: 'Failed to load skills' }, { status: 500 });
  }
}
