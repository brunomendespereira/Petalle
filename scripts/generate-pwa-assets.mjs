#!/usr/bin/env node
// Gera os ícones e splash screens do PWA a partir de assets/pwa-source.svg
// (placeholder simples: fundo --rose-dark + "Petalle" em serifa itálica).
// Uso único no setup do projeto — não roda em produção. Ver CLAUDE.md
// (seção "PWA e Instalação").
import { execSync } from 'node:child_process';

const SOURCE = 'assets/pwa-source.svg';
const BACKGROUND = '#8C3A50';

function run(command) {
  console.log(`\n$ ${command}`);
  execSync(command, { stdio: 'inherit' });
}

run(
  `npx pwa-asset-generator ${SOURCE} public/icons ` +
    `--background "${BACKGROUND}" --padding "16%" --type png --opaque true ` +
    `--icon-only --favicon`
);

run(
  `npx pwa-asset-generator ${SOURCE} public/splash ` +
    `--background "${BACKGROUND}" --padding "30%" --type png --opaque true ` +
    `--splash-only`
);

console.log('\nÍcones e splash screens gerados em public/icons e public/splash.');
