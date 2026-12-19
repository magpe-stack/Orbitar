'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const orbit = require('../orbit/architecture.js');

const allowed = ['neutro', 'feliz', 'gratidao', 'atencao'];
const intent = { role: 'user', text: 'Conte uma piada' };
const answer = { fala: 'Uma resposta espirituosa.', emocao: 'feliz', gesto: 'descontracao', documentacao: false };

function checkPrompt(prompt) {
  for (const phrase of [
    'humor natural, inteligente e contextual',
    'piadas originais',
    'sem repetir bordões',
    'Se o usuário pedir objetividade',
    'priorize a resposta útil e séria',
    'Distinga claramente ficção de fatos',
    'nunca ridicularize o usuário ou terceiros',
    'sem contexto autorizado',
    'Não se apresente como humano',
    'documentacao como true somente',
    'Responda exclusivamente em JSON'
  ]) assert.ok(prompt.toLowerCase().includes(phrase.toLowerCase()), phrase);
}

test('perfil preserva a personalidade, privacidade, seriedade e documentação', () => {
  checkPrompt(orbit.systemPrompt('Orbit', allowed));
  assert.deepEqual(orbit.documentationLinks.map(x => x.label),
    ['Manual Oficial do Orbitar', 'Perguntas Frequentes sobre o Orbitar']);
  assert.equal(orbit.documentationTopic('Como funciona a gamificação do Orbitar?'), true);
  assert.equal(orbit.documentationTopic('Conte uma piada'), false);
});

test('demonstração oferece exemplo de humor somente sob pedido explícito', async () => {
  for (const text of ['Conte uma piada', 'Orbit, me conte uma piada!', 'Me faça rir', 'Diga algo engraçado, por favor.']) {
    const got = await orbit.request({ provider: 'demo', allowed, messages: [{ role: 'user', text }] });
    assert.equal(got.emocao, 'feliz');
    assert.equal(got.gesto, 'descontracao');
    assert.equal(got.documentacao, false);
    assert.match(got.fala, /Demonstração/);
  }
  for (const text of ['Não conte uma piada', 'Preciso de ajuda séria, não me faça rir', 'Como usar a gamificação do Orbitar?']) {
    const got = await orbit.request({ provider: 'demo', allowed, messages: [{ role: 'user', text }] });
    assert.notEqual(got.gesto, 'descontracao');
  }
  assert.equal((await orbit.request({ allowed, messages: [{ role: 'user', text: 'Olá' }] })).gesto, 'saudacao');
  assert.equal((await orbit.request({ allowed, messages: [{ role: 'user', text: 'Obrigado' }] })).gesto, 'aprovacao');
});

for (const provider of ['gemini', 'groq', 'openrouter', 'openai', 'anthropic', 'custom']) {
  test(provider + ' recebe o perfil de humor sem mudar o protocolo de resposta', async () => {
    const oldFetch = global.fetch;
    try {
      global.fetch = async (_url, options) => {
        const body = JSON.parse(options.body);
        const prompt = provider === 'gemini' ? body.systemInstruction.parts[0].text
          : provider === 'anthropic' ? body.system : body.messages[0].content;
        checkPrompt(prompt);
        const serialized = JSON.stringify(answer);
        return { ok: true, json: async () => provider === 'gemini'
          ? { candidates: [{ content: { parts: [{ text: serialized }] } }] }
          : provider === 'anthropic' ? { content: [{ type: 'text', text: serialized }] }
          : { choices: [{ message: { content: serialized } }] } };
      };
      assert.deepEqual(await orbit.request({
        provider, model: 'test-model', apiKey: 'fake-test', endpoint: 'https://example.com/v1/chat/completions',
        allowed, messages: [intent]
      }), answer);
    } finally { global.fetch = oldFetch; }
  });
}

test('IA local recebe o mesmo perfil e encerra a sessão como antes', async () => {
  const previous = global.LanguageModel;
  let destroyed = false;
  try {
    global.LanguageModel = {
      availability: async () => 'available',
      create: async () => ({
        prompt: async prompt => { checkPrompt(prompt); assert.match(prompt, /Conte uma piada/); return JSON.stringify(answer); },
        destroy() { destroyed = true; }
      })
    };
    assert.deepEqual(await orbit.request({ provider: 'local', allowed, messages: [intent] }), answer);
    assert.ok(destroyed);
  } finally {
    if (previous === undefined) delete global.LanguageModel;
    else global.LanguageModel = previous;
  }
});
