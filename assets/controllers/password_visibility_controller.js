import { Controller } from '@hotwired/stimulus';

/* Bouton « afficher / masquer le mot de passe ». */
export default class extends Controller {
    static targets = ['input', 'show', 'hide', 'button'];

    toggle() {
        const reveal = this.inputTarget.type === 'password';

        this.inputTarget.type = reveal ? 'text' : 'password';
        this.showTarget.classList.toggle('hidden', reveal);
        this.hideTarget.classList.toggle('hidden', !reveal);
        this.buttonTarget.setAttribute('aria-pressed', reveal);
        this.buttonTarget.setAttribute('aria-label', reveal ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
    }
}
