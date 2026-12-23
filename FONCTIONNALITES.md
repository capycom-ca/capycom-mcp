# Fonctionnalités de Capycom (à jour pour les articles)

Ce fichier liste ce que Capycom (capycom.ca) sait faire **aujourd'hui**, pour la routine qui écrit les articles du site. Adel le complète à chaque nouvelle fonctionnalité : une section par fonctionnalité, avec son statut.

Règles pour qui écrit à partir de ce fichier :
- N'écrire que sur une fonctionnalité au statut **En ligne**. Une fonctionnalité **À venir** peut être citée en une phrase (« bientôt »), jamais présentée comme disponible.
- Ne jamais écrire de prix précis. Le prix est calculé par l'application, avant taxes, et peut changer : renvoyer vers l'estimation affichée sur capycom.ca.
- Pas de conseil juridique, fiscal ou financier. Pour les formulaires officiels, renvoyer vers la page officielle (liens dans `modeles/definitions/<id>.json`, champ `liensOfficiels`) et reprendre les mises en garde (champ `avertissements`).
- Les faits sur chaque modèle (titre, description, mots-clés, étapes, pièces à joindre, destinataires) sont dans `modeles/definitions/<id>.json`. Le champ `seo` donne les mots-clés visés.

Dernière mise à jour : 2026-12-19

## Le service de base (En ligne)

- Écrire une lettre en ligne, ou importer un PDF, puis Capycom l'imprime, la met sous enveloppe, la timbre et la poste au Canada. Pas d'imprimante, pas de timbres, pas de bureau de poste.
- Envois au Canada seulement. Lettre simple par défaut, sans suivi de livraison. En option payante : lettre recommandée, remise contre signature, avec un numéro de suivi de Postes Canada. Ne jamais écrire que Capycom n'offre pas le recommandé, et ne promettre aucune valeur légale.
- Noir et blanc ou couleur. Enveloppe choisie selon le nombre de feuilles.
- Carnet d'adresses, recherche d'adresse, suivi du statut (payé, pris en charge, imprimé, posté) avec photo de preuve de mise à la poste.
- Commande possible sans créer de compte d'abord (le compte est demandé au paiement).
- Site et application bilingues FR et EN.
- Confidentialité : le PDF est fabriqué dans le navigateur. Le contenu des lettres ne passe par aucun service tiers et n'est pas lu.
- Pages : accueil `https://capycom.ca/`, articles `https://capycom.ca/articles`.

## Modèles de lettres (En ligne)

Page : `https://capycom.ca/modeles-lettres`. Chaque modèle se remplit avec quelques questions. La lettre se télécharge gratuitement ou se fait poster par Capycom en un clic.

| id | Modèle | Pour qui, pour quoi |
|---|---|---|
| `resiliation` | Résiliation de contrat | Mettre fin à un abonnement ou un contrat (téléphone, internet, gym, assurance...), avec date de fin et numéro de client |
| `adresse` | Changement d'adresse | Prévenir un organisme ou une entreprise d'un déménagement |
| `remboursement` | Demande de remboursement | Réclamer le remboursement d'un achat ou d'un service |
| `contestation` | Contestation de facture | Contester un montant ou des frais sur une facture |
| `demeure` | Mise en demeure | Exiger qu'une personne ou une entreprise respecte ses obligations dans un délai. Point de départ, ne remplace pas un avocat |
| `credit` | Contestation du dossier de crédit (Equifax, TransUnion) | Formulaires officiels Equifax et TransUnion remplis, adresses d'envoi, documents à joindre. Chaque bureau a son propre dossier |
| `rc66` | Allocation canadienne pour enfants (RC66 et RC66SCH) | Questionnaire guidé, formulaire RC66 prêt à signer, par exemple en arrivant au Canada avec un enfant. Capycom n'est pas l'ARC |
| `rc325-changement-adresse` | Changement d'adresse à l'ARC (RC325) | Formulaire officiel rempli, adresse du centre fiscal proposée |
| `t1-adj` | Corriger une déclaration de revenus (T1-ADJ) | Demander un changement à une déclaration déjà traitée. Montants du redressement calculés |
| `rc592` | Avis d'opposition à l'ARC (RC592, remplace le T400A) | Contester un avis de cotisation ou de détermination. Délai court : renvoyer vers canada.ca |
| `rc65` | Changement d'état civil à l'ARC (RC65) | Mariage, union de fait, séparation, divorce, décès du conjoint |
| `rc4288` | Allègement pour les contribuables (RC4288) | Demander l'annulation de pénalités ou d'intérêts, pas de l'impôt. Ne jamais garantir le résultat |
| `aut-01` | Autoriser un représentant auprès de l'ARC (AUT-01) | Permettre à un proche ou à un comptable de parler du dossier avec l'ARC, par téléphone ou par la poste |

