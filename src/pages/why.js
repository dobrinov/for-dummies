// Защо сайтът се казва „stuff for dummies“: препратка към поредицата наръчници.
import { bigTitle } from '../components/header.js';
import { whyBox } from './home.js';
import { hashFor } from '../lib/state.js';

export default {
  id: 'why',
  bleed: true,
  docTitle: 'Защо „for dummies“?',
  render() {
    return `
    ${bigTitle({ question: 'Звучи обидно? Не е.', word: 'Защо', tail: '„for dummies“?' })}
    <section class="d-home-end">
      <div class="wrap-d">
        ${whyBox({ heading: 'h2' })}
        <div class="d-pills"><a class="d-pill" href="${hashFor('home')}">Към наръчниците</a><a class="d-pill is-light" href="${hashFor('spravochnik')}">Към справочника</a></div>
      </div>
    </section>`;
  },
};
