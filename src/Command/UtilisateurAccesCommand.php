<?php

namespace App\Command;

use App\Repository\UtilisateurRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

#[AsCommand(name: 'app:utilisateur:acces', description: 'Donne un accès web (e-mail et mot de passe) à un utilisateur existant')]
final class UtilisateurAccesCommand
{
    private const LONGUEUR_MIN = 10;

    public function __construct(
        private readonly UtilisateurRepository $utilisateurs,
        private readonly UserPasswordHasherInterface $hasher,
        private readonly EntityManagerInterface $em,
    ) {
    }

    public function __invoke(SymfonyStyle $io): int
    {
        $lignes = [];
        foreach ($this->utilisateurs->findBy([], ['nom' => 'ASC']) as $u) {
            $lignes[] = [$u->getId(), $u->getNom(), $u->getEmail() ?? ''];
        }
        $io->table(['N°', 'Nom', 'E-mail web'], $lignes);

        $id = (int) $io->ask('N° de l\'utilisateur');
        $utilisateur = $this->utilisateurs->find($id);
        if (null === $utilisateur) {
            $io->error('Aucun utilisateur avec ce numéro.');

            return Command::FAILURE;
        }

        $email = mb_strtolower(trim((string) $io->ask('Adresse e-mail')));
        if (!filter_var($email, \FILTER_VALIDATE_EMAIL) || \strlen($email) > 180) {
            $io->error('Adresse e-mail invalide.');

            return Command::FAILURE;
        }
        $autre = $this->utilisateurs->findOneBy(['email' => $email]);
        if (null !== $autre && $autre->getId() !== $utilisateur->getId()) {
            $io->error(\sprintf('Cette adresse est déjà utilisée par %s.', $autre->getNom()));

            return Command::FAILURE;
        }

        $motDePasse = (string) $io->askHidden(\sprintf('Mot de passe (%d caractères au moins, saisie masquée)', self::LONGUEUR_MIN));
        if (mb_strlen($motDePasse) < self::LONGUEUR_MIN) {
            $io->error('Mot de passe trop court.');

            return Command::FAILURE;
        }
        if ($motDePasse !== (string) $io->askHidden('Confirmez le mot de passe')) {
            $io->error('Les deux saisies sont différentes.');

            return Command::FAILURE;
        }

        $utilisateur->setEmail($email)->setPassword($this->hasher->hashPassword($utilisateur, $motDePasse));
        $this->em->flush();

        $io->success(\sprintf('Accès web enregistré pour %s.', $utilisateur->getNom()));

        return Command::SUCCESS;
    }
}
