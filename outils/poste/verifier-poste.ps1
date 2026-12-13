#Requires -Version 5.1
<#
.SYNOPSIS
    Compare ce poste à la référence outils/poste/versions.json.

.DESCRIPTION
    Script en LECTURE SEULE : il ne modifie rien.
    Il contrôle les versions, les empreintes SHA-256 des fichiers clés,
    la configuration de PHP et celle de SQL Server.
    Code de sortie : 0 si le poste est conforme, 1 s'il existe au moins un écart.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File outils\poste\verifier-poste.ps1
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$ici = $PSScriptRoot
$ref = Get-Content (Join-Path $ici 'versions.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$resultats = New-Object System.Collections.Generic.List[object]

# ---------------------------------------------------------------- utilitaires
function Add-Resultat([string]$composant, $attendu, $trouve, [bool]$ok, [bool]$optionnel = $false) {
    $statut = if ($ok) { 'OK' } elseif ($optionnel) { 'INFO' } else { 'ECART' }
    if ($null -eq $trouve -or "$trouve" -eq '') { $trouve = '(absent)' }
    $resultats.Add([pscustomobject]@{ Statut = $statut; Composant = $composant; Attendu = "$attendu"; Trouve = "$trouve" })
}

function Get-Chemin([string]$nom) {
    $c = Get-Command $nom -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($c) { $c.Source } else { $null }
}

# Lance un programme et extrait un numéro de version de sa sortie.
function Get-VersionProgramme([string]$exe, [string[]]$arguments, [string]$motif) {
    if (-not (Get-Chemin $exe)) { return $null }
    $ancien = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { $sortie = (& $exe @arguments 2>&1 | Out-String) } finally { $ErrorActionPreference = $ancien }
    $sortie = $sortie -replace "\x1b\[[0-9;]*m", ''   # retire les codes couleur
    if ($sortie -match $motif) { $Matches[1] } else { $null }
}

# Version d'un logiciel d'après la liste « Applications installées » de Windows.
function Get-VersionInstallee([string]$motif) {
    $cles = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*',
            'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
    $app = Get-ItemProperty $cles -ErrorAction SilentlyContinue |
           Where-Object { $_.DisplayName -match $motif } | Select-Object -First 1
    if ($app) { $app.DisplayVersion } else { $null }
}

function Get-Empreinte([string]$fichier) {
    if (Test-Path $fichier) { (Get-FileHash $fichier -Algorithm SHA256).Hash } else { $null }
}

function Get-TexteNormalise([string]$fichier) {
    ((Get-Content $fichier -Raw -Encoding UTF8) -replace "`r`n", "`n").TrimEnd()
}

# ---------------------------------------------------------------- PHP
$phpAttendu = Join-Path $ref.php.dossier 'php.exe'
$phpTrouve = Get-Chemin 'php'
Add-Resultat 'PHP : exécutable utilisé' $phpAttendu $phpTrouve ($phpTrouve -and ($phpTrouve -ieq $phpAttendu))
Add-Resultat 'PHP : empreinte de php.exe' 'identique à la référence' $(if (Get-Empreinte $phpAttendu) { if ((Get-Empreinte $phpAttendu) -eq $ref.php.sha256_php_exe) { 'identique' } else { 'différente' } }) ((Get-Empreinte $phpAttendu) -eq $ref.php.sha256_php_exe)

$infos = $null
if ($phpTrouve) {
    # Un petit script PHP collecte les informations côté PHP, dont la connexion à SQL Server
    # par pdo_sqlsrv, exactement comme le fera l'application.
    $script = Join-Path $env:TEMP 'bijoux-verifier-poste.php'
    $code = @'
<?php
$r = [
    'version' => PHP_VERSION, 'zts' => PHP_ZTS, 'ini' => php_ini_loaded_file(),
    'ext' => array_map('strtolower', get_loaded_extensions()),
    'sqlsrv' => phpversion('sqlsrv'), 'pdo_sqlsrv' => phpversion('pdo_sqlsrv'),
    'sql' => null, 'sql_erreur' => null,
];
try {
    $pdo = new PDO('sqlsrv:Server=localhost;TrustServerCertificate=1;LoginTimeout=5');
    $r['sql'] = $pdo->query("SELECT CAST(SERVERPROPERTY('ProductVersion') AS nvarchar(50)) AS version,
        CAST(SERVERPROPERTY('Edition') AS nvarchar(128)) AS edition,
        CAST(ISNULL(SERVERPROPERTY('InstanceName'), 'MSSQLSERVER') AS nvarchar(128)) AS instance,
        CAST(SERVERPROPERTY('Collation') AS nvarchar(128)) AS collation,
        CAST(SERVERPROPERTY('IsIntegratedSecurityOnly') AS int) AS integre")->fetch(PDO::FETCH_ASSOC);
} catch (Throwable $e) {
    $r['sql_erreur'] = $e->getMessage();
}
echo json_encode($r, JSON_INVALID_UTF8_SUBSTITUTE);
'@
    Set-Content -Path $script -Value $code -Encoding Ascii
    $ancien = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    try { $json = (& $phpTrouve $script 2>$null | Out-String) } finally { $ErrorActionPreference = $ancien }
    Remove-Item $script -ErrorAction SilentlyContinue
    try { $infos = $json | ConvertFrom-Json } catch { $infos = $null }
}

if ($infos) {
    Add-Resultat 'PHP : version' $ref.php.version $infos.version ($infos.version -eq $ref.php.version)
    $variante = if ($infos.zts) { 'TS' } else { 'NTS' }
    Add-Resultat 'PHP : variante' 'NTS' $variante (-not $infos.zts)

    $iniAttendu = Join-Path $ref.php.dossier 'php.ini'
    Add-Resultat 'PHP : php.ini chargé' $iniAttendu $infos.ini ($infos.ini -ieq $iniAttendu)
    $iniRef = Join-Path $ici 'php.ini'
    $iniIdentique = (Test-Path $iniAttendu) -and ((Get-TexteNormalise $iniAttendu) -eq (Get-TexteNormalise $iniRef))
    Add-Resultat 'PHP : contenu de php.ini' 'identique à outils\poste\php.ini' $(if ($iniIdentique) { 'identique' } else { 'différent' }) $iniIdentique

    $manquantes = @($ref.php.extensions_requises | Where-Object { $infos.ext -notcontains $_ })
    Add-Resultat 'PHP : extensions requises' "$($ref.php.extensions_requises.Count) chargées" $(if ($manquantes.Count) { 'manquantes : ' + ($manquantes -join ', ') } else { 'toutes chargées' }) ($manquantes.Count -eq 0)

    foreach ($e in 'sqlsrv', 'pdo_sqlsrv') {
        $v = "$($infos.$e)" -replace '\+.*$', ''
        Add-Resultat "Pilote PHP : $e" $ref.pilotes_sqlsrv.version $v ($v -eq $ref.pilotes_sqlsrv.version)
    }
} else {
    Add-Resultat 'PHP : exécution' 'PHP opérationnel' 'PHP introuvable ou en erreur' $false
}

foreach ($p in $ref.pilotes_sqlsrv.fichiers.PSObject.Properties) {
    $h = Get-Empreinte (Join-Path (Join-Path $ref.php.dossier 'ext') $p.Name)
    Add-Resultat "Empreinte : $($p.Name)" 'identique à la référence' $(if ($h) { if ($h -eq $p.Value) { 'identique' } else { 'différente' } }) ($h -eq $p.Value)
}

# ---------------------------------------------------------------- Outils
$v = Get-VersionProgramme 'composer' @('--version', '--no-ansi') 'Composer version (\d+\.\d+\.\d+)'
Add-Resultat 'Composer' $ref.composer.version $v ($v -eq $ref.composer.version)
$h = Get-Empreinte (Join-Path $ref.composer.dossier 'composer.phar')
Add-Resultat 'Empreinte : composer.phar' 'identique à la référence' $(if ($h) { if ($h -eq $ref.composer.sha256) { 'identique' } else { 'différente' } }) ($h -eq $ref.composer.sha256)

$v = Get-VersionProgramme 'symfony' @('-V') 'CLI version v?(\d+\.\d+\.\d+)'
Add-Resultat 'Symfony CLI' $ref.symfony_cli.version $v ($v -eq $ref.symfony_cli.version)

foreach ($w in $ref.winget) {
    if ($w.id -eq 'Git.Git') {
        $v = Get-VersionProgramme 'git' @('--version') 'git version (\d+\.\d+\.\d+)'
    } else {
        $v = Get-VersionInstallee $w.registre
    }
    Add-Resultat $w.nom $w.version $v ($v -eq $w.version) ([bool]$w.optionnel)
}

$v = Get-VersionProgramme 'node' @('-v') 'v(\d+\.\d+\.\d+)'
Add-Resultat 'Node.js (optionnel)' $ref.node.version $v ($v -eq $ref.node.version) $true

# ---------------------------------------------------------------- SQL Server
$svc = Get-Service -Name $ref.sqlserver.instance -ErrorAction SilentlyContinue
Add-Resultat 'SQL Server : service' 'Running' $(if ($svc) { $svc.Status }) ($svc -and $svc.Status -eq 'Running')

if ($infos -and $infos.sql) {
    $s = $infos.sql
    Add-Resultat 'SQL Server : version' $ref.sqlserver.version $s.version ($s.version -eq $ref.sqlserver.version)
    Add-Resultat 'SQL Server : édition' $ref.sqlserver.edition $s.edition ($s.edition -eq $ref.sqlserver.edition)
    Add-Resultat 'SQL Server : instance' $ref.sqlserver.instance $s.instance ($s.instance -eq $ref.sqlserver.instance)
    Add-Resultat 'SQL Server : classement' $ref.sqlserver.collation $s.collation ($s.collation -eq $ref.sqlserver.collation)
    $mixte = ($s.integre -eq 0)
    Add-Resultat 'SQL Server : mode mixte' 'activé' $(if ($mixte) { 'activé' } else { 'Windows uniquement' }) ($mixte -eq [bool]$ref.sqlserver.mode_mixte)
} else {
    $err = if ($infos) { $infos.sql_erreur } else { 'PHP indisponible' }
    Add-Resultat 'SQL Server : connexion via pdo_sqlsrv' 'connexion réussie' $err $false
}

# ---------------------------------------------------------------- Exigences Symfony
if (Get-Chemin 'symfony') {
    $ancien = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    try { & symfony check:requirements *> $null; $code = $LASTEXITCODE } finally { $ErrorActionPreference = $ancien }
    Add-Resultat 'symfony check:requirements' 'OK' $(if ($code -eq 0) { 'OK' } else { "échec (code $code)" }) ($code -eq 0)
}

# ---------------------------------------------------------------- Rapport
Write-Host ''
Write-Host ('{0,-6} {1,-42} {2,-36} {3}' -f 'Statut', 'Composant', 'Attendu', 'Trouvé') -ForegroundColor White
Write-Host ('-' * 120)
foreach ($r in $resultats) {
    $couleur = switch ($r.Statut) { 'OK' { 'Green' } 'INFO' { 'DarkYellow' } default { 'Red' } }
    Write-Host ('{0,-6} {1,-42} {2,-36} {3}' -f $r.Statut, $r.Composant, $r.Attendu, $r.Trouve) -ForegroundColor $couleur
}
$nbEcarts = @($resultats | Where-Object Statut -eq 'ECART').Count
$nbInfos = @($resultats | Where-Object Statut -eq 'INFO').Count
Write-Host ('-' * 120)
if ($nbEcarts -eq 0) {
    Write-Host "POSTE CONFORME : $($resultats.Count) contrôles, 0 écart ($nbInfos élément(s) optionnel(s) absent(s) ou différent(s))." -ForegroundColor Green
    exit 0
} else {
    Write-Host "POSTE NON CONFORME : $nbEcarts écart(s) sur $($resultats.Count) contrôles." -ForegroundColor Red
    exit 1
}
