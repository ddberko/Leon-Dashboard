import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(
  request: Request,
  { params }: { params: { name: string } }
) {
  try {
    const skillName = params.name;
    
    // Load openclaw config
    const openclawConfigPath = path.join(process.env.HOME || '', '.openclaw', 'openclaw.json');
    const configContent = fs.readFileSync(openclawConfigPath, 'utf-8');
    const config = JSON.parse(configContent);
    const skillConfig = config.skills?.entries?.[skillName] || {};

    // Find SKILL.md
    const globalSkillPath = path.join(process.env.HOME || '', '.openclaw', 'lib', 'node_modules', 'openclaw', 'skills', skillName, 'SKILL.md');
    const workspaceSkillPath = path.join(process.env.HOME || '', '.openclaw', 'workspace', 'skills', skillName, 'SKILL.md');
    
    let skillMdPath: string | null = null;
    let location: 'global' | 'workspace' | 'config-only' = 'config-only';
    
    if (fs.existsSync(workspaceSkillPath)) {
      skillMdPath = workspaceSkillPath;
      location = 'workspace';
    } else if (fs.existsSync(globalSkillPath)) {
      skillMdPath = globalSkillPath;
      location = 'global';
    }

    let skillMdContent = '';
    let description = '';
    
    if (skillMdPath) {
      skillMdContent = fs.readFileSync(skillMdPath, 'utf-8');
      const descMatch = skillMdContent.match(/description:\s*(.+)/i);
      description = descMatch ? descMatch[1].trim() : '';
    }

    // Sanitize config (hide secrets)
    const safeConfig: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(skillConfig)) {
      if (key === 'apiKey') {
        safeConfig[key] = value ? '••••••••' : undefined;
      } else if (key === 'env' && typeof value === 'object' && value !== null) {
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

    return NextResponse.json({
      name: skillName,
      location,
      description,
      skillMd: skillMdContent,
      config: safeConfig,
      enabled: skillConfig.enabled !== false,
      hasApiKey: !!skillConfig.apiKey,
    });
  } catch (error) {
    console.error('Error loading skill:', error);
    return NextResponse.json({ error: 'Failed to load skill' }, { status: 500 });
  }
}
