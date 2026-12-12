"use strict";

const test = require("node:test");
const assert = require("node:assert");
const { classify, buildHint } = require("./model-router.js");

const nameOf = (prompt) => classify(prompt)?.name ?? null;

test("classe les demandes courantes", () => {
  assert.strictEqual(nameOf("J'ai un bug, l'app plante au démarrage"), "Débogage");
  assert.strictEqual(nameOf("Vérifie les failles de sécurité du login"), "Sécurité");
  assert.strictEqual(nameOf("Conçois l'architecture du projet"), "Architecture / planification");
  assert.strictEqual(nameOf("Ajoute des tests pytest"), "Tests");
  assert.strictEqual(nameOf("renomme ce fichier"), "Tâche simple");
  assert.strictEqual(nameOf("The build fails with a compile error"), "Erreur de build");
});

test("ne confond pas un morceau de mot avec un mot-clé", () => {
  for (const prompt of [
    "excellent travail, merci",
    "je vais contester cette attestation",
    "envoie ça à la secrétaire spécialiste",
    "c'est un résultat exceptionnel",
  ]) {
    assert.strictEqual(nameOf(prompt), null, prompt);
  }
});

test("reste silencieux sur les commandes slash et les messages vides", () => {
  assert.strictEqual(nameOf("/review ce bug"), null);
  assert.strictEqual(nameOf("   "), null);
});

test("ne conseille pas haiku pour un long message", () => {
  assert.strictEqual(nameOf(`cherche ${"un contexte détaillé ".repeat(20)}`), null);
});

test("ne cite que les agents installés", () => {
  const category = classify("j'ai un bug");
  assert.doesNotMatch(buildHint(category, new Set()), /agent :/);
  assert.match(buildHint(category, new Set(["build-error-resolver"])), /agent : build-error-resolver/);
});
