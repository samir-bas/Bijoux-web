import { Controller } from '@hotwired/stimulus';

/* Pendant l'envoi : bouton désactivé (pas de double clic) et petite roue qui tourne. */
export default class extends Controller {
    static targets = ['button', 'label', 'spinner', 'arrow'];

    start() {
        this.buttonTarget.disabled = true;
        this.labelTarget.textContent = 'Connexion…';
        this.spinnerTarget.classList.remove('hidden');
        this.arrowTarget.classList.add('hidden');
    }
}
