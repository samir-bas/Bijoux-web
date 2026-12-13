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
Invoke-Etape 'Vidage du cache Symfony' {
    php bin/console cache:clear
}

# Étapes à venir : création de la base, migrations Doctrine, compilation Tailwind.

if (-not (Test-Path (Join-Path $racine '.env.local'))) {
    Write-Host ''
    Write-Host "Note : aucun fichier .env.local. C'est normal tant que la base n'est pas configurée (étape 3)." -ForegroundColor DarkYellow
    Write-Host "Ce fichier contient les mots de passe : il n'est jamais versionné et doit être recréé sur chaque poste." -ForegroundColor DarkYellow
}

Write-Host ''
Write-Host 'Projet prêt.' -ForegroundColor Green
