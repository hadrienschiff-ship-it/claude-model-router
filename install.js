#!/usr/bin/env node
/**
 * Installe le hook : copie model-router.js dans ~/.claude/hooks et l'ajoute à
 * settings.json (sauvegarde settings.json.bak). Relancer ne crée pas de doublon.
 */

"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");

const HOOK_FILE = "model-router.js";
const TIMEOUT_SECONDS = 5;

function readSettings(file) {
  if (!fs.existsSync(file)) return {};
  // Un JSON invalide arrête l'installation : on n'écrase jamais le fichier.
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function withHook(settings, command) {
  const hooks = settings.hooks || {};
  const entries = hooks.UserPromptSubmit || [];
  if (JSON.stringify(entries).includes(HOOK_FILE)) return null;

  const entry = { hooks: [{ type: "command", command, timeout: TIMEOUT_SECONDS }] };
  return { ...settings, hooks: { ...hooks, UserPromptSubmit: [...entries, entry] } };
}

function install() {
  const root = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
  const settingsFile = path.join(root, "settings.json");
  const target = path.join(root, "hooks", HOOK_FILE);
  const settings = readSettings(settingsFile);

  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(__dirname, HOOK_FILE), target);

  const updated = withHook(settings, `node "${target.replace(/\\/g, "/")}"`);
  if (!updated) return `Déjà activé : fichier mis à jour (${target}).`;

  if (fs.existsSync(settingsFile)) fs.copyFileSync(settingsFile, `${settingsFile}.bak`);
  fs.writeFileSync(settingsFile, `${JSON.stringify(updated, null, 2)}\n`);
  return `Installé. Ouvre une nouvelle session Claude Code pour l'activer (${target}).`;
}

try {
  process.stdout.write(`${install()}\n`);
} catch (error) {
  process.stderr.write(`Installation annulée : ${error.message}\n`);
  process.exit(1);
}
