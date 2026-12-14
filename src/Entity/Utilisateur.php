<?php

namespace App\Entity;

use App\Repository\UtilisateurRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\UserInterface;

/**
 * Table UTILISATEUR partagée avec l'application VFP.
 * Seules les colonnes utiles au web sont décrites ; le mot de passe VFP (MDP_UTILISATEUR) ne l'est pas.
 * Ne jamais générer de migration ni mettre à jour le schéma depuis cette entité.
 */
#[ORM\Entity(repositoryClass: UtilisateurRepository::class)]
#[ORM\Table(name: 'UTILISATEUR')]
class Utilisateur implements UserInterface, PasswordAuthenticatedUserInterface
{
    #[ORM\Id]
    #[ORM\GeneratedValue(strategy: 'IDENTITY')]
    #[ORM\Column(name: 'SEQ_UTILISATEUR', type: Types::INTEGER)]
    private ?int $id = null;

    #[ORM\Column(name: 'NOM_UTILISATEUR', length: 30)]
    private string $nom = '';

    #[ORM\Column(name: 'SEQ_NIVEAU', type: Types::INTEGER)]
    private int $niveau = 0;

    #[ORM\Column(name: 'EMAIL_UTILISATEUR', length: 180, nullable: true)]
    private ?string $email = null;

    #[ORM\Column(name: 'MDP_WEB_UTILISATEUR', length: 255, nullable: true)]
    private ?string $password = null;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getNom(): string
    {
        return trim($this->nom);
    }

    public function getNiveau(): int
    {
        return $this->niveau;
    }

    public function getEmail(): ?string
    {
        return $this->email;
    }

    public function setEmail(string $email): static
    {
        $this->email = mb_strtolower(trim($email));

        return $this;
    }

    public function getUserIdentifier(): string
    {
        return (string) $this->email;
    }

    public function getRoles(): array
    {
        // Les droits détaillés (NIVEAU, DROIT, MENU) seront ajoutés avec le menu.
        return ['ROLE_USER'];
    }

    public function getPassword(): ?string
    {
        return $this->password;
    }

    public function setPassword(string $hashedPassword): static
    {
        $this->password = $hashedPassword;

        return $this;
    }

    /** La session ne conserve qu'une empreinte du mot de passe haché. */
    public function __serialize(): array
    {
        $data = (array) $this;
        $data["\0".self::class."\0password"] = hash('crc32c', (string) $this->password);

        return $data;
    }

    #[\Deprecated]
    public function eraseCredentials(): void
    {
    }
}
