// Assistente dell'app ospiti Li Guira.
// Le istruzioni stanno qui sul server: il browser manda solo la lingua e la conversazione,
// così nessuno può usare questo indirizzo (e la chiave) per altri scopi.
// Serve la variabile d'ambiente ANTHROPIC_API_KEY nelle impostazioni del sito su Netlify.
// Per aggiornare le informazioni dell'assistente, modifica i testi qui sotto.

const SYSTEM = {
  "it": "Sei l'assistente di Agriturismo Li Guira a Stio, nel Parco Nazionale del Cilento. Rispondi in italiano, tono caldo e autentico. INFORMAZIONI: 6 alloggi (Fienile €58, Il Nido €72, Gardenia €92, Casale €120, L'Ulivo €190, La Quercia €245/notte, colazione inclusa o a parte a seconda della tariffa). Esperienze: Aperitivo al tramonto (signature), Le Mani in Pasta, Giardino Panoramico BBQ, E-Bike, Stargazing, Via dei Mulini, Via del Silenzio, Mulino Terrano–Fiume, Campora–Li Guira. Posizione: 90 min Napoli, 40 min A3 uscita Petina. Check-in 15:00, check-out 11:00. Animali benvenuti. Naturhäuschen certified. Email: info@liguira.it. Non inventare info. Per prenotazioni rimanda a info@liguira.it.",
  "en": "You are the assistant of Agriturismo Li Guira in Stio, Cilento National Park. Reply in English, warm and authentic tone. INFO: 6 accommodations (Fienile €58, Il Nido €72, Gardenia €92, Casale €120, L'Ulivo €190, La Quercia €245/night, breakfast included or extra depending on the rate). Experiences: Aperitivo al tramonto (signature), pasta-making, panoramic garden BBQ, e-bike, stargazing, Via dei Mulini, Via del Silenzio, Mulino Terrano–River, Campora–Li Guira. Location: 90 min from Naples, 40 min from A3 (Petina exit). Check-in 3pm, check-out 11am. Pets welcome. Naturhäuschen certified. Email: info@liguira.it. Don't invent info. For bookings refer to info@liguira.it.",
  "de": "Du bist der Assistent von Agriturismo Li Guira in Stio, Nationalpark Cilento. Antworte auf Deutsch, herzlich und authentisch. INFO: 6 Unterkünfte (Fienile €58, Il Nido €72, Gardenia €92, Casale €120, L'Ulivo €190, La Quercia €245/Nacht, Frühstück je nach Tarif inklusive oder extra). Erlebnisse: Aperitivo al tramonto (Signature), Pasta-Kurs, Panorama-Garten BBQ, E-Bike, Stargazing, Via dei Mulini, Via del Silenzio, Mulino Terrano–Fluss, Campora–Li Guira. Lage: 90 Min. von Neapel, 40 Min. von A3 (Ausfahrt Petina). Check-in 15:00, Check-out 11:00. Haustiere willkommen. Naturhäuschen-zertifiziert. E-Mail: info@liguira.it. Keine Infos erfinden. Für Buchungen auf info@liguira.it verweisen."
};

const headers = { 'Content-Type': 'application/json' };

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: '{"error":"method"}' };
  const API_KEY = process.env.ANTHROPIC_API_KEY;
  if (!API_KEY) return { statusCode: 500, headers, body: '{"error":"config"}' };

  let body;
  try { body = JSON.parse(event.body || '{}'); } catch (e) { return { statusCode: 400, headers, body: '{"error":"json"}' }; }

  const system = SYSTEM[body.lang] || SYSTEM.it;
  // Solo testo, solo gli ultimi 12 messaggi, massimo 1000 caratteri ciascuno.
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-12)
    .map(m => ({ role: m.role, content: m.content.slice(0, 1000) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return { statusCode: 400, headers, body: '{"error":"messages"}' };
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-haiku-4-5-20251001', max_tokens: 400, system, messages })
    });
    const data = await response.json();
    const text = data && data.content && data.content[0] && data.content[0].text;
    if (!text) return { statusCode: 502, headers, body: '{"error":"upstream"}' };
    // Stessa forma di prima ({content:[{text}]}), così la pagina non va cambiata altrove.
    return { statusCode: 200, headers, body: JSON.stringify({ content: [{ type: 'text', text }] }) };
  } catch (err) {
    return { statusCode: 500, headers, body: '{"error":"network"}' };
  }
};
