import { readdirSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const recipesDir = join(__dirname, '..', 'public', 'recipes');

console.log('🔍 Scanning recipes directory:', recipesDir);

try {
  const files = readdirSync(recipesDir).filter(f => f.endsWith('.json') && f !== '_index.json');

  const index = {
    files: files,
    count: files.length,
    generatedAt: new Date().toISOString()
  };

  const indexPath = join(recipesDir, '_index.json');
  writeFileSync(indexPath, JSON.stringify(index, null, 2));

  console.log(`✅ Generated recipe index with ${files.length} files`);
  console.log(`📝 Index saved to: ${indexPath}`);
} catch (error) {
  console.error('❌ Error generating recipe index:', error.message);
  process.exit(1);
}
