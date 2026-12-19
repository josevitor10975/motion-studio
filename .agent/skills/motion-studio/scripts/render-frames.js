#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

function parseArgs(argv) {
  const args = {
    project: null,
    width: null,
    height: null,
    duration: null,
    fps: 60,
    keyframes: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--keyframes') {
      args.keyframes = true;
    } else if (token === '--project') {
      args.project = argv[++i];
    } else if (token === '--width') {
      args.width = Number(argv[++i]);
    } else if (token === '--height') {
      args.height = Number(argv[++i]);
    } else if (token === '--duration') {
      args.duration = Number(argv[++i]);
    } else if (token === '--fps') {
      args.fps = Number(argv[++i]);
    } else if (token === '--help' || token === '-h') {
      printUsage();
      process.exit(0);
    } else {
      console.error(`Argumento desconhecido: ${token}`);
      printUsage();
      process.exit(1);
    }
  }

  return args;
}

function printUsage() {
  console.log(`Uso:
  node .agent/skills/motion-studio/scripts/render-frames.js \\
    --project <pasta> \\
    --width <px> \\
    --height <px> \\
    --duration <ms> \\
    --fps <60> \\
    [--keyframes]

Exemplos:
  Checkpoint (5 PNGs + validação de overflow/safe-zone):
    node .agent/skills/motion-studio/scripts/render-frames.js --project demo --width 1080 --height 1920 --duration 5000 --fps 60 --keyframes

  Render completo (60fps):
    node .agent/skills/motion-studio/scripts/render-frames.js --project demo --width 1080 --height 1920 --duration 5000 --fps 60`);
}

function getWorkspaceRoot() {
  // .agent/skills/motion-studio/scripts/render-frames.js -> raiz do estúdio
  return path.resolve(__dirname, '..', '..', '..', '..');
}

function resolveProjectDir(workspaceRoot, projectArg) {
  if (path.isAbsolute(projectArg)) {
    return projectArg;
  }
  const normalized = projectArg.replace(/\\/g, '/');
  if (normalized.startsWith('projects/') || normalized.startsWith('./projects/')) {
    return path.resolve(workspaceRoot, projectArg);
  }
  return path.resolve(workspaceRoot, 'projects', projectArg);
}

function getSafeZone(width, height) {
  if (height > width) {
    // 9:16 Vertical (Reels / TikTok / Shorts)
    return { top: 200, bottom: 340, left: 72, right: 140, label: '9:16' };
  }
  if (width > height) {
    // 16:9 Landscape
    return { top: 80, bottom: 80, left: 120, right: 120, label: '16:9' };
  }
  // 1:1 Square
  return { top: 80, bottom: 80, left: 80, right: 80, label: '1:1' };
}

function cleanMatchingPngs(dirPath, pattern) {
  if (!fs.existsSync(dirPath)) return;
  for (const file of fs.readdirSync(dirPath)) {
    if (pattern.test(file)) {
      fs.unlinkSync(path.join(dirPath, file));
    }
  }
}

function buildKeyframeTimestamps(durationMs, fps) {
  const frameMs = 1000 / fps;
  const nearEnd = Math.max(0, Math.floor(durationMs - frameMs));
  const raw = [
    0,
    Math.round(durationMs * 0.25),
    Math.round(durationMs * 0.5),
    Math.round(durationMs * 0.75),
    nearEnd,
  ];
  return raw;
}

async function seekAndPaint(page, timeMs) {
  await page.evaluate(async (t) => {
    await window.seekTo(t);
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  }, timeMs);
}

