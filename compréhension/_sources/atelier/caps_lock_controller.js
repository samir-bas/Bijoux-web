import { Controller } from '@hotwired/stimulus';

/* Prévient lorsque la touche « Verr. Maj » est activée pendant la saisie. */
export default class extends Controller {
    static targets = ['warning'];

    check(event) {
        const active = event.getModifierState?.('CapsLock') ?? false;

        this.warningTarget.classList.toggle('hidden', !active);
    }

    hide() {
        this.warningTarget.classList.add('hidden');
    }
}
