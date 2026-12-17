# Security

Report vulnerabilities [privately on GitHub](https://github.com/Azlaan20/flashcard_saas/security/advisories/new). Include reproduction steps using disposable accounts. Omit credentials, session tokens, reset URLs and study material.

The server checks Clerk and scopes every operation to the signed-in user. Public Firestore access is denied. A short-lived production identity permits get, list and create. It has database-wide read scope, so changes to the server boundary require review. No service-account key belongs in this repository.

The historical Google API Key finding in firebase.js is Firebase public web configuration. Its value identifies the project and has API restrictions. The new server does not use it, client data access is denied and the file has been removed. This is not a private service-account key. See https://firebase.google.com/docs/projects/api-keys.
