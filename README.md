# 🚀 Taskify - Gerenciador de Tarefas Colaborativo em Tempo Real

**Link da Aplicação em Produção: https://www.taskify.life/**

Um gerenciador de tarefas completo inspirado no Trello/Jira, focado em colaboração de equipe e atualizações em tempo real.

## 📋 Sobre o Projeto

Taskify é uma aplicação web Full-Stack construída para demonstrar uma arquitetura de microsserviços moderna e robusta. A aplicação permite que usuários gerenciem projetos em workspaces, criem tarefas, movam-nas em um quadro Kanban (arrastando e soltando) e recebam atualizações instantâneas de outros membros da equipe através de WebSockets.

## 🛠️ Stack Tecnológica

Este projeto utiliza uma arquitetura desacoplada com um backend Java e um frontend React.

### Backend (Java 21 & Spring Boot 3)

* **Framework:** Spring Boot 3
* **Linguagem:** Java 21
* **Segurança:** Spring Security 6 com autenticação baseada em JWT.
* **Banco de Dados:** Spring Data JPA (Hibernate) com PostgreSQL.
* **Real-Time:** Spring WebSocket (com STOMP) para sincronização instantânea de tarefas.
* **Upload de Arquivos:** Integração com Google Cloud Storage (GCS) para anexos de tarefas.
* **Serviços Adicionais:** Spring Mail para convites de workspace e recuperação de senha.
* **Documentação:** SpringDoc (Swagger UI) para documentação da API RESTful.

### Frontend (React & TypeScript)

* **Framework:** React 18+ (com Hooks)
* **Linguagem:** TypeScript
* **Gerenciamento de Estado:** React Query (TanStack) para cache de dados do servidor e Zustand para estado global da UI.
* **Real-Time:** StompJS e SockJS para comunicação WebSocket.
* **UI:** TailwindCSS para estilização e Framer Motion para animações.
* **Funcionalidades de UI:** @dnd-kit para funcionalidade de arrastar e soltar (Drag and Drop) no quadro Kanban.
* **Formulários:** React Hook Form e Yup para validação.
* **Internacionalização:** i18next (suporte para PT, EN, FR).

### DevOps & Infraestrutura

* **Frontend Hosting:** Vercel (com CI/CD automático).
* **Backend Hosting:** Heroku.
* **Banco de Dados:** Heroku Postgres.
* **Storage de Mídia:** Google Cloud Storage (GCS).

## ✨ Features Principais

* Autenticação de usuário completa (Cadastro, Login, Recuperação de Senha).
*  Criação e gerenciamento de Workspaces com convites por e-mail.
*  Quadro Kanban com colunas de status personalizáveis.
*  Funcionalidade de Arrastar e Soltar (Drag and Drop) para tarefas.
*  **Atualizações em Tempo Real:** Veja tarefas se movendo e sendo atualizadas por outros usuários instantaneamente.
*  Upload de anexos em tarefas (salvos no Google Cloud Storage).
*  Internacionalização (PT, EN, FR).
