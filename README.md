# Outil création étiquettes – Auchan Drive

Outil en ligne : https://matteocoquenet-dot.github.io/etiquettes/

- `index.html` : l'outil (import Manhattan, étiquette à l'unité, impression).
- `photos/` + `photos.json` : banque de photos partagée par tous les drives.
- `outil/photos.py` : robot qui va chercher les photos sur Auchan.fr.
  Il se lance quand on ouvre une demande (bouton « Demander les photos » dans l'outil),
  quand on dépose un export dans `demandes/`, ou chaque nuit.
