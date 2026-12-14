-- =====================================================================
-- Bijoux Web : colonnes de connexion web dans la table UTILISATEUR
--
-- Ajoute deux colonnes FACULTATIVES (NULL autorise) :
--   EMAIL_UTILISATEUR    identifiant de connexion a l'application web
--   MDP_WEB_UTILISATEUR  mot de passe web, hache (illisible)
-- MDP_UTILISATEUR (mot de passe VFP) n'est pas modifie.
--
-- Rejouable sans risque : une colonne deja presente est ignoree.
-- Usage : sqlcmd -S localhost -E -C -b -i outils\sql\01_colonnes_connexion_web.sql
--
-- Pas d'index unique filtre volontairement : il imposerait des reglages de
-- session que l'ancien pilote ODBC de VFP n'a pas forcement. L'unicite de
-- l'e-mail est controlee par l'application.
-- =====================================================================
USE [BIJOUX];
SET NOCOUNT ON;

IF COL_LENGTH(N'dbo.UTILISATEUR', N'EMAIL_UTILISATEUR') IS NULL
    ALTER TABLE dbo.UTILISATEUR ADD EMAIL_UTILISATEUR varchar(180) NULL;

IF COL_LENGTH(N'dbo.UTILISATEUR', N'MDP_WEB_UTILISATEUR') IS NULL
    ALTER TABLE dbo.UTILISATEUR ADD MDP_WEB_UTILISATEUR varchar(255) NULL;

PRINT N'Colonnes de connexion web presentes.';
