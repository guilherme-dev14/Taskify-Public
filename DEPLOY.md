# 🚀 Guia de Deploy - Taskify

Este guia detalha o processo de deploy do Taskify em produção usando **Vercel** (Frontend) e **Heroku** (Backend).

## 📋 Pré-requisitos

- [x] Conta na Vercel (https://vercel.com)
- [x] Conta no Heroku (https://heroku.com) - **GitHub Student Developer Pack** 💰
- [x] Heroku CLI instalado (`brew install heroku` no macOS)
- [x] Domínio personalizado (opcional)
- [x] Google Cloud Storage configurado (para uploads)

> **💡 Dica**: Com o GitHub Student Developer Pack você ganha **$13/mês por 2 anos** de créditos Heroku! Perfeito para hospedar Backend + Banco de dados sem custos extras.

## 🎯 Arquitetura de Produção

```
┌─────────────────┐         ┌──────────────────────────────────┐
│   Vercel        │────────>│         Heroku                   │
│   (Frontend)    │  HTTPS  │  ┌────────────┐  ┌────────────┐  │
│   React + Vite  │         │  │  Backend   │  │  Postgres  │  │
└─────────────────┘         │  │Spring Boot │──│  Database  │  │
                            │  └────────────┘  └────────────┘  │
                            └──────────────────────────────────┘
                                         │
                                         ▼
                                ┌──────────────────┐
                                │  Google Cloud    │
                                │  Storage (GCS)   │
                                │  (Attachments)   │
                                └──────────────────┘
```

**Vantagens de usar Heroku Postgres:**

- ✅ Banco de dados integrado ao Backend (mesma plataforma)
- ✅ Configuração automática via `DATABASE_URL`
- ✅ Backups automáticos inclusos
- ✅ Economia de custos ($13/mês de créditos cobrem tudo)
- ✅ Menor latência (Backend e DB na mesma rede)

---

## 🔧 Parte 1: Deploy do Backend (Heroku)

### 1.1 Login no Heroku

```bash
heroku login
```

### 1.2 Criar aplicação no Heroku

```bash
cd Backend
heroku create seu-app-taskify-backend
# Exemplo: heroku create taskify-prod-backend
```

**Anote a URL gerada**, você precisará dela para configurar o Frontend.
Exemplo: `https://seu-app-taskify-backend.herokuapp.com`
https://git.heroku.com/taskify-prod-backend.git

### 1.3 Adicionar Heroku Postgres

```bash
# Adicionar add-on do PostgreSQL (Plano Essential-0 - coberto pelo Student Pack)
heroku addons:create heroku-postgresql:essential-0

# Ou se quiser começar com o plano mini (também coberto):
# heroku addons:create heroku-postgresql:mini

# Verificar se foi criado
heroku addons

# Ver informações do banco
heroku pg:info

# A variável DATABASE_URL é criada automaticamente!
heroku config:get DATABASE_URL
```

> **📌 Nota**: O Heroku automaticamente cria a variável `DATABASE_URL` que é usada pelo Spring Boot. Não precisa configurar manualmente!

### 1.4 Configurar variáveis de ambiente no Heroku

# JWT Configuration

JWT_SECRET=FijQFNYH/iK/uTQSNASyTeaRyvFWWrjvbQ9B9jR7RiM=
JWT_EXPIRATION=86400

# Logging Configuration

LOG_LEVEL=INFO
HIBERNATE_LOG_LEVEL=INFO
SHOW_SQL=false
FORMAT_SQL=false
SPRING_MAIL_PASSWORD=svprecbmigqyuiev

# CORS Configuration

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

```bash
# JWT Configuration
heroku config:set JWT_SECRET="sua_chave_secreta_jwt_muito_forte_e_longa_aqui"
heroku config:set JWT_EXPIRATION=86400

# Email Configuration (Brevo)
heroku config:set SPRING_MAIL_USERNAME="9841cd001@smtp-brevo.com"
heroku config:set SPRING_MAIL_PASSWORD="sua_senha_brevo"
heroku config:set SPRING_MAIL_FROM="support@taskify.life"

# Frontend URL (atualizar depois do deploy da Vercel)
heroku config:set FRONTEND_URL="https://seu-dominio.vercel.app"

# CORS (atualizar depois do deploy da Vercel)
heroku config:set CORS_ALLOWED_ORIGINS="https://seu-dominio.vercel.app,https://www.seu-dominio.com"

# Google Cloud Storage
heroku config:set GCS_PROJECT_ID="splendid-flow-473618-k8"
heroku config:set GCS_BUCKET_NAME="taskify-attachments"

# Upload directory
heroku config:set UPLOAD_DIR="/tmp/uploads"
```

### 1.5 Configurar Google Cloud Storage no Heroku

O arquivo `GoogleStorageJson.json` precisa ser convertido para Base64 e adicionado como variável de ambiente:

```bash
# IMPORTANTE: Certifique-se de estar no diretório Backend
cd /Users/guilhermemedeiros/Documents/GitHub/Taskify/Backend

# 1. Converter o JSON para Base64 (preserva quebras de linha da private_key)
cat src/main/resources/GoogleStorageJson.json | base64 > gcs_base64.txt

# 2. Ver o conteúdo (vai ser uma string longa sem quebras de linha)
cat gcs_base64.txt

# 3. Adicionar no Heroku (copie todo o conteúdo do arquivo)
heroku config:set GCS_CREDENTIALS_BASE64="$(cat gcs_base64.txt)"

# 4. Verificar se foi adicionado (vai mostrar apenas parte do valor por segurança)
heroku config:get GCS_CREDENTIALS_BASE64

# 5. Limpar arquivo temporário
rm gcs_base64.txt
```

**⚠️ NÃO cole o JSON diretamente nas Config Vars!** O Heroku não preserva as quebras de linha da `private_key`, causando erro de autenticação. Use sempre Base64.

### 1.6 Deploy no Heroku

**IMPORTANTE:** Como o Backend está em um subdiretório, use `git subtree`:

```bash
# Volte para o diretório RAIZ do projeto
cd /Users/guilhermemedeiros/Documents/GitHub/Taskify

# Adicionar remote do Heroku (se ainda não foi adicionado)
heroku git:remote -a seu-app-taskify-backend

# Push APENAS o diretório Backend usando subtree
git subtree push --prefix Backend heroku main

# Se der erro, use este método alternativo:
git push heroku `git subtree split --prefix Backend main`:main --force

# Ver logs em tempo real
heroku logs --tail -a seu-app-taskify-backend
```

**Por que `git subtree`?**
- O Heroku precisa do `pom.xml` na raiz do repositório
- Seu `pom.xml` está em `Backend/pom.xml`
- `git subtree` faz push apenas do subdiretório Backend

### 1.7 Verificar deploy

```bash
# Verificar status
heroku ps

# Verificar banco de dados
heroku pg:info

# Testar endpoint de health
curl https://seu-app-taskify-backend.herokuapp.com/api/auth/login

# Ver logs
heroku logs --tail
```

---

## 🌐 Parte 2: Deploy do Frontend (Vercel)

### 2.1 Instalar Vercel CLI

```bash
npm install -g vercel
```

### 2.2 Login na Vercel

```bash
vercel login
```

### 2.3 Configurar variáveis de ambiente

Antes do deploy, atualize o arquivo `.env.production` com a URL do Heroku:

```bash
cd /Users/guilhermemedeiros/Documents/GitHub/Taskify/Frontend

# Editar .env.production
VITE_API_BASE_URL=https://seu-app-taskify-backend.herokuapp.com/api
VITE_WS_URL=wss://seu-app-taskify-backend.herokuapp.com/ws
VITE_APP_ENV=production
```

### 2.4 Deploy na Vercel

```bash
# Deploy para preview
vercel

# Deploy para produção
vercel --prod
```

**Ou via Dashboard da Vercel:**

1. Acesse https://vercel.com/dashboard
2. Clique em "New Project"
3. Importe o repositório do GitHub
4. Configure:

   - **Framework Preset**: Vite
   - **Root Directory**: `Frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

5. Adicione as variáveis de ambiente:

   - `VITE_API_BASE_URL` = `https://seu-app-taskify-backend.herokuapp.com/api`
   - `VITE_WS_URL` = `wss://seu-app-taskify-backend.herokuapp.com/ws`
   - `VITE_APP_ENV` = `production`

6. Clique em "Deploy"

### 2.5 Configurar domínio personalizado (Opcional)

Na Vercel Dashboard:

1. Vá em **Settings** > **Domains**
2. Adicione seu domínio personalizado
3. Configure DNS conforme instruções da Vercel

---

## 🔄 Parte 3: Atualizar configurações após deploy

### 3.1 Atualizar CORS no Backend

Depois de obter a URL da Vercel, atualize o CORS no Heroku:

```bash
heroku config:set CORS_ALLOWED_ORIGINS="https://seu-app.vercel.app,https://www.seu-dominio.com"
```

### 3.2 Atualizar Frontend URL no Backend

```bash
heroku config:set FRONTEND_URL="https://seu-app.vercel.app"
```

### 3.3 Reiniciar aplicação Heroku

```bash
heroku restart
```

---

## ✅ Parte 4: Verificação pós-deploy

### 4.1 Checklist Backend

- [ ] Aplicação está rodando: `heroku ps`
- [ ] Logs sem erros: `heroku logs --tail`
- [ ] Banco de dados conectado
- [ ] Endpoints da API respondendo
- [ ] WebSocket funcionando

### 4.2 Checklist Frontend

- [ ] Build concluído com sucesso
- [ ] Site carregando
- [ ] Login funcionando
- [ ] Requisições à API funcionando
- [ ] WebSocket conectando

### 4.3 Testes de integração

```bash
# Teste 1: Criar conta
curl -X POST https://seu-app-taskify-backend.herokuapp.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"teste@exemplo.com","password":"senha123","name":"Teste"}'

# Teste 2: Login
curl -X POST https://seu-app-taskify-backend.herokuapp.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"teste@exemplo.com","password":"senha123"}'
```

---

## 🔒 Segurança em Produção

### Checklist de Segurança

- [ ] JWT_SECRET é forte e único (mínimo 256 bits)
- [ ] CORS configurado apenas com domínios confiáveis
- [ ] HTTPS habilitado (automático Vercel/Heroku)
- [ ] Variáveis de ambiente seguras (não commitadas)
- [ ] Rate limiting configurado
- [ ] Headers de segurança configurados (vercel.json)
- [ ] Google Cloud Storage com permissões adequadas

---

## 📊 Monitoramento

### Heroku

```bash
# Ver métricas
heroku metrics

# Ver logs
heroku logs --tail

# Ver processos
heroku ps
```

### Vercel

- Dashboard: https://vercel.com/dashboard
- Analytics automático
- Logs de build e runtime

---

## 🐛 Troubleshooting

### Erro: "Application error" no Heroku

```bash
# Ver logs detalhados
heroku logs --tail

# Verificar variáveis de ambiente
heroku config

# Reiniciar
heroku restart

# Ver se o processo está rodando
heroku ps
```

### Erro: CORS no Frontend

1. Verifique `CORS_ALLOWED_ORIGINS` no Heroku
2. Certifique-se que a URL da Vercel está incluída
3. Reinicie o backend: `heroku restart`

### Build falhou no Vercel

1. Verifique os logs na dashboard da Vercel
2. Certifique-se que `Root Directory` = `Frontend`
3. Verifique variáveis de ambiente
4. Teste build local: `npm run build`

### WebSocket não conecta

1. Verifique que está usando `wss://` (não `ws://`)
2. Confirme que `VITE_WS_URL` está correto
3. Verifique logs do Heroku durante conexão

---

## 🔄 Atualizações futuras

### Deploy de novas versões

**Backend:**

```bash
cd Backend
git add .
git commit -m "Nova versão"
git push heroku main
```

**Frontend:**

```bash
cd Frontend
git add .
git commit -m "Nova versão"
git push origin main
# Vercel fará deploy automático se conectado ao GitHub
```

Ou via CLI:

```bash
cd Frontend
vercel --prod
```

---

## 📝 Notas importantes

1. **GitHub Student Pack**: Aproveite os $13/mês por 2 anos! Suficiente para Eco Dyno + Essential-0 Postgres.
2. **Heroku Postgres**:
   - Essential-0: 20 conexões, 1GB RAM, 64GB storage
   - Mini: 20 conexões, 512MB RAM, 10GB storage
   - Backups automáticos inclusos em ambos
3. **Google Cloud Storage**: Monitore custos de armazenamento e transferência.
4. **Logs**: Heroku mantém apenas 1500 linhas. Considere add-on Papertrail (grátis até 50MB/mês).
5. **Backups**: Heroku Postgres faz backups automáticos. Para mais controle, use `heroku pg:backups`.
6. **Monitoramento**: Configure alertas no dashboard Heroku para uso de recursos.

---

## 💾 Comandos úteis do Heroku Postgres

```bash
# Ver informações do banco
heroku pg:info

# Conectar ao banco via psql
heroku pg:psql

# Ver backups
heroku pg:backups

# Criar backup manual
heroku pg:backups:capture

# Download de backup
heroku pg:backups:download

# Ver conexões ativas
heroku pg:ps

# Resetar banco (CUIDADO!)
heroku pg:reset DATABASE_URL
```

---

## 🔄 Migração de Neon para Heroku Postgres

Se você já tinha dados no Neon e quer migrar:

### Opção 1: Dump e Restore (Recomendado)

```bash
# 1. Fazer dump do banco Neon
pg_dump "postgresql://user:password@host.neon.tech/dbname?sslmode=require" > neon_backup.sql

# 2. Restaurar no Heroku
heroku pg:psql < neon_backup.sql

# 3. Verificar
heroku pg:psql
\dt  # Listar tabelas
```

### Opção 2: Deixar o Hibernate recriar

Se não tem dados importantes:

```bash
# 1. Deploy com spring.jpa.hibernate.ddl-auto=update (já configurado)
git push heroku main

# 2. O Hibernate criará as tabelas automaticamente
heroku logs --tail
```

---

## 🆘 Suporte

- Heroku: https://help.heroku.com
- Vercel: https://vercel.com/docs
- GitHub Student Pack: https://education.github.com/pack
- Heroku Postgres: https://devcenter.heroku.com/articles/heroku-postgresql

---

**Deploy preparado por Claude Code** 🤖
Atualizado para Heroku Postgres + GitHub Student Pack
