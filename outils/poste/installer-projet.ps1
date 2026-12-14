#Requires -Version 5.1
<#
.SYNOPSIS
    Prépare le projet Bijoux Web après sa récupération (git clone) sur un poste conforme.

.DESCRIPTION
    À lancer dans un PowerShell normal (pas besoin d'administrateur), après installer-poste.ps1.
    Reconstruit tout ce qui n'est volontairement pas versionné dans Git :
      - vendor/          : bibliothèques PHP, aux versions exactes de composer.lock ;
      - assets/vendor/   : bibliothèques JavaScript, aux versions exactes de importmap.php ;
      - var/             : cache de Symfony.
    Ce script sera complété au fil des étapes (base de données, Tailwind...).

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File outils\poste\installer-projet.ps1
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$racine = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location $racine

function Invoke-Etape([string]$titre, [scriptblock]$commande) {
    Write-Host ''
    Write-Host "==> $titre" -ForegroundColor Cyan
    & $commande
    if ($LASTEXITCODE -ne 0) { throw "Échec de l'étape « $titre » (code $LASTEXITCODE)." }
}

Write-Host "Projet : $racine"

Invoke-Etape 'Bibliothèques PHP (composer install, versions exactes de composer.lock)' {
    composer install --no-interaction
}
Invoke-Etape 'Bibliothèques JavaScript (importmap:install)' {
    php bin/console importmap:install
}
Invoke-Etape 'Feuille de style (Tailwind CSS v4)' {
    # La première fois, le programme Tailwind (environ 110 Mo) est téléchargé par PHP :
    # la limite de 128 Mo de php.ini ne suffit pas, d'où memory_limit=512M.
    php -d memory_limit=512M bin/console tailwind:build
}
Invoke-Etape 'Vidage du cache Symfony' {
    php bin/console cache:clear
}

# Accès à la base : SQL Server local, compte Windows (aucun mot de passe).
# Un .env.local existant n'est jamais modifié.
$envLocal = Join-Path $racine '.env.local'
if (-not (Test-Path $envLocal)) {
    Write-Host ''
    Write-Host '==> Création de .env.local (connexion à la base BIJOUX)' -ForegroundColor Cyan
    $contenu = "# Acces a la base SQL Server locale avec le compte Windows (aucun mot de passe)`n" +
        "DATABASE_URL=`"mssql://:@localhost/BIJOUX?serverVersion=17.0&driverOptions[TrustServerCertificate]=1`"`n"
    # UTF-8 sans BOM : Symfony refuse un fichier .env qui commence par un BOM
    [IO.File]::WriteAllText($envLocal, $contenu, (New-Object System.Text.UTF8Encoding($false)))
}

Invoke-Etape 'Colonnes de connexion web dans UTILISATEUR (sans effet si déjà présentes)' {
    sqlcmd -S localhost -E -C -b -i outils\sql\01_colonnes_connexion_web.sql
}
Invoke-Etape 'Test de connexion à la base BIJOUX' {
    php bin/console dbal:run-sql "SELECT COUNT(*) AS nb_articles FROM ARTICLE"
}

# La base BIJOUX est partagée avec VFP : aucune migration Doctrine ne doit y être lancée.

Write-Host ''
Write-Host 'Projet prêt.' -ForegroundColor Green
