const TMDB_BASE = 'https://api.themoviedb.org/3';
export const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const TODAY_ISO = new Date().toISOString().split('T')[0];

// Mapowanie gatunków TMDB na Twoje kategorie
const GENRE_MAP = {
  80: 'Kryminał',
  18: 'Dramat',
  35: 'Komedia',
  99: 'Dokument',
  53: 'Thriller',
  878: 'Sci-Fi',
  10765: 'Sci-Fi',
  28: 'Akcja',
  10759: 'Akcja'
};

function mapGenre(genres = []) {
  for (const g of genres) {
    const id = typeof g === 'object' ? g.id : g;
    if (GENRE_MAP[id]) return GENRE_MAP[id];
  }
  return 'Inna';
}

// --- TMDB API ---
export async function searchTMDB(query) {
  const apiKey = import.meta.env.VITE_TMDB_API_KEY;
  if (!apiKey) throw new Error('Brak klucza VITE_TMDB_API_KEY w ustawieniach Vercel.');

  const url = `${TMDB_BASE}/search/multi?api_key=${apiKey}&language=pl-PL&query=${encodeURIComponent(query)}&include_adult=false`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Błąd TMDB (${res.status})`);
  const data = await res.json();

  return (data.results || [])
    .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
    .slice(0, 8)
    .map((item) => ({
      tmdbId: item.id,
      mediaType: item.media_type, // 'movie' | 'tv'
      title: item.title || item.name,
      originalTitle: item.original_title || item.original_name,
      releaseYear: (item.release_date || item.first_air_date || '').slice(0, 4),
      posterUrl: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : '',
      overview: item.overview || '',
      category: mapGenre(item.genre_ids),
      voteAverage: item.vote_average ? Number(item.vote_average.toFixed(1)) : 0
    }));
}

export async function getTMDBDetails(tmdbId, mediaType) {
  const apiKey = import.meta.env.VITE_TMDB_API_KEY;
  if (!apiKey) throw new Error('Brak klucza VITE_TMDB_API_KEY.');

  const detailsUrl = `${TMDB_BASE}/${mediaType}/${tmdbId}?api_key=${apiKey}&language=pl-PL&append_to_response=videos,watch/providers`;
  const res = await fetch(detailsUrl);
  if (!res.ok) throw new Error(`Błąd szczegółów TMDB (${res.status})`);
  const d = await res.json();

  // Zwiastun YouTube (najpierw PL, potem EN)
  let videos = d.videos?.results || [];
  if (videos.length === 0) {
    const vidRes = await fetch(`${TMDB_BASE}/${mediaType}/${tmdbId}/videos?api_key=${apiKey}&language=en-US`);
    if (vidRes.ok) {
      const vidData = await vidRes.json();
      videos = vidData.results || [];
    }
  }
  const trailer = videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') || videos.find((v) => v.site === 'YouTube');
  const trailerUrl = trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : '';

  // Wykrywanie platformy w Polsce (PL)
  const plProviders = d['watch/providers']?.results?.PL?.flatrate || [];
  let platform = 'Inna';
  const providerNames = plProviders.map((p) => p.provider_name.toLowerCase());
  if (providerNames.some((n) => n.includes('netflix'))) platform = 'Netflix';
  else if (providerNames.some((n) => n.includes('max') || n.includes('hbo'))) platform = 'HBO Max';
  else if (providerNames.some((n) => n.includes('canal'))) platform = 'CANAL+';
  else if (providerNames.some((n) => n.includes('amazon') || n.includes('prime'))) platform = 'Prime Video';
  else if (providerNames.some((n) => n.includes('disney'))) platform = 'Disney+';
  else if (providerNames.some((n) => n.includes('apple'))) platform = 'Apple TV+';

  const base = {
    tmdbId: d.id,
    title: d.title || d.name,
    platform,
    category: mapGenre(d.genres),
    posterUrl: d.poster_path ? `${TMDB_IMG}${d.poster_path}` : '',
    trailerUrl,
    notes: d.overview || '',
    releaseYear: (d.release_date || d.first_air_date || '').slice(0, 4)
  };

  if (mediaType === 'movie') {
    return {
      ...base,
      type: 'Film',
      duration: d.runtime || 120
    };
  }

  // Serial: pobieramy prawdziwe odcinki (max 10 sezonów na raz dla szybkości)
  const validSeasons = (d.seasons || []).filter((s) => s.season_number > 0).slice(0, 10);
  const episodes = [];

  for (const season of validSeasons) {
    try {
      const sRes = await fetch(`${TMDB_BASE}/tv/${tmdbId}/season/${season.season_number}?api_key=${apiKey}&language=pl-PL`);
      if (!sRes.ok) continue;
      const sData = await sRes.json();
      (sData.episodes || []).forEach((ep) => {
        episodes.push({
          id: `tmdb_${tmdbId}_s${ep.season_number}e${ep.episode_number}`,
          season: ep.season_number,
          number: ep.episode_number,
          title: ep.name || `Odcinek ${ep.episode_number}`,
          overview: ep.overview || '',
          releaseDate: ep.air_date || '',
          watched: false
        });
      });
    } catch (e) {
      console.warn(`Pominięto sezon ${season.season_number}`, e);
    }
  }

  return {
    ...base,
    type: 'Serial',
    episodeDuration: d.episode_run_time?.[0] || 45,
    episodes: episodes.length > 0 ? episodes : [{ id: `ep_${Date.now()}`, season: 1, number: 1, title: 'Odcinek 1', releaseDate: TODAY_ISO, watched: false }]
  };
}

// --- GEMINI AI: AUTO-DISCOVERY + SMART FALLBACK ---
let cachedGeminiModels = null;

async function getAvailableGeminiModels(apiKey) {
  if (cachedGeminiModels && cachedGeminiModels.length > 0) return cachedGeminiModels;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const valid = (data.models || [])
      .filter(
        (m) =>
          m.supportedGenerationMethods?.includes('generateContent') &&
          m.name.includes('gemini') &&
          !m.name.includes('embedding') &&
          !m.name.includes('tts') &&
          !m.name.includes('image') &&
          !m.name.includes('vision')
      )
      .map((m) => m.name.replace('models/', ''));

    valid.sort((a, b) => {
      const score = (name) => {
        let s = 0;
        if (name.includes('flash')) s += 100;
        if (name.includes('3.')) s += 50;
        else if (name.includes('2.5')) s += 40;
        else if (name.includes('2.0')) s += 30;
        else if (name.includes('1.5')) s += 20;
        if (name.includes('lite')) s -= 5;
        return s;
      };
      return score(b) - score(a);
    });

    if (valid.length > 0) {
      cachedGeminiModels = valid;
      return cachedGeminiModels;
    }
  } catch (err) {
    console.warn('Fallback listy modeli Gemini:', err);
  }
  return ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
}

async function callGeminiSmart(userPrompt, systemInstructionText) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) throw new Error('Brak klucza VITE_GEMINI_API_KEY.');

  const models = await getAvailableGeminiModels(apiKey);

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const payloads = [
      {
        contents: [{ parts: [{ text: userPrompt }] }],
        tools: [{ google_search: {} }],
        systemInstruction: { parts: [{ text: systemInstructionText }] }
      },
      {
        contents: [{ parts: [{ text: `${systemInstructionText}\n\n${userPrompt}` }] }]
      }
    ];

    for (const body of payloads) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        if (res.status === 404 || res.status === 429) break;
        if (!res.ok) continue;

        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';
        if (text) return text;
      } catch (e) {
        console.warn(`Błąd Gemini (${model}):`, e);
      }
    }
  }
  throw new Error('Żaden model Gemini nie odpowiedział poprawnie.');
}

export async function checkNewSeasonWithAI(title) {
  const systemInstruction = `Sprawdź aktualny status kontynuacji serialu "${title}" (dzisiejsza data: ${TODAY_ISO}). Zwróć WYŁĄCZNIE poprawny obiekt JSON:
{
  "hasUpdate": true lub false,
  "headline": "Krótki nagłówek po polsku",
  "details": "1-2 zdania wyjaśnienia po polsku",
  "releaseDate": "YYYY-MM-DD lub pusty string",
  "suggestedPlannerTitle": "${title} — premiera nowego sezonu"
}`;
  const rawText = await callGeminiSmart(`Sprawdź czy serial "${title}" ma nowy sezon albo kiedy będzie jego premiera.`, systemInstruction);
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Nie udało się odczytać odpowiedzi AI.');
  return JSON.parse(jsonMatch[0]);
}

export async function getAIRecommendations({ favorites, mood, maxMinutes, platform }) {
  const favText = favorites.length > 0 ? favorites.map((f) => `${f.title} (${f.rating}/10, ${f.category})`).join(', ') : 'brak ocenionych';
  const systemInstruction = `Jesteś doradcą filmowo-serialowym. Zaproponuj dokładnie 3 trafione tytuły (filmy lub seriale) dopasowane do gustu użytkownika i jego preferencji na dzisiejszy wieczór. Zwróć WYŁĄCZNIE poprawną tablicę JSON (bez markdown):
[
  {
    "title": "Tytuł",
    "type": "Serial" lub "Film",
    "platform": "Platforma (np. Netflix, HBO Max, CANAL+, Prime Video, Disney+, Apple TV+)",
    "duration": "np. 45 min/odc. lub 115 min",
    "reason": "1-2 zdania dlaczego to idealny wybór na dziś po polsku"
  }
]`;

  const prompt = `Ulubione tytuły użytkownika: ${favText}.
Preferencja / nastrój na dziś: "${mood || 'coś wciągającego'}".
Preferowana platforma: ${platform === 'Wszystkie' ? 'dowolna popularna w Polsce' : platform}.
Dostępny czas: ${maxMinutes ? `maksymalnie około ${maxMinutes} minut` : 'dowolny'}.`;

  const rawText = await callGeminiSmart(prompt, systemInstruction);
  const jsonMatch = rawText.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('Nie udało się odczytać rekomendacji AI.');
  return JSON.parse(jsonMatch[0]);
}