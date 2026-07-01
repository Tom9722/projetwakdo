// tests sur la logique des etats d'une vague
// usage : npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';

const ETATS = ['captee', 'chauffe', 'criee', 'quittee'];

function valide(vers) { return ETATS.includes(vers); }
function ferme(vers)  { return vers === 'quittee'; }

test('les 4 etats sont reconnus', () => {
    for (const e of ETATS) assert.equal(valide(e), true);
});

test('un etat inconnu est rejete', () => {
    assert.equal(valide('autre'), false);
    assert.equal(valide(''), false);
    assert.equal(valide(null), false);
});

test('seul quittee cloture la vague', () => {
    assert.equal(ferme('quittee'), true);
    assert.equal(ferme('captee'), false);
    assert.equal(ferme('chauffe'), false);
    assert.equal(ferme('criee'), false);
});

test('etats dans le bon ordre', () => {
    assert.equal(ETATS[0], 'captee');
    assert.equal(ETATS[ETATS.length - 1], 'quittee');
});
