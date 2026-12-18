# Escalas VI IPR Londrina

App de escalas de voluntários (Del Rey e Guilherme Pires).

- `index.html`, `app.js`: o app. A coordenação entra com a conta Google de administrador.
- Voluntários usam o link pessoal (`#v=...`) que recebem pelo WhatsApp.
- `config.js`: configuração pública do Firebase e e-mails de administrador.
- `firestore.rules`: regras de segurança, para colar em Firestore > Regras.

Os dados (pessoas, escalas, telefones) ficam no Firebase, não neste repositório.
