-- Script de inicialização do banco de dados
-- Este script será executado automaticamente pelo Hibernate se as tabelas não existirem

-- Verificar se a tabela users existe, se não, o Hibernate criará
-- Este arquivo serve apenas como documentação da estrutura esperada

-- Principais tabelas que serão criadas pelo Hibernate:
-- - users
-- - workspaces
-- - workspace_members
-- - tasks
-- - categories
-- - attachments
-- - notifications
-- - activities
-- - task_history
-- - time_tracking
-- - workspace_invitations
-- - password_reset_tokens
-- - user_settings
-- - notification_preferences

-- Garantir que as extensões necessárias estejam habilitadas
-- (se você tiver permissão para criar extensões)
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";