async function inspectLayoutAtCurrentFrame(page, width, height, safeZone) {
  return page.evaluate(({ vw, vh, sz }) => {
    const issues = [];
    const seen = new Set();

    function isIgnored(el) {
      let cur = el;
      while (cur && cur.nodeType === 1) {
        if (cur.dataset && (cur.dataset.decorative === 'true' || cur.dataset.ignoreSafezone === 'true')) {
          return true;
        }
        cur = cur.parentElement;
      }
      return false;
    }

    function getEffectiveOpacity(el) {
      let opacity = 1;
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const style = window.getComputedStyle(cur);
        if (style.display === 'none' || style.visibility === 'hidden') return 0;
        const val = parseFloat(style.opacity);
        if (!Number.isNaN(val)) opacity *= val;
        cur = cur.parentElement;
      }
      return opacity;
    }

    function describeEl(el) {
      const tag = el.tagName.toLowerCase();
      const id = el.id ? `#${el.id}` : '';
      const cls =
        typeof el.className === 'string' && el.className.trim()
          ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
          : '';
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 36);
      return `${tag}${id}${cls}${text ? ` "${text}"` : ''}`;
    }

    function addIssue(type, el, detail) {
      const key = `${type}|${describeEl(el)}|${detail}`;
      if (seen.has(key)) return;
      seen.add(key);
      issues.push({ type, element: describeEl(el), detail });
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    let node;
    while ((node = walker.nextNode())) {
      const el = node;
      const tag = el.tagName.toLowerCase();
      if (['script', 'style', 'noscript', 'meta', 'link', 'br', 'svg', 'path', 'g', 'defs', 'clippath', 'lineargradient', 'radialgradient', 'stop'].includes(tag)) {
        continue;
      }

      const opacity = getEffectiveOpacity(el);
      if (opacity < 0.15) continue;

      const style = window.getComputedStyle(el);

      // Alerta de performance: backdrop-filter: blur() deixa o render headless ~2x mais lento
      const backdropFilter = style.backdropFilter || style.webkitBackdropFilter || '';
      if (backdropFilter && backdropFilter !== 'none' && /blur\(/i.test(backdropFilter)) {
        const key = `PERF_BLUR|${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}`;
        if (!seen.has(key)) {
          seen.add(key);
          issues.push({
            type: 'PERF_BLUR',
            element: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`,
            detail: `${backdropFilter} detectado — substitua por superfície sólida/gradiente + borda hairline para acelerar o render`,
          });
        }
      }

      // Verifica se o elemento contém texto direto visível
      let hasDirectText = false;
      for (const child of el.childNodes) {
        if (child.nodeType === Node.TEXT_NODE && child.textContent.trim().length > 0) {
          hasDirectText = true;
          break;
        }
      }
      if (!hasDirectText) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;

      // 1. Overflow interno de caixa (scrollWidth / scrollHeight)
      if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2) {
        addIssue(
          'OVERFLOW_X',
          el,
          `scrollWidth=${Math.round(el.scrollWidth)}px > clientWidth=${Math.round(el.clientWidth)}px`
        );
      }
      if (
        el.clientHeight > 0 &&
        el.scrollHeight > el.clientHeight + 2 &&
        (style.overflowY === 'hidden' || style.overflow === 'hidden' || style.overflowY === 'clip')
      ) {
        addIssue(
          'OVERFLOW_Y',
          el,
          `scrollHeight=${Math.round(el.scrollHeight)}px > clientHeight=${Math.round(el.clientHeight)}px`
        );
      }

      // Ignora elementos em transição de máscara se estiverem fora da área do pai clipado
      let clippedOut = false;
      let parent = el.parentElement;
      while (parent && parent !== document.body && parent !== document.documentElement) {
        const ps = window.getComputedStyle(parent);
        if (
          ps.overflow === 'hidden' ||
          ps.overflow === 'clip' ||
          ps.overflowY === 'hidden' ||
          ps.overflowX === 'hidden'
        ) {
          const pr = parent.getBoundingClientRect();
          if (rect.right <= pr.left + 1 || rect.left >= pr.right - 1 || rect.bottom <= pr.top + 1 || rect.top >= pr.bottom - 1) {
            clippedOut = true;
            break;
          }
        }
        parent = parent.parentElement;
      }
      if (clippedOut) continue;

      // 2. Vazamento da viewport
      if (rect.left < -1 || rect.right > vw + 1 || rect.top < -1 || rect.bottom > vh + 1) {
        addIssue(
          'VIEWPORT_CLIP',
          el,
          `rect=[L:${Math.round(rect.left)}, T:${Math.round(rect.top)}, R:${Math.round(rect.right)}, B:${Math.round(rect.bottom)}] fora de ${vw}x${vh}`
        );
        continue;
      }

      // 3. Invasão de safe-zone (apenas se não estiver marcado como decorativo)
      if (!isIgnored(el)) {
        const breached = [];
        if (rect.left < sz.left - 1) breached.push(`L:${Math.round(rect.left)}<${sz.left}`);
        if (rect.right > vw - sz.right + 1) breached.push(`R:${Math.round(rect.right)}>${vw - sz.right}`);
        if (rect.top < sz.top - 1) breached.push(`T:${Math.round(rect.top)}<${sz.top}`);
        if (rect.bottom > vh - sz.bottom + 1) breached.push(`B:${Math.round(rect.bottom)}>${vh - sz.bottom}`);

        if (breached.length > 0) {
          addIssue('SAFE_ZONE', el, breached.join(', '));
        }
      }
    }

    return issues;
  }, { vw: width, vh: height, sz: safeZone });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.project || !args.width || !args.height || !args.duration || !args.fps) {
    console.error('Erro: informe --project, --width, --height, --duration e --fps.');
    printUsage();
    process.exit(1);
  }
  if (args.width <= 0 || args.height <= 0 || args.duration <= 0 || args.fps <= 0) {
    console.error('Erro: width, height, duration e fps devem ser maiores que zero.');
    process.exit(1);
  }

  const workspaceRoot = getWorkspaceRoot();
  const projectDir = resolveProjectDir(workspaceRoot, args.project);
  const indexHtmlPath = path.join(projectDir, 'index.html');

  if (!fs.existsSync(indexHtmlPath)) {
    console.error(`Erro: arquivo não encontrado: ${indexHtmlPath}`);
    process.exit(1);
  }

  const outputDir = path.join(projectDir, args.keyframes ? 'keyframes' : 'frames');
  fs.mkdirSync(outputDir, { recursive: true });

  if (args.keyframes) {
    cleanMatchingPngs(outputDir, /^keyframe_\d+.*\.png$/i);
  } else {
    cleanMatchingPngs(outputDir, /^frame_\d+\.png$/i);
  }

  const fileUrl = pathToFileURL(indexHtmlPath).href;
  const safeZone = getSafeZone(args.width, args.height);

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: args.width, height: args.height },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    const runtimeErrors = [];
    page.on('pageerror', (err) => runtimeErrors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        runtimeErrors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.goto(fileUrl, { waitUntil: 'load' });
    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    });

    const hasSeekTo = await page.evaluate(() => typeof window.seekTo === 'function');
    if (!hasSeekTo) {
      console.error('Erro: index.html precisa expor globalmente window.seekTo(timeMs).');
      process.exit(1);
    }

    if (args.keyframes) {
      console.log(`=== Checkpoint Visual (--keyframes) ===`);
      console.log(`Projeto: ${path.relative(workspaceRoot, projectDir)}`);
      console.log(`Viewport: ${args.width}x${args.height} (deviceScaleFactor: 1) | Safe-Zone (${safeZone.label}): T${safeZone.top} R${safeZone.right} B${safeZone.bottom} L${safeZone.left}`);
      console.log(`Duração: ${args.duration}ms | FPS: ${args.fps}`);
      console.log('');

      const timestamps = buildKeyframeTimestamps(args.duration, args.fps);
      let totalIssues = 0;

      for (let i = 0; i < timestamps.length; i++) {
        const timeMs = timestamps[i];
        await seekAndPaint(page, timeMs);

        const paddedIdx = String(i + 1).padStart(2, '0');
        const paddedMs = String(Math.round(timeMs)).padStart(5, '0');
        const filename = `keyframe_${paddedIdx}_${paddedMs}ms.png`;
        const fullPath = path.join(outputDir, filename);

        await page.screenshot({ path: fullPath, type: 'png', fullPage: false });

        const issues = await inspectLayoutAtCurrentFrame(page, args.width, args.height, safeZone);
        totalIssues += issues.length;

        const status = issues.length === 0 ? 'OK' : `${issues.length} ALERTA(S)`;
        console.log(`[${paddedIdx}/05] ${Math.round(timeMs)}ms -> ${filename} (${status})`);
        for (const issue of issues) {
          console.log(`   - [${issue.type}] ${issue.element} :: ${issue.detail}`);
        }
      }

      console.log('');
      if (runtimeErrors.length > 0) {
        console.log(`Erros de runtime detectados (${runtimeErrors.length}):`);
        for (const e of runtimeErrors) console.log(`   - ${e}`);
      }
      console.log(
        totalIssues === 0
          ? 'Validação automática: OK — nenhum overflow ou violação de safe-zone detectado.'
          : `Validação automática: ${totalIssues} alerta(s) encontrado(s). Inspecione os PNGs e corrija antes do render final.`
      );
      console.log(`Keyframes salvos em: ${outputDir}`);
    } else {
      const totalFrames = Math.max(1, Math.ceil((args.duration / 1000) * args.fps));
      const startTime = Date.now();
      const reportInterval = Math.max(1, Math.floor(totalFrames / 10));

      console.log(`=== Render Completo ===`);
      console.log(`Projeto: ${path.relative(workspaceRoot, projectDir)}`);
      console.log(`Resolução: ${args.width}x${args.height} | Duração: ${args.duration}ms | FPS: ${args.fps} | Total: ${totalFrames} frames`);

      for (let i = 0; i < totalFrames; i++) {
        const timeMs = Math.min(args.duration, (i / args.fps) * 1000);
        await seekAndPaint(page, timeMs);

        const filename = `frame_${String(i + 1).padStart(5, '0')}.png`;
        await page.screenshot({
          path: path.join(outputDir, filename),
          type: 'png',
          fullPage: false,
        });

        if (i === 0 || (i + 1) % reportInterval === 0 || i + 1 === totalFrames) {
          const pct = Math.round(((i + 1) / totalFrames) * 100);
          const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
          console.log(`Progresso: ${i + 1}/${totalFrames} (${pct}%) — ${elapsed}s`);
        }
      }

      if (runtimeErrors.length > 0) {
        console.warn(`Avisos de runtime (${runtimeErrors.length}):`);
        for (const e of runtimeErrors) console.warn(`   - ${e}`);
      }
      console.log(`Render concluído em ${((Date.now() - startTime) / 1000).toFixed(1)}s -> ${outputDir}`);
    }
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

main().catch((err) => {
  console.error('Falha no render-frames.js:', err);
  process.exit(1);
});
