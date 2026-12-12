# Routeur de modèle pour Claude Code

À chaque message, ce petit hook conseille le modèle adapté (haiku, sonnet, opus)
et, si tu l'as, l'agent utile. Objectif : ne pas utiliser un gros modèle pour une
petite tâche, et ne pas lancer d'agents pour rien.

## Installation

Il faut [Node.js](https://nodejs.org) 18 ou plus. Dans un terminal :

```
git clone https://github.com/hadrienschiff-ship-it/claude-model-router
cd claude-model-router
node install.js
```

Sans git : bouton **Code** puis **Download ZIP**, décompresse, et lance
`node install.js` dans le dossier.

Ouvre ensuite une nouvelle session Claude Code.

## Ce qu'il fait et ne fait pas

- Il classe ton message avec des mots-clés (français et anglais). C'est simple et
  local : aucun appel réseau, rien n'est enregistré.
- Il ne change **pas** le modèle tout seul. Claude reçoit le conseil et te le
  signale ; c'est toi qui changes avec `/model` (ou le sélecteur de modèle).
- Il ajoute environ une centaine de tokens aux messages reconnus, rien aux autres.
  L'économie vient du changement de modèle : sans ça, il n'y en a pas.
- Il se trompe parfois. Ignore-le quand c'est le cas.

## Personnaliser

Les catégories sont en haut de `~/.claude/hooks/model-router.js`. Ajoute tes
mots-clés ; un `*` à la fin autorise les terminaisons (`optimis*`).

## Désinstaller

Retire le bloc `model-router.js` sous `hooks.UserPromptSubmit` dans
`~/.claude/settings.json`, puis supprime `~/.claude/hooks/model-router.js`.
