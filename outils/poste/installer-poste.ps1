#Requires -Version 5.1
#Requires -RunAsAdministrator
<#
.SYNOPSIS
    Installe sur un PC neuf les outils de Bijoux Web, dans les versions EXACTES de versions.json.

.DESCRIPTION
    À lancer dans PowerShell ouvert EN ADMINISTRATEUR.
    Le script peut être relancé sans risque : un composant déjà conforme est ignoré.
    Chaque fichier téléchargé est contrôlé par son empreinte SHA-256 quand elle est connue.

    Ce que le script installe : Visual C++ Redistributable, Git, ODBC Driver 18,
    PHP (NTS) + php.ini de référence, pilotes PHP SQL Server, Composer, Symfony CLI,
    et en option SSMS 22 et Node.js.

    Ce qu'il N'installe PAS : SQL Server 2025, dont l'installation demande des choix
    (classement, mode d'authentification). Voir le Guide 00, section 9.

.PARAMETER AvecSSMS
    Installe aussi SQL Server Management Studio 22.

.PARAMETER AvecNode
    Installe aussi Node.js.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File outils\poste\installer-poste.ps1 -AvecSSMS -AvecNode
#>
[CmdletBinding()]
param(
    [switch]$AvecSSMS,
    [switch]$AvecNode
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # accélère fortement Invoke-WebRequest sous PowerShell 5.1
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$ici = $PSScriptRoot
$ref = Get-Content (Join-Path $ici 'versions.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$temp = Join-Path $env:TEMP 'bijoux-installation'
New-Item -ItemType Directory -Force -Path $temp | Out-Null

# ---------------------------------------------------------------- utilitaires
function Write-Etape([string]$texte) { Write-Host ''; Write-Host "==> $texte" -ForegroundColor Cyan }
function Write-Info([string]$texte) { Write-Host "    $texte" }

function Get-Telechargement([string]$url, [string]$nom) {
    $fichier = Join-Path $temp $nom
    if (-not (Test-Path $fichier)) {
        Write-Info "Téléchargement : $url"
        Invoke-WebRequest -Uri $url -OutFile $fichier -UseBasicParsing
    }
    $fichier
}

function Test-Empreinte([string]$fichier, [string]$attendu) {
    $obtenu = (Get-FileHash $fichier -Algorithm SHA256).Hash
    if ($obtenu -ne $attendu) {
        throw "Empreinte SHA-256 différente pour $fichier`n  attendue : $attendu`n  obtenue  : $obtenu"
    }
    Write-Info "Empreinte SHA-256 conforme : $(Split-Path $fichier -Leaf)"
}

function Test-EmpreinteFichier([string]$fichier, [string]$attendu) {
    (Test-Path $fichier) -and ((Get-FileHash $fichier -Algorithm SHA256).Hash -eq $attendu)
}

function Add-CheminSysteme([string]$dossier) {
    $actuel = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    if (($actuel -split ';') -notcontains $dossier) {
        [Environment]::SetEnvironmentVariable('Path', ($actuel.TrimEnd(';') + ';' + $dossier), 'Machine')
        Write-Info "Ajouté au PATH système : $dossier"
    } else {
        Write-Info "Déjà présent dans le PATH : $dossier"
    }
    if (($env:Path -split ';') -notcontains $dossier) { $env:Path = "$env:Path;$dossier" }
}

# ---------------------------------------------------------------- 1. winget
Write-Etape 'Composants installés par winget'
if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw "winget est introuvable. Installez « Programme d'installation d'application » (App Installer) depuis le Microsoft Store, puis relancez."
}
foreach ($w in $ref.winget) {
    if ($w.optionnel -and -not $AvecSSMS) { Write-Info "$($w.nom) : ignoré (optionnel ; ajoutez -AvecSSMS)"; continue }
    Write-Info "$($w.nom) $($w.version)"
    & winget install --id $w.id -e --version $w.version --silent `
        --accept-package-agreements --accept-source-agreements --disable-interactivity
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "winget a renvoyé le code $LASTEXITCODE pour $($w.id) (cela peut signifier « déjà installé »). Le contrôle final tranchera."
    }
}

# ---------------------------------------------------------------- 2. PHP
$dossierPhp = $ref.php.dossier
$phpExe = Join-Path $dossierPhp 'php.exe'
Write-Etape "PHP $($ref.php.version) NTS x64 dans $dossierPhp"
if (Test-EmpreinteFichier $phpExe $ref.php.sha256_php_exe) {
    Write-Info 'Déjà installé et identique à la référence.'
} else {
    if (Test-Path $phpExe) {
        throw "Un PHP différent existe déjà dans $dossierPhp. Renommez ce dossier (ex. $dossierPhp.ancien) puis relancez le script."
    }
    $zip = Get-Telechargement $ref.php.url 'php.zip'
    Expand-Archive -Path $zip -DestinationPath $dossierPhp -Force
    Test-Empreinte $phpExe $ref.php.sha256_php_exe
}

$iniCible = Join-Path $dossierPhp 'php.ini'
$iniRef = Join-Path $ici 'php.ini'
if ((Test-Path $iniCible) -and ((Get-FileHash $iniCible).Hash -ne (Get-FileHash $iniRef).Hash)) {
    $sauvegarde = "$iniCible.sauvegarde-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
    Copy-Item $iniCible $sauvegarde
    Write-Info "php.ini existant sauvegardé : $sauvegarde"
}
Copy-Item $iniRef $iniCible -Force
Write-Info 'php.ini de référence en place.'
Add-CheminSysteme $dossierPhp

# ---------------------------------------------------------------- 3. Pilotes PHP SQL Server
Write-Etape "Pilotes PHP pour SQL Server $($ref.pilotes_sqlsrv.version)"
$dossierExt = Join-Path $dossierPhp 'ext'
$aInstaller = @($ref.pilotes_sqlsrv.fichiers.PSObject.Properties |
                Where-Object { -not (Test-EmpreinteFichier (Join-Path $dossierExt $_.Name) $_.Value) })
if ($aInstaller.Count -eq 0) {
    Write-Info 'Déjà installés et identiques à la référence.'
} else {
    $zip = Get-Telechargement $ref.pilotes_sqlsrv.url 'msphpsql.zip'
    $extrait = Join-Path $temp 'msphpsql'
    Expand-Archive -Path $zip -DestinationPath $extrait -Force
    foreach ($p in $aInstaller) {
        $source = Get-ChildItem $extrait -Recurse -Filter $p.Name | Select-Object -First 1
        if (-not $source) { throw "Le fichier $($p.Name) est absent de l'archive téléchargée." }
        Test-Empreinte $source.FullName $p.Value
        Copy-Item $source.FullName (Join-Path $dossierExt $p.Name) -Force
    }
}

# ---------------------------------------------------------------- 4. Composer
$dossierComposer = $ref.composer.dossier
Write-Etape "Composer $($ref.composer.version) dans $dossierComposer"
New-Item -ItemType Directory -Force -Path $dossierComposer | Out-Null
$phar = Join-Path $dossierComposer 'composer.phar'
if (Test-EmpreinteFichier $phar $ref.composer.sha256) {
    Write-Info 'Déjà installé et identique à la référence.'
} else {
    $f = Get-Telechargement $ref.composer.url 'composer.phar'
    Test-Empreinte $f $ref.composer.sha256
    Copy-Item $f $phar -Force
}
# Lanceur identique à celui du poste de référence
$bat = "@echo OFF`r`n:: in case DelayedExpansion is on and a path contains ! `r`nsetlocal DISABLEDELAYEDEXPANSION`r`nphp `"%~dp0composer.phar`" %*`r`n"
[IO.File]::WriteAllText((Join-Path $dossierComposer 'composer.bat'), $bat, [Text.Encoding]::ASCII)
Add-CheminSysteme $dossierComposer

# ---------------------------------------------------------------- 5. Symfony CLI
$dossierSymfony = $ref.symfony_cli.dossier
Write-Etape "Symfony CLI $($ref.symfony_cli.version)"
$versionSymfony = $null
if (Get-Command symfony -ErrorAction SilentlyContinue) {
    $sortie = (& symfony -V 2>&1 | Out-String) -replace "\x1b\[[0-9;]*m", ''
    if ($sortie -match 'CLI version v?(\d+\.\d+\.\d+)') { $versionSymfony = $Matches[1] }
}
if ($versionSymfony -eq $ref.symfony_cli.version) {
    Write-Info 'Déjà installée dans la bonne version.'
} else {
    $zip = Get-Telechargement $ref.symfony_cli.url 'symfony-cli.zip'
    Expand-Archive -Path $zip -DestinationPath $dossierSymfony -Force
    Add-CheminSysteme $dossierSymfony
}

# ---------------------------------------------------------------- 6. Node.js (optionnel)
if ($AvecNode) {
    Write-Etape "Node.js $($ref.node.version)"
    $msi = Get-Telechargement $ref.node.url 'node.msi'
    $p = Start-Process msiexec.exe -ArgumentList "/i `"$msi`" /qn /norestart" -Wait -PassThru
    if ($p.ExitCode -notin 0, 3010) { throw "Échec de l'installation de Node.js (code $($p.ExitCode))." }
    Write-Info 'Installé.'
}

# ---------------------------------------------------------------- 7. SQL Server : rappel
Write-Etape 'SQL Server 2025 : installation guidée (non automatisée)'
Write-Info "Suivez le Guide 00, section 9 : édition Developer, instance par défaut $($ref.sqlserver.instance),"
Write-Info "classement $($ref.sqlserver.collation), mode d'authentification mixte."
Write-Info "Puis appliquez la mise à jour $($ref.sqlserver.mise_a_jour) pour atteindre la version $($ref.sqlserver.version)."

# ---------------------------------------------------------------- 8. Contrôle final
Write-Etape 'Contrôle final du poste'
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
& (Join-Path $ici 'verifier-poste.ps1')
Write-Host ''
Write-Host 'Fermez puis rouvrez le terminal pour que le nouveau PATH soit pris en compte partout.' -ForegroundColor Yellow
