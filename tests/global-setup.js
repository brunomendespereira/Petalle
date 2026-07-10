import { execSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const testDbPath = fileURLToPath(new URL('./test.db', import.meta.url));

export default function setup() {
  if (existsSync(testDbPath)) rmSync(testDbPath);

  execSync('npx prisma db push --skip-generate', {
    env: { ...process.env, DATABASE_URL: `file:${testDbPath}` },
    stdio: 'inherit',
  });
}
