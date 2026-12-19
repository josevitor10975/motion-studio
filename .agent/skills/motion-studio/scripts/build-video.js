#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function parseArgs(argv) {
  const args = {
    project: null,
    fps: 60,
    output: null,
    audioCue: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--project') {
      args.project = argv[++i];
    } else if (token === '--fps') {
      args.fps = Number(argv[++i]);
    } else if (token === '--output') {
      args.output = argv[++i];
    } else if (token === '--audio-cue') {
      args.audioCue = argv[++i];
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
  node .agent/skills/motion-studio/scripts/build-video.js --project <pasta> --fps <60>

Opções extras:
  --audio-cue <arquivo>   Caminho customizado para audio-cue.json
  --output <arquivo>      Caminho customizado para o MP4 final`);
}

function getWorkspaceRoot() {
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

function ensureFfmpegAvailable() {
  const check = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  if (check.error || check.status !== 0) {
    console.error('Erro: ffmpeg não está disponível no PATH. Instale com: winget install Gyan.FFmpeg');
    process.exit(1);
  }
}

function resolveAudioPath(fileRef, workspaceRoot, projectDir) {
  if (!fileRef || typeof fileRef !== 'string') return null;
  const candidates = path.isAbsolute(fileRef)
    ? [fileRef]
    : [
        path.resolve(workspaceRoot, fileRef),
        path.resolve(workspaceRoot, 'assets', 'sfx', fileRef),
        path.resolve(projectDir, fileRef),
      ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function loadValidAudioCues(cuePath, workspaceRoot, projectDir) {
  if (!fs.existsSync(cuePath)) {
    return [];
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(cuePath, 'utf8'));
  } catch (err) {
    console.warn(`Aviso: falha ao ler ${cuePath} (${err.message}). Compilando apenas vídeo.`);
    return [];
  }

  const rawList = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed.cues)
    ? parsed.cues
    : Array.isArray(parsed.tracks)
    ? parsed.tracks
    : [];

  const valid = [];
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    if (!item || typeof item !== 'object') continue;

    const resolvedFile = resolveAudioPath(item.file || item.src || item.path, workspaceRoot, projectDir);
    if (!resolvedFile) {
      console.warn(`Aviso: áudio do cue #${i + 1} não encontrado (${item.file || item.src || item.path}) — ignorando.`);
      continue;
    }

    const startMsRaw = item.startMs ?? item.timeMs ?? item.atMs ?? item.delayMs ?? 0;
    const startMs = Math.max(0, Math.round(Number(startMsRaw) || 0));
    const volume = item.volume !== undefined ? Math.max(0, Number(item.volume)) : 1.0;
    const durationMs = item.durationMs !== undefined ? Math.max(0, Number(item.durationMs)) : null;
    const fadeOutMs = item.fadeOutMs !== undefined ? Math.max(0, Number(item.fadeOutMs)) : null;

    valid.push({
      file: resolvedFile,
      startMs,
      volume: Number.isFinite(volume) ? volume : 1.0,
      durationMs: durationMs && Number.isFinite(durationMs) ? durationMs : null,
      fadeOutMs: fadeOutMs && Number.isFinite(fadeOutMs) ? fadeOutMs : null,
    });
  }

  return valid;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.project || !args.fps || args.fps <= 0) {
    console.error('Erro: informe --project <pasta> e --fps <num> válido.');
    printUsage();
    process.exit(1);
  }

  ensureFfmpegAvailable();

  const workspaceRoot = getWorkspaceRoot();
  const projectDir = resolveProjectDir(workspaceRoot, args.project);
  const framesDir = path.join(projectDir, 'frames');
  const outputPath = args.output
    ? path.resolve(args.output)
    : path.join(projectDir, 'output.mp4');
  const cuePath = args.audioCue
    ? path.resolve(args.audioCue)
    : path.join(projectDir, 'audio-cue.json');

  if (!fs.existsSync(framesDir)) {
    console.error(`Erro: pasta de frames não encontrada: ${framesDir}`);
    process.exit(1);
  }

  const frameFiles = fs
    .readdirSync(framesDir)
    .filter((f) => /^frame_\d+\.png$/i.test(f))
    .sort();

  if (frameFiles.length === 0) {
    console.error(`Erro: nenhum frame_*.png encontrado em ${framesDir}`);
    process.exit(1);
  }

  const matchDigits = frameFiles[0].match(/^frame_(\d+)\.png$/i);
  const padLen = matchDigits ? matchDigits[1].length : 5;
  const startNumber = matchDigits ? Number(matchDigits[1]) : 1;
  const framePattern = path.join(framesDir, `frame_%0${padLen}d.png`);
  const videoDurationSec = frameFiles.length / args.fps;

  const audioCues = loadValidAudioCues(cuePath, workspaceRoot, projectDir);

  const ffArgs = [
    '-y',
    '-framerate', String(args.fps),
    '-start_number', String(startNumber),
    '-i', framePattern,
  ];

  if (audioCues.length > 0) {
    for (const cue of audioCues) {
      ffArgs.push('-i', cue.file);
    }

    const filterParts = [];
    const mixLabels = [];

    for (let i = 0; i < audioCues.length; i++) {
      const cue = audioCues[i];
      const inputIdx = i + 1;
      const label = `a${i}`;
      const chain = [
        'aresample=48000',
        'aformat=sample_fmts=fltp:channel_layouts=stereo',
      ];

      if (cue.durationMs !== null) {
        const durSec = (cue.durationMs / 1000).toFixed(3);
        chain.push(`atrim=0:${durSec}`);
        chain.push('asetpts=PTS-STARTPTS');
        if (cue.fadeOutMs !== null && cue.fadeOutMs > 0 && cue.durationMs > cue.fadeOutMs) {
          const fadeStart = ((cue.durationMs - cue.fadeOutMs) / 1000).toFixed(3);
          const fadeDur = (cue.fadeOutMs / 1000).toFixed(3);
          chain.push(`afade=t=out:st=${fadeStart}:d=${fadeDur}`);
        }
      }

      if (cue.volume !== 1.0) {
        chain.push(`volume=${cue.volume.toFixed(4)}`);
      }

      if (cue.startMs > 0) {
        chain.push(`adelay=${cue.startMs}|${cue.startMs}`);
      }

      filterParts.push(`[${inputIdx}:a]${chain.join(',')}[${label}]`);
      mixLabels.push(`[${label}]`);
    }

    if (audioCues.length === 1) {
      filterParts.push(`${mixLabels[0]}alimiter=limit=0.95[aout]`);
    } else {
      filterParts.push(
        `${mixLabels.join('')}amix=inputs=${audioCues.length}:duration=longest:dropout_transition=0:normalize=0,alimiter=limit=0.95[aout]`
      );
    }

    ffArgs.push(
      '-filter_complex', filterParts.join(';'),
      '-map', '0:v:0',
      '-map', '[aout]',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '18',
      '-r', String(args.fps),
      '-c:a', 'aac',
      '-b:a', '192k',
      '-ar', '48000',
      '-t', videoDurationSec.toFixed(3),
      '-movflags', '+faststart',
      outputPath
    );
  } else {
    ffArgs.push(
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '18',
      '-r', String(args.fps),
      '-movflags', '+faststart',
      outputPath
    );
  }

  console.log(`=== Build Video ===`);
  console.log(`Projeto: ${path.relative(workspaceRoot, projectDir)}`);
  console.log(`Frames: ${frameFiles.length} (${videoDurationSec.toFixed(2)}s @ ${args.fps}fps)`);
  console.log(`Áudio: ${audioCues.length > 0 ? `${audioCues.length} cue(s) mixado(s) via adelay/amix` : 'sem áudio (video-only)'}`);
  console.log(`Saída: ${outputPath}`);

  const result = spawnSync('ffmpeg', ffArgs, { stdio: 'inherit' });
  if (result.error) {
    console.error('Erro ao executar ffmpeg:', result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`ffmpeg finalizou com código de erro ${result.status}`);
    process.exit(result.status || 1);
  }

  const stats = fs.statSync(outputPath);
  const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);
  console.log(`Vídeo compilado com sucesso: ${outputPath} (${sizeMb} MB)`);
}

main();