Les formulaires T1-ADJ, RC592, RC65, RC4288 et AUT-01 existent en français et en anglais. Sur un formulaire officiel, la signature se dessine ou s'ajoute en photo. Ils se remplissent sur le site et aussi depuis une IA (Claude et clés d'API), comme le formulaire de changement d'adresse RC325 : l'IA pose les questions, l'adresse du centre fiscal vient du choix fait, et l'utilisateur fournit l'image de sa propre signature. Dans ChatGPT, ils ne sont pas proposés, car ils demandent le NAS. Capycom n'est pas l'ARC.

Idées d'articles : un article par modèle (à quoi sert la lettre, quand l'envoyer, ce qu'il faut préparer, les erreurs courantes, comment Capycom la remplit et la poste), puis des articles par situation (déménager, arriver au Canada, quitter un opérateur, litige avec un commerçant, erreur sur son dossier de crédit).

## Envoyer une lettre depuis une IA, par MCP (En ligne)

- Capycom a un serveur MCP : `https://mcp.capycom.ca/mcp`. Dans Claude (et d'autres assistants compatibles MCP), on ajoute Capycom comme connecteur, on se connecte avec une clé d'API créée sur capycom.ca (Mon espace, Mon profil, « Clé API / MCP »).
- L'assistant rédige la lettre, vérifie les adresses, annonce le prix avant taxes, crée le brouillon et donne un lien de paiement. **L'IA ne paie jamais** : la personne vérifie et paie elle-même sur capycom.ca.
- Outils en ligne : estimer le prix, préparer la lettre (mise en page, aperçu), créer le courrier, voir son statut et sa page de suivi (aussi par référence `CAP-…`), lister ses derniers courriers, annuler un brouillon, créer et suivre un envoi groupé.
- Options : couleur, lettre recommandée, lettre écrite à la main.
- Réécrire à la même personne : l'assistant reprend les adresses d'une lettre passée, jamais son texte.
- Limite : 20 courriers par jour et par clé. Le contenu des lettres n'est ni stocké ni journalisé par le serveur. Code public : `https://github.com/capycom-ca/capycom-mcp`.
- Page dédiée : `https://capycom.ca/ia`.
- Exemples de demandes : « Rédige ma résiliation pour mon forfait internet et envoie-la », « Envoie ce PDF signé à mon propriétaire ».

## API pour les développeurs (En ligne)

- API HTTP avec clé (mêmes actions que le MCP : estimer, créer, statut, lister, annuler), idempotence pour ne pas envoyer deux fois la même lettre.
- Pour automatiser l'envoi de courrier depuis un outil (Make, n8n, un logiciel maison). Documentation : `https://capycom.ca/ia`.

## Modèles remplis par l'IA (En ligne)

- L'assistant remplit une résiliation, un RC66, une contestation de dossier de crédit ou un formulaire de l'ARC (T1-ADJ, RC592, RC65, RC4288, AUT-01, RC325) en posant les questions, puis crée le courrier. Dans ChatGPT, le RC66 et les formulaires de l'ARC ne sont pas proposés (ils demandent le NAS).

## Lettre écrite à la main (En ligne)

- Une vraie personne recopie le texte au stylo noir. Prix au mot, en plus du prix normal. Alphabet latin seulement, et seulement pour un texte écrit en ligne : un PDF est toujours imprimé. Ne promettre aucun délai.

## Envois groupés (En ligne)

- Jusqu'à 100 lettres en une fois, avec un seul paiement : un texte commun avec des champs, ou une lettre différente par destinataire. L'équipe de Capycom vérifie l'envoi, puis le client reçoit le lien de paiement par courriel. Sur le site, par l'API ou depuis une IA.

## Espace client et suivi (En ligne)

- « Mes lettres » : destinataire, état, date et prix de chaque lettre. « Réécrire à » prépare une nouvelle lettre pour la même personne, sans reprendre le texte.
- Suivre une lettre sans se connecter : `https://capycom.ca/suivi-du-courrier`, avec son courriel. Le lien est envoyé seulement à l'adresse donnée au paiement.
