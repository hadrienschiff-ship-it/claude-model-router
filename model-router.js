#!/usr/bin/env node
/**
 * model-router.js : hook UserPromptSubmit pour Claude Code (suggestion seule).
 *
 * Lit chaque message, le classe par mots-clés et ajoute au contexte une ligne :
 * modèle conseillé + agent utile. Le hook ne change pas le modèle tout seul et
 * ne lance rien. En cas de doute ou d'erreur, il reste silencieux.
 */

"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");

// Au-delà de cette longueur, un message n'est plus une "tâche simple".
const SIMPLE_MAX_CHARS = 200;

// Ordre = priorité en cas d'égalité. Un "*" final autorise une terminaison
// ("optimis*" couvre optimise, optimisation, optimiser).
const CATEGORIES = [
  {
    name: "Sécurité",
    model: "opus",
    agents: ["security-reviewer"],
    keywords: ["sécurité", "securite", "security", "sécuris*", "securis*", "vulnérab*", "vulnerab*",
      "faille*", "exploit*", "injection*", "xss", "csrf", "secret", "secrets", "credential*", "owasp"],
  },
  {
    name: "Architecture / planification",
    model: "opus",
    agents: ["architect", "planner"],
    keywords: ["architectur*", "conçois", "concevoir", "system design", "planifi*", "refonte*",
      "roadmap", "blueprint", "gros refactor", "stratégie technique"],
  },
  {
    name: "Erreur de build",
    model: "sonnet",
    agents: ["build-error-resolver"],
    keywords: ["build échoue", "build fail*", "compilation", "compile error", "type error",
      "erreur de type", "cargo build", "gradle", "tsc"],
  },
  {
    name: "Débogage",
    model: "sonnet",
    agents: ["build-error-resolver"],
    keywords: ["bug", "bugs", "débogu*", "debog*", "debug*", "plante", "plantage", "crash*",
      "marche pas", "fonctionne pas", "erreur*", "error", "stack trace", "traceback", "exception"],
  },
  {
    name: "Revue de code",
    model: "sonnet",
    agents: ["code-reviewer"],
    keywords: ["review", "code review", "revue de code", "relis le code", "relire le code",
      "vérifie le code", "audit du code"],
  },
  {
    name: "Tests",
    model: "sonnet",
    agents: ["tdd-guide"],
    keywords: ["test", "tests", "tester", "tdd", "couverture", "coverage", "pytest", "jest", "vitest"],
  },
  {
    name: "Performance",
    model: "sonnet",
    agents: ["performance-optimizer"],
    keywords: ["performance*", "lent", "lente", "lenteur", "optimis*", "bottleneck", "goulot",
      "fuite mémoire", "memory leak", "accélér*"],
  },
  {
    name: "Nettoyage de code",
    model: "sonnet",
    agents: ["refactor-cleaner"],
    keywords: ["refactor*", "refacto", "nettoie", "code mort", "dead code", "duplication",
      "dupliqué", "simplifie le code"],
  },
  {
    name: "Tâche simple",
    model: "haiku",
    agents: [],
    maxChars: SIMPLE_MAX_CHARS,
    keywords: ["renomme*", "typo", "faute de frappe", "formate", "liste", "affiche", "montre",
      "lis", "lire", "cherche", "trouve", "petit changement", "petite correction", "quick", "rapide"],
  },
];

function toPattern(keyword) {
  const isStem = keyword.endsWith("*");
  const text = isStem ? keyword.slice(0, -1) : keyword;
  const escaped = text.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  const end = isStem ? "" : "(?![\\p{L}\\p{N}])";
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}${end}`, "u");
}

function scoreOf(category, text) {
  if (category.maxChars && text.length > category.maxChars) return 0;
  return category.keywords.filter((keyword) => toPattern(keyword).test(text)).length;
}

/** Renvoie la catégorie la plus probable, ou null si rien de net. */
function classify(prompt) {
  const text = String(prompt || "").normalize("NFC").toLowerCase().trim();
  if (!text || text.startsWith("/")) return null;

  const best = CATEGORIES
    .map((category) => ({ category, score: scoreOf(category, text) }))
    .reduce((top, entry) => (entry.score > top.score ? entry : top), { category: null, score: 0 });
  return best.category;
}

function configDir() {
  return process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
}

function installedAgents() {
  try {
    const files = fs.readdirSync(path.join(configDir(), "agents"));
    return new Set(files.filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3)));
  } catch {
    return new Set(); // pas de dossier agents : on n'en cite aucun
  }
}

function buildHint(category, available) {
  const agents = category.agents.filter((agent) => available.has(agent));
  const agentPart = agents.length ? ` | agent : ${agents.join(", ")}` : "";
  return `[Routeur] ${category.name} → modèle conseillé : ${category.model}${agentPart}. ` +
    "Suggestion : ignore-la si elle est hors sujet. Si un autre modèle convient nettement mieux, " +
    "dis-le en une ligne (/model). Ne lance un sous-agent que s'il est vraiment utile.";
}

function main() {
  const data = JSON.parse(fs.readFileSync(0, "utf8") || "{}");
  const category = classify(data.prompt || data.user_prompt);
  if (category) process.stdout.write(`${buildHint(category, installedAgents())}\n`);
}

module.exports = { classify, buildHint };

if (require.main === module) {
  try {
    main();
  } catch {
    process.exit(0); // un hook en erreur ne doit jamais bloquer un message
  }
}
