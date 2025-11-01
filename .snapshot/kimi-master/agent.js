#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { execSync } from 'child_process';
import { join, dirname } from 'path';

const { PROMPT, AGENT_ID } = process.env;
const REPO_ROOT = join(dirname(process.cwd()), 'graphics-text-editor');
const SANDBOX = join(process.cwd(), 'sandbox', AGENT_ID);
const BUILD_DIR = join(SANDBOX, 'build');
const PATCH_DIR = join(SANDBOX, 'patches');

// Create sandbox
[SANDBOX, BUILD_DIR, PATCH_DIR].forEach(dir => {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
});

try {
  // Mount repo (read-only copy)
  execSync(`xcopy "${REPO_ROOT}" "${SANDBOX}\\src" /E /I /Q`, { stdio: 'ignore' });
  
  // Parse mission from prompt
  const mission = parseMission(PROMPT);
  
  // Execute specialized task
  let result = '';
  switch(mission.type) {
    case 'add_shape':
      result = addShape(mission);
      break;
    case 'add_effect':
      result = addEffect(mission);
      break;
    case 'optimize':
      result = optimizeCode(mission);
      break;
    default:
      result = genericGraphicsTask(mission);
  }
  
  console.log(result);
  process.exit(0);
  
} catch (error) {
  console.error(`Agent ${AGENT_ID.slice(0, 8)} failed: ${error.message}`);
  process.exit(1);
}

function parseMission(prompt) {
  const lower = prompt.toLowerCase();
  
  if (lower.includes('cylinder') || lower.includes('möbius') || lower.includes('shape')) {
    return { type: 'add_shape', shape: 'cylinder', effect: 'mobius', target: 'shape_editor.cpp' };
  }
  if (lower.includes('transparency') || lower.includes('opacity')) {
    return { type: 'add_effect', effect: 'transparency', target: 'layer_opacity.cpp' };
  }
  if (lower.includes('optimize') || lower.includes('performance')) {
    return { type: 'optimize', target: 'graphics_wrapper.cpp' };
  }
  
  return { type: 'generic', prompt };
}

function addShape(mission) {
  const srcFile = join(SANDBOX, 'src', mission.target);
  const code = readFileSync(srcFile, 'utf8');
  
  // Generate Möbius strip cylinder code
  const mobiusCode = `
void GraphicsWrapper::render_mobius_cylinder() {
    glEnable(GL_DEPTH_TEST);
    
    for(int i = 0; i < 50; i++) {
        float u = i * 4 * M_PI / 50;
        float v = (i % 2) * 0.5f - 0.25f;
        
        // Möbius transformation
        float x = (1 + v * cos(u/2)) * cos(u);
        float y = (1 + v * cos(u/2)) * sin(u);
        float z = v * sin(u/2);
        
        glColor4f(0.8f + i*0.004f, 0.6f, 0.9f, 0.8f);
        glBegin(GL_QUADS);
        glVertex3f(x, y, z);
        glVertex3f(x + 0.1f, y, z);
        glVertex3f(x + 0.1f, y + 0.1f, z);
        glVertex3f(x, y + 0.1f, z);
        glEnd();
    }
    
    glDisable(GL_DEPTH_TEST);
}`;
  
  // Insert into existing code
  const newCode = code.replace('void GraphicsWrapper::cycle_shape() {', 
    mobiusCode + '\n\nvoid GraphicsWrapper::cycle_shape() {');
  
  // Write patch
  const patchFile = join(PATCH_DIR, 'mobius_cylinder.patch');
  writeFileSync(patchFile, `--- a/${mission.target}\n+++ b/${mission.target}\n${generateDiff(code, newCode)}`);
  
  // Test compile
  try {
    writeFileSync(join(BUILD_DIR, mission.target), newCode);
    execSync('cl /c /EHsc *.cpp', { cwd: BUILD_DIR, stdio: 'ignore' });
    return `✅ Möbius cylinder added successfully\n\n\`\`\`diff\n${readFileSync(patchFile, 'utf8')}\n\`\`\``;
  } catch {
    return `❌ Compilation failed for Möbius cylinder`;
  }
}

function addEffect(mission) {
  return `🎨 Transparency effect agent - mission: ${mission.effect}`;
}

function optimizeCode(mission) {
  return `⚡ Optimization agent - target: ${mission.target}`;
}

function genericGraphicsTask(mission) {
  return `🔧 Generic graphics task: ${mission.prompt}`;
}

function generateDiff(oldCode, newCode) {
  // Simplified diff generation
  const oldLines = oldCode.split('\n');
  const newLines = newCode.split('\n');
  
  let diff = '';
  for (let i = 0; i < Math.max(oldLines.length, newLines.length); i++) {
    if (oldLines[i] !== newLines[i]) {
      if (oldLines[i]) diff += `-${oldLines[i]}\n`;
      if (newLines[i]) diff += `+${newLines[i]}\n`;
    }
  }
  return diff;
}