import assert from 'node:assert/strict';
import test from 'node:test';
import { invoiceErrorMessage } from '../../src/utils/scripts/index.ts';

test('la facturation affiche le message JSON renvoyé en erreur, même pour un téléchargement PDF', async () => {
  const response = { message: 'Aucun rendez-vous facturable avec un montant HT positif sur cette période.' };
  assert.equal(await invoiceErrorMessage({ isAxiosError: true, response: { data: new Blob([JSON.stringify(response)], { type: 'application/json' }) } }, 'Erreur'), response.message);
  assert.equal(await invoiceErrorMessage({ isAxiosError: true, response: { data: response } }, 'Erreur'), response.message);
  assert.equal(await invoiceErrorMessage({ isAxiosError: true, response: { data: new Blob(['non json']) } }, 'Erreur'), 'Erreur');
});
