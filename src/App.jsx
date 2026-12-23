import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithCustomToken,
  signInAnonymously,
  signOut
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import {
  Film,
  Tv,
  LayoutDashboard,
  CalendarClock,
  Sparkles,
  Search,
  Plus,
  CheckCircle2,
  Circle,
  Clock,
  Star,
  Trash2,
  LogOut,
  ChevronDown,
  ChevronUp,
  Play,
  AlertCircle,
  Check,
  X,
  TrendingUp,
  Award,
  Filter,
  Loader2,
  CalendarPlus,
  Dices,
  Users,
  ThumbsUp,
  Clapperboard,
  RefreshCw,
  Heart,
  Download,
  ExternalLink,
  RotateCcw,
  Flame,
  Tag,
  Database,
  Upload,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

// --- KONFIGURACJA FIREBASE ---
const firebaseConfig = {
  apiKey: "AIzaSyBO4mwTaBsIA_aGuYJ3udD2fzcTq9ngLRM",
  authDomain: "watchtracker-4c8bc.firebaseapp.com",
  projectId: "watchtracker-4c8bc",
  storageBucket: "watchtracker-4c8bc.firebasestorage.app",
  messagingSenderId: "8300288794",
  appId: "1:8300288794:web:1f6c29a17c2404e2c6eaa3"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'watchtracker-ai';

// --- STAŁE ---
const PLATFORMS = [
  'Netflix',
  'HBO Max',
  'CANAL+',
  'Prime Video',
  'Disney+',
  'Apple TV+',
  'Vider',
  'Inna'
];

const CATEGORIES = [
  'Kryminał',
  'Dramat',
  'Komedia',
  'Dokument',
  'Thriller',
  'Sci-Fi',
  'Akcja',
  'Inna'
];

const STATUSES = ['Wszystkie', 'Ukończony', 'W trakcie', 'Do obejrzenia'];

const SUGGESTED_TAGS = [
  'Na weekend',
  'Krótkie odcinki',
  'Do obejrzenia razem',
  'Klasyk',
  'Priorytet',
  'Na wieczór'
];

const PIE_COLORS = [
  '#10b981',
  '#3b82f6',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#f97316',
  '#64748b'
];

const TODAY_ISO = new Date().toISOString().split('T')[0];

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const TMDB_PROFILE = 'https://image.tmdb.org/t/p/w185';
const TMDB_LOGO = 'https://image.tmdb.org/t/p/w92';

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

const CATEGORY_TO_TMDB_GENRE = {
  Kryminał: { movie: 80, tv: 80 },
  Dramat: { movie: 18, tv: 18 },
  Komedia: { movie: 35, tv: 35 },
  Dokument: { movie: 99, tv: 99 },
  Thriller: { movie: 53, tv: 9648 },
  'Sci-Fi': { movie: 878, tv: 10765 },
  Akcja: { movie: 28, tv: 10759 }
};

const COUNTRIES = [
  { code: 'Wszystkie', label: 'Dowolny kraj' },
  { code: 'PL', label: 'Polska' },
  { code: 'US', label: 'USA' },
  { code: 'GB', label: 'Wielka Brytania' },
  { code: 'ES', label: 'Hiszpania' },
  { code: 'FR', label: 'Francja' },
  { code: 'DE', label: 'Niemcy' },
  { code: 'KR', label: 'Korea Płd.' },
  { code: 'JP', label: 'Japonia' },
  { code: 'SE', label: 'Szwecja' },
  { code: 'DK', label: 'Dania' },
  { code: 'NO', label: 'Norwegia' },
  { code: 'IT', label: 'Włochy' }
];

const PLATFORM_TO_TMDB_PROVIDER = {
  Netflix: 8,
  'HBO Max': 1899,
  'Prime Video': 119,
  'Disney+': 337,
  'Apple TV+': 350,
  'CANAL+': 1911
};

const QUICK_PRESETS = [
  { label: '🇵🇱 Polski kryminał', type: 'Serial', category: 'Kryminał', country: 'PL', era: 'Wszystkie', platform: 'Wszystkie' },
  { label: '🔥 Nowości 2025–2026', type: 'Wszystkie', category: 'Wszystkie', country: 'Wszystkie', era: 'new', platform: 'Wszystkie' },
  { label: '🏆 Perełki 8.0+', type: 'Wszystkie', category: 'Wszystkie', country: 'Wszystkie', era: 'top', platform: 'Wszystkie' },
  { label: '😂 Lekka komedia', type: 'Film', category: 'Komedia', country: 'Wszystkie', era: 'recent', platform: 'Wszystkie' },
  { label: '🔪 Mroczny thriller', type: 'Film', category: 'Thriller', country: 'Wszystkie', era: 'Wszystkie', platform: 'Wszystkie' }
];

function mapGenre(genres = []) {
  for (const g of genres) {
    const id = typeof g === 'object' ? g.id : g;
    if (GENRE_MAP[id]) return GENRE_MAP[id];
  }
  return 'Inna';
}

// --- PRZYKŁADOWE DANE Z EXCELA ---
const SAMPLE_SERIES = [
  {
    title: 'Dexter: Zmartwychwstanie s2',
    platform: 'CANAL+',
    category: 'Kryminał',
    rating: 9,
    episodeDuration: 52,
    notes: 'Kontynuacja hitowej serii o Dexterze.',
    tags: ['Priorytet'],
    votes: [],
    episodes: [
      { id: 'ep1', season: 2, number: 1, title: 'Odcinek 1', releaseDate: '2026-11-10', watched: true },
      { id: 'ep2', season: 2, number: 2, title: 'Odcinek 2', releaseDate: '2026-11-17', watched: true },
      { id: 'ep3', season: 2, number: 3, title: 'Odcinek 3', releaseDate: '2026-11-24', watched: false },
      { id: 'ep4', season: 2, number: 4, title: 'Odcinek 4', releaseDate: '2027-01-15', watched: false }
    ]
  },
  {
    title: 'Wśród nocnej ciszy',
    platform: 'Netflix',
    category: 'Dokument',
    rating: 8,
    episodeDuration: 45,
    notes: 'Miniserial dokumentalny.',
    tags: ['Na weekend'],
    votes: [],
    episodes: [
      { id: 'ep1', season: 1, number: 1, title: 'Odcinek 1', releaseDate: '2025-12-01', watched: true },
      { id: 'ep2', season: 1, number: 2, title: 'Odcinek 2', releaseDate: '2025-12-01', watched: true },
      { id: 'ep3', season: 1, number: 3, title: 'Odcinek 3', releaseDate: '2025-12-01', watched: true }
    ]
  },
  {
    title: 'The Office PL S6',
    platform: 'CANAL+',
    category: 'Komedia',
    rating: 8,
    episodeDuration: 28,
    notes: 'Szósty sezon polskiej wersji biura.',
    tags: ['Krótkie odcinki'],
    votes: [],
    episodes: [
      { id: 'ep1', season: 6, number: 1, title: 'Powrót do biura', releaseDate: '2026-10-15', watched: true },
      { id: 'ep2', season: 6, number: 2, title: 'Audyt', releaseDate: '2026-10-22', watched: false },
      { id: 'ep3', season: 6, number: 3, title: 'Impreza firmowa', releaseDate: '2026-10-29', watched: false },
      { id: 'ep4', season: 6, number: 4, title: 'Finał sezonu', releaseDate: '2027-02-05', watched: false }
    ]
  },
  {
    title: 'Diagnoza',
    platform: 'HBO Max',
    category: 'Dramat',
    rating: 7,
    episodeDuration: 44,
    notes: 'Do obejrzenia w wolny weekend.',
    tags: ['Na weekend'],
    votes: [],
    episodes: [
      { id: 'ep1', season: 1, number: 1, title: 'Odcinek 1', releaseDate: '2024-05-01', watched: false },
      { id: 'ep2', season: 1, number: 2, title: 'Odcinek 2', releaseDate: '2024-05-08', watched: false },
      { id: 'ep3', season: 1, number: 3, title: 'Odcinek 3', releaseDate: '2024-05-15', watched: false }
    ]
  }
];

const SAMPLE_MOVIES = [
  {
    title: 'Zaginiona dziewczyna',
    platform: 'Prime Video',
    category: 'Thriller',
    releaseYear: '2014',
    duration: 149,
    rating: 9,
    watched: true,
    tags: ['Klasyk'],
    votes: [],
    notes: 'Świetny zwrot akcji.'
  }
];

const SAMPLE_PLANNER = [
  {
    title: 'Dexter: Zmartwychwstanie s2 — odc. 4',
    type: 'Serial',
    platform: 'CANAL+',
    releaseDate: '2027-01-15',
    note: 'Planowana premiera kolejnego odcinka',
    source: 'System'
  }
];

// --- FUNKCJE POMOCNICZE ---
function getSeriesStats(series) {
  const eps = Array.isArray(series.episodes) ? series.episodes : [];
  const total = eps.length;
  const watched = eps.filter((e) => e.watched).length;
  const progress = total > 0 ? Math.round((watched / total) * 100) : 0;
  let status = 'Do obejrzenia';
  if (total > 0 && watched === total) status = 'Ukończony';
  else if (watched > 0) status = 'W trakcie';

  const nextEpisode = eps.find((e) => !e.watched) || null;
  const durationPerEp = Number(series.episodeDuration) || 45;
  const watchedMinutes = watched * durationPerEp;
  const remainingMinutes = (total - watched) * durationPerEp;

  return { total, watched, progress, status, nextEpisode, watchedMinutes, remainingMinutes };
}

function formatHours(minutes) {
  const hrs = minutes / 60;
  return hrs < 10 ? hrs.toFixed(1) : Math.round(hrs).toString();
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(val) {
  const str = String(val ?? '').replace(/\r?\n/g, ' ');
  if (str.includes(';') || str.includes(',') || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function parseCsvLine(line, delimiter) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

// --- KALENDARZ: GOOGLE CALENDAR + PLIK .ICS ---
function getCalendarDates(isoDate) {
  const safe = /^\d{4}-\d{2}-\d{2}$/.test(isoDate || '') ? isoDate : TODAY_ISO;
  const [y, m, d] = safe.split('-').map(Number);
  const start = `${y}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`;
  const nextDay = new Date(Date.UTC(y, m - 1, d + 1));
  const end = `${nextDay.getUTCFullYear()}${String(nextDay.getUTCMonth() + 1).padStart(2, '0')}${String(
    nextDay.getUTCDate()
  ).padStart(2, '0')}`;
  return { start, end };
}

function buildGoogleCalendarUrl(item) {
  const { start, end } = getCalendarDates(item.releaseDate);
  const title = `Premiera: ${item.title}`;
  const details = `Platforma: ${item.platform || 'Inna'}${item.note ? `\n${item.note}` : ''}\nDodano z WatchTracker`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${start}/${end}`,
    details
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadICS(item) {
  const { start, end } = getCalendarDates(item.releaseDate);
  const escapeICS = (str = '') =>
    String(str).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WatchTracker//Premiery//PL',
    'BEGIN:VEVENT',
    `UID:wt-${Date.now()}-${Math.random().toString(36).slice(2)}@watchtracker`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${escapeICS(`Premiera: ${item.title}`)}`,
    `DESCRIPTION:${escapeICS(`Platforma: ${item.platform || 'Inna'}${item.note ? ` — ${item.note}` : ''}`)}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const slug = (item.title || 'premiera').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  triggerDownload(icsContent, `${slug || 'premiera'}.ics`, 'text/calendar;charset=utf-8');
}

// --- TMDB API (PLAKATY, ZWIASTUNY, ODCINKI, OBSADA, VOD PL, REKOMENDACJE, NOWE SEZONY) ---
async function searchTMDB(query) {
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
      mediaType: item.media_type,
      title: item.title || item.name,
      releaseYear: (item.release_date || item.first_air_date || '').slice(0, 4),
      posterUrl: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : '',
      overview: item.overview || '',
      category: mapGenre(item.genre_ids),
      voteAverage: item.vote_average ? Number(item.vote_average.toFixed(1)) : 0
    }));
}

async function getTMDBDetails(tmdbId, mediaType) {
  const apiKey = import.meta.env.VITE_TMDB_API_KEY;
  if (!apiKey) throw new Error('Brak klucza VITE_TMDB_API_KEY.');

  const res = await fetch(
    `${TMDB_BASE}/${mediaType}/${tmdbId}?api_key=${apiKey}&language=pl-PL&append_to_response=videos,watch/providers`
  );
  if (!res.ok) throw new Error(`Błąd szczegółów TMDB (${res.status})`);
  const d = await res.json();

  let videos = d.videos?.results || [];
  if (videos.length === 0) {
    const vidRes = await fetch(`${TMDB_BASE}/${mediaType}/${tmdbId}/videos?api_key=${apiKey}&language=en-US`);
    if (vidRes.ok) {
      const vidData = await vidRes.json();
      videos = vidData.results || [];
    }
  }
  const trailer =
    videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
    videos.find((v) => v.site === 'YouTube');
  const trailerUrl = trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : '';

  const plProviders = d['watch/providers']?.results?.PL?.flatrate || [];
  const providerNames = plProviders.map((p) => p.provider_name.toLowerCase());
  let platform = 'Inna';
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
    return { ...base, type: 'Film', duration: d.runtime || 120 };
  }

  const validSeasons = (d.seasons || []).filter((s) => s.season_number > 0).slice(0, 15);
  const episodes = [];
  for (const season of validSeasons) {
    try {
      const sRes = await fetch(
        `${TMDB_BASE}/tv/${tmdbId}/season/${season.season_number}?api_key=${apiKey}&language=pl-PL`
      );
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
    episodes:
      episodes.length > 0
        ? episodes
        : [{ id: `ep_${Date.now()}`, season: 1, number: 1, title: 'Odcinek 1', releaseDate: TODAY_ISO, watched: false }]
  };
}

// Pełna karta tytułu: obsada (/credits) + gdzie obejrzeć / wypożyczyć w Polsce (/watch/providers)
async function getTMDBRichCard(item, mediaType) {
  const apiKey = import.meta.env.VITE_TMDB_API_KEY;
  if (!apiKey) throw new Error('Brak klucza VITE_TMDB_API_KEY.');

  let tmdbId = item.tmdbId;
  if (!tmdbId) {
    const cleanTitle = item.title.replace(/\s+s\d+$/i, '').trim();
    const found = await searchTMDB(cleanTitle);
    const match = found.find((r) => r.mediaType === mediaType) || found[0];
    if (!match) throw new Error('Nie znaleziono szczegółów tego tytułu w bazie TMDB.');
    tmdbId = match.tmdbId;
  }

  const res = await fetch(
    `${TMDB_BASE}/${mediaType}/${tmdbId}?api_key=${apiKey}&language=pl-PL&append_to_response=credits,watch/providers,videos`
  );
  if (!res.ok) throw new Error(`Błąd TMDB (${res.status})`);
  const d = await res.json();

  let videos = d.videos?.results || [];
  if (videos.length === 0) {
    const vidRes = await fetch(`${TMDB_BASE}/${mediaType}/${tmdbId}/videos?api_key=${apiKey}&language=en-US`);
    if (vidRes.ok) {
      const vidData = await vidRes.json();
      videos = vidData.results || [];
    }
  }
  const trailer =
    videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
    videos.find((v) => v.site === 'YouTube');
  const trailerUrl = trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : item.trailerUrl || '';

  const cast = (d.credits?.cast || []).slice(0, 8).map((actor) => ({
    id: actor.id,
    name: actor.name,
    character: actor.character || '',
    profileUrl: actor.profile_path ? `${TMDB_PROFILE}${actor.profile_path}` : ''
  }));

  const plWatch = d['watch/providers']?.results?.PL || {};
  const mapProviders = (arr = []) =>
    arr.map((p) => ({
      id: p.provider_id,
      name: p.provider_name,
      logoUrl: p.logo_path ? `${TMDB_LOGO}${p.logo_path}` : ''
    }));

  return {
    tmdbId,
    title: d.title || d.name || item.title,
    tagline: d.tagline || '',
    overview: d.overview || item.notes || 'Brak opisu po polsku.',
    posterUrl: d.poster_path ? `${TMDB_IMG}${d.poster_path}` : item.posterUrl || '',
    releaseYear: (d.release_date || d.first_air_date || item.releaseYear || '').slice(0, 4),
    voteAverage: d.vote_average ? Number(d.vote_average.toFixed(1)) : 0,
    genres: (d.genres || []).map((g) => g.name),
    runtimeInfo:
      mediaType === 'movie'
        ? `${d.runtime || item.duration || 120} min`
        : `${d.number_of_seasons || 1} sezon(ów) • ${d.number_of_episodes || '?'} odc.`,
    trailerUrl,
    cast,
    providersPL: {
      flatrate: mapProviders(plWatch.flatrate),
      rent: mapProviders(plWatch.rent),
      buy: mapProviders(plWatch.buy),
      link: plWatch.link || ''
    }
  };
}

async function checkNewSeasonWithTMDB(series) {
  const apiKey = import.meta.env.VITE_TMDB_API_KEY;
  if (!apiKey) throw new Error('Brak klucza VITE_TMDB_API_KEY.');

  let tmdbId = series.tmdbId;
  if (!tmdbId) {
    const cleanTitle = series.title.replace(/\s+s\d+$/i, '').trim();
    const results = await searchTMDB(cleanTitle);
    const match = results.find((r) => r.mediaType === 'tv');
    if (!match) throw new Error('Nie znaleziono tego serialu w bazie TMDB.');
    tmdbId = match.tmdbId;
  }

  const res = await fetch(`${TMDB_BASE}/tv/${tmdbId}?api_key=${apiKey}&language=pl-PL`);
  if (!res.ok) throw new Error(`Błąd TMDB (${res.status})`);
  const d = await res.json();

  const statusMap = {
    'Returning Series': 'Serial jest kontynuowany (kolejne odcinki / sezon w drodze)',
    'In Production': 'Nowy sezon jest obecnie w produkcji',
    Planned: 'Zaplanowano kontynuację serialu',
    Ended: 'Serial został zakończony',
    Canceled: 'Serial został anulowany'
  };

  const nextEp = d.next_episode_to_air;
  const lastEp = d.last_episode_to_air;
  const hasUpdate = Boolean(nextEp) || ['Returning Series', 'In Production', 'Planned'].includes(d.status);

  let details = `Liczba sezonów w TMDB: ${d.number_of_seasons || 1}. `;
  if (nextEp) {
    details += `Najbliższy odcinek: S${nextEp.season_number}E${nextEp.episode_number} („${nextEp.name || 'Bez tytułu'}”).`;
  } else if (lastEp) {
    details += `Ostatni wyemitowany odcinek: S${lastEp.season_number}E${lastEp.episode_number} (${lastEp.air_date || 'brak daty'}).`;
  }

  return {
    tmdbId,
    hasUpdate,
    headline: statusMap[d.status] || `Status: ${d.status || 'Nieznany'}`,
    details,
    releaseDate: nextEp?.air_date || '',
    suggestedPlannerTitle: nextEp
      ? `${series.title} — S${nextEp.season_number}E${nextEp.episode_number}`
      : `${series.title} — nowy sezon`
  };
}

// --- GEMINI AI: INTELIGENTNY WYBÓR MODELU (MAX 3 PRÓBY PRZY 404, STOP PRZY 429) ---
let cachedGeminiModelList = null;

async function getTopGeminiFlashModels(apiKey) {
  if (cachedGeminiModelList && cachedGeminiModelList.length > 0) return cachedGeminiModelList;

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (res.ok) {
      const data = await res.json();
      const valid = (data.models || [])
        .filter(
          (m) =>
            m.supportedGenerationMethods?.includes('generateContent') &&
            m.name.includes('gemini') &&
            !m.name.includes('embedding') &&
            !m.name.includes('tts') &&
            !m.name.includes('image') &&
            !m.name.includes('vision') &&
            !m.name.includes('audio')
        )
        .map((m) => m.name.replace('models/', ''));

      valid.sort((a, b) => {
        const score = (name) => {
          let s = 0;
          if (name.includes('flash')) s += 100;
          if (name.includes('3.')) s += 50;
          else if (name.includes('2.5')) s += 40;
          else if (name.includes('2.0')) s += 30;
          if (name.includes('lite')) s -= 5;
          if (name.includes('preview') || name.includes('exp')) s -= 2;
          return s;
        };
        return score(b) - score(a);
      });

      console.log('Dostępne modele Gemini dla Twojego klucza:', valid);
      if (valid.length > 0) {
        cachedGeminiModelList = valid.slice(0, 3);
        return cachedGeminiModelList;
      }
    }
  } catch (e) {
    console.warn('Nie udało się pobrać listy modeli Gemini:', e);
  }

  return ['gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-2.0-flash'];
}

async function checkSeasonNewsWithAI(title) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Brak klucza VITE_GEMINI_API_KEY w ustawieniach Vercel.');
  }

  const models = await getTopGeminiFlashModels(apiKey);
  const prompt = `Sprawdź aktualne informacje i newsy w sieci o kontynuacji lub nowym sezonie serialu "${title}" (dzisiejsza data: ${TODAY_ISO}).
Zwróć WYŁĄCZNIE poprawny obiekt JSON bez żadnego dodatkowego tekstu ani znaczników markdown:
{
  "hasUpdate": true lub false,
  "headline": "Krótki nagłówek po polsku (np. Potwierdzony sezon 3 — zdjęcia w 2027 / Serial zakończony)",
  "details": "2-3 konkretne zdania z aktualnymi informacjami o produkcji, wywiadach lub planowanym oknie premiery po polsku",
  "releaseDate": "YYYY-MM-DD jeśli znana dokładna lub przybliżona przyszła data, w przeciwnym razie pusty string",
  "suggestedPlannerTitle": "${title} — premiera nowego sezonu"
}`;

  let lastError = 'Żaden z modeli Gemini nie odpowiedział poprawnie.';

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    let res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }]
      })
    });

    if (res.status === 400) {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });
    }

    if (res.status === 429) {
      throw new Error(`Wyczerpany darmowy limit zapytań Gemini API (429) dla ${model}. Spróbuj za minutę.`);
    }

    if (res.status === 404) {
      lastError = `Model ${model} zwrócił 404 (niedostępny).`;
      continue;
    }

    if (!res.ok) {
      lastError = `Błąd Gemini API (${res.status}) dla modelu ${model}.`;
      continue;
    }

    const data = await res.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || '';

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Nie udało się odczytać odpowiedzi JSON z Gemini AI.');
    const parsed = JSON.parse(jsonMatch[0]);

    cachedGeminiModelList = [model];
    return {
      ...parsed,
      checkedAt: TODAY_ISO,
      model
    };
  }

  throw new Error(lastError);
}

async function getTMDBRecommendations({
  seriesList,
  moviesList,
  recType,
  recCategory,
  recCountry,
  recPlatform,
  recEra,
  dismissedIds = [],
  page = 1
}) {
  const apiKey = import.meta.env.VITE_TMDB_API_KEY;
  if (!apiKey) throw new Error('Brak klucza VITE_TMDB_API_KEY w ustawieniach Vercel.');

  const existingTitles = new Set(
    [...seriesList, ...moviesList].map((x) => x.title.toLowerCase().trim())
  );
  const blockedIds = new Set(
    [...seriesList.map((x) => x.tmdbId), ...moviesList.map((x) => x.tmdbId), ...dismissedIds].filter(Boolean)
  );

  const hasCategory = recCategory && recCategory !== 'Wszystkie' && CATEGORY_TO_TMDB_GENRE[recCategory];
  const hasCountry = recCountry && recCountry !== 'Wszystkie';
  const hasPlatform = recPlatform && recPlatform !== 'Wszystkie' && PLATFORM_TO_TMDB_PROVIDER[recPlatform];
  const hasEra = recEra && recEra !== 'Wszystkie';

  if (hasCategory || hasCountry || hasPlatform || hasEra) {
    const types = recType === 'Serial' ? ['tv'] : recType === 'Film' ? ['movie'] : ['movie', 'tv'];
    const collected = [];
    const countryLabel = COUNTRIES.find((c) => c.code === recCountry)?.label || recCountry;

    const isSmallMarket = hasCountry && recCountry !== 'US';
    const minVotes = recEra === 'top' ? 300 : isSmallMarket ? 10 : 80;
    const minRating = recEra === 'top' ? 8.0 : isSmallMarket ? 6.0 : 6.8;
    const sortBy = recEra === 'top' ? 'vote_average.desc' : 'popularity.desc';

    for (const mediaType of types) {
      let url = `${TMDB_BASE}/discover/${mediaType}?api_key=${apiKey}&language=pl-PL&sort_by=${sortBy}&vote_average.gte=${minRating}&vote_count.gte=${minVotes}&page=${page}`;

      if (hasCategory) url += `&with_genres=${CATEGORY_TO_TMDB_GENRE[recCategory][mediaType]}`;
      if (hasCountry) url += `&with_origin_country=${recCountry}`;
      if (hasPlatform) url += `&watch_region=PL&with_watch_providers=${PLATFORM_TO_TMDB_PROVIDER[recPlatform]}`;

      const dateField = mediaType === 'tv' ? 'first_air_date' : 'primary_release_date';
      if (recEra === 'new') url += `&${dateField}.gte=2025-01-01`;
      else if (recEra === 'recent') url += `&${dateField}.gte=2021-01-01`;
      else if (recEra === 'classic') url += `&${dateField}.lte=2014-12-31`;

      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();

      (data.results || []).forEach((item) => {
        const title = item.title || item.name;
        if (!title || blockedIds.has(item.id) || existingTitles.has(title.toLowerCase())) return;
        const reasonParts = [];
        if (hasPlatform) reasonParts.push(recPlatform);
        if (hasCountry) reasonParts.push(countryLabel);
        if (hasCategory) reasonParts.push(recCategory);
        if (recEra === 'new') reasonParts.push('Nowość');
        if (recEra === 'top') reasonParts.push('Ocena 8.0+');

        collected.push({
          tmdbId: item.id,
          mediaType,
          type: mediaType === 'tv' ? 'Serial' : 'Film',
          title,
          releaseYear: (item.release_date || item.first_air_date || '').slice(0, 4),
          posterUrl: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : '',
          overview: item.overview || 'Popularna produkcja pasująca do wybranych filtrów.',
          voteAverage: item.vote_average ? Number(item.vote_average.toFixed(1)) : 0,
          reason: reasonParts.length > 0 ? `Dopasowane: ${reasonParts.join(' • ')}` : 'Polecane w TMDB'
        });
      });
    }

    return collected.sort(() => Math.random() - 0.5).slice(0, 6);
  }

  const libraryPool = [
    ...seriesList.map((s) => ({ ...s, mediaType: 'tv' })),
    ...moviesList.map((m) => ({ ...m, mediaType: 'movie' }))
  ].filter((item) => {
    if (recType === 'Serial') return item.mediaType === 'tv';
    if (recType === 'Film') return item.mediaType === 'movie';
    return true;
  });

  const seeds = [...libraryPool].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 4);
  const collectedMap = new Map();

  for (const seed of seeds) {
    let seedId = seed.tmdbId;
    if (!seedId) {
      const cleanTitle = seed.title.replace(/\s+s\d+$/i, '').trim();
      const found = await searchTMDB(cleanTitle);
      const match = found.find((f) => f.mediaType === seed.mediaType) || found[0];
      if (match) seedId = match.tmdbId;
    }
    if (!seedId) continue;

    let res = await fetch(`${TMDB_BASE}/${seed.mediaType}/${seedId}/recommendations?api_key=${apiKey}&language=pl-PL&page=${page}`);
    let data = res.ok ? await res.json() : { results: [] };
    if (!data.results || data.results.length === 0) {
      res = await fetch(`${TMDB_BASE}/${seed.mediaType}/${seedId}/similar?api_key=${apiKey}&language=pl-PL&page=${page}`);
      data = res.ok ? await res.json() : { results: [] };
    }

    (data.results || []).slice(0, 8).forEach((item) => {
      const title = item.title || item.name;
      const key = `${seed.mediaType}_${item.id}`;
      if (!title || blockedIds.has(item.id) || existingTitles.has(title.toLowerCase()) || collectedMap.has(key)) return;
      collectedMap.set(key, {
        tmdbId: item.id,
        mediaType: seed.mediaType,
        type: seed.mediaType === 'tv' ? 'Serial' : 'Film',
        title,
        releaseYear: (item.release_date || item.first_air_date || '').slice(0, 4),
        posterUrl: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : '',
        overview: item.overview || 'Brak opisu po polsku.',
        voteAverage: item.vote_average ? Number(item.vote_average.toFixed(1)) : 0,
        reason: `Podobne do: ${seed.title}`
      });
    });
  }

  if (collectedMap.size === 0) {
    const mediaPath = recType === 'Serial' ? 'tv' : recType === 'Film' ? 'movie' : 'all';
    const res = await fetch(`${TMDB_BASE}/trending/${mediaPath}/week?api_key=${apiKey}&language=pl-PL&page=${page}`);
    if (res.ok) {
      const data = await res.json();
      (data.results || [])
        .filter((i) => i.media_type === 'movie' || i.media_type === 'tv' || mediaPath !== 'all')
        .slice(0, 6)
        .forEach((item) => {
          const mType = item.media_type || mediaPath;
          const title = item.title || item.name;
          if (!title || blockedIds.has(item.id)) return;
          collectedMap.set(`${mType}_${item.id}`, {
            tmdbId: item.id,
            mediaType: mType,
            type: mType === 'tv' ? 'Serial' : 'Film',
            title,
            releaseYear: (item.release_date || item.first_air_date || '').slice(0, 4),
            posterUrl: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : '',
            overview: item.overview || 'Na czasie w tym tygodniu.',
            voteAverage: item.vote_average ? Number(item.vote_average.toFixed(1)) : 0,
            reason: 'Hit tygodnia w TMDB'
          });
        });
    }
  }

  return Array.from(collectedMap.values())
    .sort((a, b) => b.voteAverage - a.voteAverage)
    .slice(0, 6);
}

// --- KOMPONENT GŁÓWNY ---
export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Wspólny pokój (tryb dla dwóch osób)
  const [roomCode, setRoomCode] = useState(() => localStorage.getItem('wt_room_code') || '');
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [roomInput, setRoomInput] = useState('');

  const [activeTab, setActiveTab] = useState('dashboard');
  const [tonightSubTab, setTonightSubTab] = useState('recs'); // 'recs' | 'tinder' | 'random'
  const [seriesList, setSeriesList] = useState([]);
  const [moviesList, setMoviesList] = useState([]);
  const [plannerList, setPlannerList] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Filtry (w tym tagi / kolekcje)
  const [platformFilter, setPlatformFilter] = useState('Wszystkie');
  const [statusFilter, setStatusFilter] = useState('Wszystkie');
  const [tagFilter, setTagFilter] = useState('Wszystkie');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSeriesId, setExpandedSeriesId] = useState(null);

  // Modale i powiadomienia
  const [showTMDBModal, setShowTMDBModal] = useState(false);
  const [showManualSeriesModal, setShowManualSeriesModal] = useState(false);
  const [showManualMovieModal, setShowManualMovieModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Pełna karta tytułu (Obsada + gdzie obejrzeć/wypożyczyć + Tagi)
  const [titleCardState, setTitleCardState] = useState(null);
  const [customTagInput, setCustomTagInput] = useState('');
  const [inlineTagInputs, setInlineTagInputs] = useState({});

  // TMDB stany
  const [tmdbQuery, setTmdbQuery] = useState('');
  const [tmdbResults, setTmdbResults] = useState([]);
  const [tmdbLoading, setTmdbLoading] = useState(false);
  const [tmdbAddingId, setTmdbAddingId] = useState(null);
  const [tmdbError, setTmdbError] = useState('');

  // Synchronizacja odcinków z TMDB
  const [syncLoadingId, setSyncLoadingId] = useState(null);

  // Sprawdzanie nowego sezonu (Hybryda: TMDB + AI na żądanie z cache)
  const [seasonCheckLoadingId, setSeasonCheckLoadingId] = useState(null);
  const [seasonCheckResult, setSeasonCheckResult] = useState(null);
  const [aiNewsLoading, setAiNewsLoading] = useState(false);
  const [aiNewsError, setAiNewsError] = useState('');

  // Wieczór: Rekomendacje TMDB + losowanie + Tinder Match
  const [recType, setRecType] = useState('Wszystkie');
  const [recCategory, setRecCategory] = useState('Wszystkie');
  const [recCountry, setRecCountry] = useState('Wszystkie');
  const [recPlatform, setRecPlatform] = useState('Wszystkie');
  const [recEra, setRecEra] = useState('Wszystkie');
  const [recPage, setRecPage] = useState(1);
  const [dismissedRecs, setDismissedRecs] = useState([]);
  const [recLoading, setRecLoading] = useState(false);
  const [recResults, setRecResults] = useState([]);
  const [recError, setRecError] = useState('');
  const [randomPlatform, setRandomPlatform] = useState('Wszystkie');
  const [randomPick, setRandomPick] = useState(null);
  const [tinderMatchModal, setTinderMatchModal] = useState(null);
  const [tinderSwiping, setTinderSwiping] = useState(false);

  // Formularz ręczny serialu
  const [newSeries, setNewSeries] = useState({
    title: '',
    platform: 'Netflix',
    category: 'Kryminał',
    episodeDuration: 45,
    rating: 0,
    season: 1,
    episodeCount: 8,
    releaseDate: TODAY_ISO,
    notes: ''
  });

  // Formularz ręczny filmu
  const [newMovie, setNewMovie] = useState({
    title: '',
    platform: 'Netflix',
    category: 'Thriller',
    releaseYear: new Date().getFullYear().toString(),
    duration: 120,
    rating: 0,
    watched: false,
    notes: ''
  });

  // Formularz ręczny planera
  const [newPlanner, setNewPlanner] = useState({
    title: '',
    type: 'Serial',
    platform: 'Netflix',
    releaseDate: TODAY_ISO,
    note: ''
  });

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Ścieżka w Firestore (prywatna lub wspólny pokój)
  const getColRef = useCallback(
    (colName) => {
      if (roomCode) {
        return collection(db, 'artifacts', appId, 'rooms', roomCode.toUpperCase(), colName);
      }
      return collection(db, 'artifacts', appId, 'users', user.uid, colName);
    },
    [user, roomCode]
  );

  const getDocRef = useCallback(
    (colName, id) => {
      if (roomCode) {
        return doc(db, 'artifacts', appId, 'rooms', roomCode.toUpperCase(), colName, id);
      }
      return doc(db, 'artifacts', appId, 'users', user.uid, colName, id);
    },
    [user, roomCode]
  );

  // --- FIREBASE AUTH INIT ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        }
      } catch (e) {
        // Ignoruj jeśli użytkownik ma się zalogować samodzielnie
      } finally {
        setAuthLoading(false);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // --- FIRESTORE LISTENERS ---
  useEffect(() => {
    if (!user) {
      setSeriesList([]);
      setMoviesList([]);
      setPlannerList([]);
      return;
    }

    setDataLoading(true);
    const unsubSeries = onSnapshot(
      getColRef('series'),
      (snap) => {
        setSeriesList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setDataLoading(false);
      },
      (err) => {
        console.error(err);
        setDataLoading(false);
      }
    );

    const unsubMovies = onSnapshot(
      getColRef('movies'),
      (snap) => setMoviesList(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error(err)
    );

    const unsubPlanner = onSnapshot(
      getColRef('planner'),
      (snap) => setPlannerList(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error(err)
    );

    return () => {
      unsubSeries();
      unsubMovies();
      unsubPlanner();
    };
  }, [user, roomCode, getColRef]);

  // --- HANDLERY LOGOWANIA ---
  const handleGoogleLogin = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch {
      setAuthError('Logowanie Google nie powiodło się. Możesz użyć emaila lub trybu gościa.');
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch {
      setAuthError(
        authMode === 'login'
          ? 'Nieprawidłowy email lub hasło.'
          : 'Nie udało się utworzyć konta (hasło min. 6 znaków).'
      );
    }
  };

  const handleGuestLogin = async () => {
    setAuthError('');
    try {
      await signInAnonymously(auth);
    } catch {
      setAuthError('Nie udało się uruchomić sesji gościa.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  // --- WSPÓLNY POKÓJ ---
  const joinRoom = (e) => {
    e.preventDefault();
    const cleaned = roomInput.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleaned) return;
    setRoomCode(cleaned);
    localStorage.setItem('wt_room_code', cleaned);
    setShowRoomModal(false);
    setRoomInput('');
    showToast(`Połączono ze wspólnym pokojem: ${cleaned}`);
  };

  const leaveRoom = () => {
    setRoomCode('');
    localStorage.removeItem('wt_room_code');
    setShowRoomModal(false);
    showToast('Wrócono do Twojej prywatnej biblioteki.');
  };

  const toggleVote = async (colName, item) => {
    if (!user) return;
    const votes = Array.isArray(item.votes) ? item.votes : [];
    const hasVoted = votes.includes(user.uid);
    const updated = hasVoted ? votes.filter((v) => v !== user.uid) : [...votes, user.uid];
    await updateDoc(getDocRef(colName, item.id), { votes: updated });
  };

  // --- WŁASNE KOLEKCJE / TAGI ---
  const allUsedTags = useMemo(() => {
    const set = new Set();
    [...seriesList, ...moviesList].forEach((item) => {
      if (Array.isArray(item.tags)) {
        item.tags.forEach((t) => {
          if (t && t.trim()) set.add(t.trim());
        });
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pl'));
  }, [seriesList, moviesList]);

  const toggleTagOnItem = async (colName, item, rawTag) => {
    if (!user) return;
    const tag = rawTag.trim();
    if (!tag) return;
    const current = Array.isArray(item.tags) ? item.tags : [];
    const exists = current.includes(tag);
    const updated = exists ? current.filter((t) => t !== tag) : [...current, tag];
    await updateDoc(getDocRef(colName, item.id), { tags: updated });
    setTitleCardState((prev) =>
      prev && prev.item.id === item.id && prev.colName === colName
        ? { ...prev, item: { ...prev.item, tags: updated } }
        : prev
    );
  };

  const addCustomTagToItem = async (colName, item, rawTag) => {
    if (!user) return;
    const tag = rawTag.trim();
    if (!tag) return;
    const current = Array.isArray(item.tags) ? item.tags : [];
    if (current.includes(tag)) return;
    const updated = [...current, tag];
    await updateDoc(getDocRef(colName, item.id), { tags: updated });
    setTitleCardState((prev) =>
      prev && prev.item.id === item.id && prev.colName === colName
        ? { ...prev, item: { ...prev.item, tags: updated } }
        : prev
    );
    showToast(`Dodano tag „${tag}”`);
  };

  // --- PEŁNA KARTA TYTUŁU (OBSADA + GDZIE WYPOŻYCZYĆ W POLSCE) ---
  const openTitleCard = async (item, colName) => {
    const mediaType = colName === 'series' ? 'tv' : 'movie';
    setCustomTagInput('');
    setTitleCardState({
      item,
      colName,
      mediaType,
      loading: true,
      data: null,
      error: ''
    });

    try {
      const richData = await getTMDBRichCard(item, mediaType);
      setTitleCardState((prev) => (prev ? { ...prev, loading: false, data: richData } : null));
    } catch (err) {
      setTitleCardState((prev) =>
        prev ? { ...prev, loading: false, error: err.message || 'Nie udało się pobrać danych z TMDB.' } : null
      );
    }
  };

  // --- IMPORT / EKSPORT BIBLIOTEKI (JSON / CSV) ---
  const handleExportJSON = () => {
    const payload = {
      app: 'WatchTracker',
      exportedAt: new Date().toISOString(),
      series: seriesList.map(({ id, ...rest }) => rest),
      movies: moviesList.map(({ id, ...rest }) => rest),
      planner: plannerList.map(({ id, ...rest }) => rest)
    };
    triggerDownload(
      JSON.stringify(payload, null, 2),
      `watchtracker-backup-${TODAY_ISO}.json`,
      'application/json;charset=utf-8'
    );
    showToast('Pobrano pełną kopię zapasową (.json)!');
  };

  const handleExportCSV = () => {
    const headers = ['Typ', 'Tytuł', 'Platforma', 'Kategoria', 'Status', 'Ocena', 'Rok/Odcinki', 'Tagi', 'Uwagi'];
    const rows = [headers.map(escapeCsvCell).join(';')];

    seriesList.forEach((s) => {
      const st = getSeriesStats(s);
      rows.push(
        [
          'Serial',
          s.title,
          s.platform || 'Inna',
          s.category || 'Inna',
          st.status,
          s.rating || 0,
          `${st.watched}/${st.total} odc.`,
          (s.tags || []).join(', '),
          s.notes || ''
        ]
          .map(escapeCsvCell)
          .join(';')
      );
    });

    moviesList.forEach((m) => {
      rows.push(
        [
          'Film',
          m.title,
          m.platform || 'Inna',
          m.category || 'Inna',
          m.watched ? 'Ukończony' : 'Do obejrzenia',
          m.rating || 0,
          m.releaseYear || '',
          (m.tags || []).join(', '),
          m.notes || ''
        ]
          .map(escapeCsvCell)
          .join(';')
      );
    });

    triggerDownload('\uFEFF' + rows.join('\r\n'), `watchtracker-biblioteka-${TODAY_ISO}.csv`, 'text/csv;charset=utf-8');
    showToast('Wyeksportowano bibliotekę do pliku CSV (Excel)!');
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    setImportLoading(true);
    try {
      const text = (await file.text()).replace(/^\uFEFF/, '').trim();
      const existingSeriesTitles = new Set(seriesList.map((s) => s.title.toLowerCase().trim()));
      const existingMovieTitles = new Set(moviesList.map((m) => m.title.toLowerCase().trim()));
      let addedSeries = 0;
      let addedMovies = 0;
      let addedPlanner = 0;

      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text);
        const sArr = Array.isArray(parsed.series) ? parsed.series : [];
        const mArr = Array.isArray(parsed.movies) ? parsed.movies : [];
        const pArr = Array.isArray(parsed.planner) ? parsed.planner : [];

        for (const s of sArr) {
          if (!s.title || existingSeriesTitles.has(s.title.toLowerCase().trim())) continue;
          const { id, ...clean } = s;
          await addDoc(getColRef('series'), {
            ...clean,
            tags: Array.isArray(clean.tags) ? clean.tags : [],
            votes: Array.isArray(clean.votes) ? clean.votes : []
          });
          existingSeriesTitles.add(s.title.toLowerCase().trim());
          addedSeries++;
        }

        for (const m of mArr) {
          if (!m.title || existingMovieTitles.has(m.title.toLowerCase().trim())) continue;
          const { id, ...clean } = m;
          await addDoc(getColRef('movies'), {
            ...clean,
            tags: Array.isArray(clean.tags) ? clean.tags : [],
            votes: Array.isArray(clean.votes) ? clean.votes : []
          });
          existingMovieTitles.add(m.title.toLowerCase().trim());
          addedMovies++;
        }

        for (const p of pArr) {
          if (!p.title) continue;
          const { id, ...clean } = p;
          await addDoc(getColRef('planner'), clean);
          addedPlanner++;
        }

        showToast(`Zaimportowano z JSON: ${addedSeries} seriali, ${addedMovies} filmów, ${addedPlanner} premier!`);
      } else {
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) throw new Error('Plik CSV jest pusty lub nie zawiera wierszy z danymi.');

        const delimiter = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ';' : ',';
        const headers = parseCsvLine(lines[0], delimiter).map((h) => h.toLowerCase());

        const findIdx = (keys) => headers.findIndex((h) => keys.some((k) => h.includes(k)));
        const idxType = findIdx(['typ', 'type']);
        const idxTitle = findIdx(['tytuł', 'tytul', 'title', 'nazwa']);
        const idxPlatform = findIdx(['platform', 'serwis']);
        const idxCategory = findIdx(['kategor', 'gatun', 'genre', 'category']);
        const idxStatus = findIdx(['status', 'obejrzan', 'watched']);
        const idxRating = findIdx(['ocen', 'rating']);
        const idxTags = findIdx(['tag', 'kolekcj', 'etykiet']);
        const idxNotes = findIdx(['uwag', 'opis', 'notat', 'note']);

        if (idxTitle === -1) {
          throw new Error('Nie znaleziono kolumny „Tytuł” (lub „Title”) w pierwszym wierszu pliku CSV.');
        }

        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i], delimiter);
          const title = (cols[idxTitle] || '').trim();
          if (!title) continue;

          const typeRaw = (idxType >= 0 ? cols[idxType] : 'Serial').toLowerCase();
          const isMovie = typeRaw.includes('film') || typeRaw.includes('movie');
          const platformRaw = idxPlatform >= 0 ? cols[idxPlatform] : 'Inna';
          const platform = PLATFORMS.find((p) => p.toLowerCase() === platformRaw.toLowerCase()) || 'Inna';
          const categoryRaw = idxCategory >= 0 ? cols[idxCategory] : 'Inna';
          const category = CATEGORIES.find((c) => c.toLowerCase() === categoryRaw.toLowerCase()) || 'Inna';
          const statusRaw = (idxStatus >= 0 ? cols[idxStatus] : '').toLowerCase();
          const isWatched = statusRaw.includes('ukończ') || statusRaw.includes('obejrz') || statusRaw === 'tak' || statusRaw === 'true';
          const rating = idxRating >= 0 ? Math.min(10, Math.max(0, Number(cols[idxRating]) || 0)) : 0;
          const tags =
            idxTags >= 0 && cols[idxTags]
              ? cols[idxTags].split(',').map((t) => t.trim()).filter(Boolean)
              : [];
          const notes = idxNotes >= 0 ? cols[idxNotes] || '' : '';

          if (isMovie) {
            if (existingMovieTitles.has(title.toLowerCase())) continue;
            await addDoc(getColRef('movies'), {
              title,
              platform,
              category,
              releaseYear: '',
              duration: 120,
              rating,
              watched: isWatched,
              tags,
              votes: [],
              notes
            });
            existingMovieTitles.add(title.toLowerCase());
            addedMovies++;
          } else {
            if (existingSeriesTitles.has(title.toLowerCase())) continue;
            await addDoc(getColRef('series'), {
              title,
              platform,
              category,
              episodeDuration: 45,
              rating,
              tags,
              votes: [],
              notes,
              episodes: [
                {
                  id: `ep_csv_${Date.now()}_${i}`,
                  season: 1,
                  number: 1,
                  title: 'Odcinek 1',
                  releaseDate: TODAY_ISO,
                  watched: isWatched
                }
              ]
            });
            existingSeriesTitles.add(title.toLowerCase());
            addedSeries++;
          }
        }

        showToast(`Zaimportowano z CSV: ${addedSeries} seriali i ${addedMovies} filmów!`);
      }
      setShowBackupModal(false);
    } catch (err) {
      console.error('Błąd importu:', err);
      showToast(err.message || 'Nie udało się zaimportować pliku.', 'error');
    } finally {
      setImportLoading(false);
    }
  };

  // --- ŁADOWANIE PRZYKŁADOWYCH DANYCH ---
  const loadSampleData = async () => {
    if (!user) return;
    try {
      for (const s of SAMPLE_SERIES) await addDoc(getColRef('series'), s);
      for (const m of SAMPLE_MOVIES) await addDoc(getColRef('movies'), m);
      for (const p of SAMPLE_PLANNER) await addDoc(getColRef('planner'), p);
      showToast('Przykładowa lista została załadowana!');
    } catch {
      showToast('Błąd podczas ładowania danych.', 'error');
    }
  };

  // --- TMDB WYSZUKIWANIE I DODAWANIE ---
  const handleTMDBSearch = async (e, customQuery) => {
    if (e) e.preventDefault();
    const q = (customQuery ?? tmdbQuery).trim();
    if (!q) return;
    setTmdbLoading(true);
    setTmdbError('');
    setTmdbResults([]);
    try {
      const results = await searchTMDB(q);
      if (results.length === 0) setTmdbError('Nic nie znaleziono w TMDB. Spróbuj wpisać oryginalny tytuł.');
      setTmdbResults(results);
    } catch (err) {
      setTmdbError(err.message || 'Błąd połączenia z TMDB.');
    } finally {
      setTmdbLoading(false);
    }
  };

  const handleAddFromTMDB = async (item) => {
    if (!user) return;
    setTmdbAddingId(item.tmdbId);
    try {
      const details = await getTMDBDetails(item.tmdbId, item.mediaType);
      if (details.type === 'Film') {
        await addDoc(getColRef('movies'), {
          tmdbId: details.tmdbId,
          title: details.title,
          platform: details.platform,
          category: details.category,
          releaseYear: details.releaseYear,
          duration: details.duration,
          posterUrl: details.posterUrl,
          trailerUrl: details.trailerUrl,
          rating: 0,
          watched: false,
          tags: [],
          votes: [],
          notes: details.notes
        });
        showToast(`Dodano film "${details.title}" z plakatem!`);
      } else {
        await addDoc(getColRef('series'), {
          tmdbId: details.tmdbId,
          title: details.title,
          platform: details.platform,
          category: details.category,
          episodeDuration: details.episodeDuration,
          posterUrl: details.posterUrl,
          trailerUrl: details.trailerUrl,
          rating: 0,
          tags: [],
          votes: [],
          notes: details.notes,
          episodes: details.episodes
        });
        showToast(`Dodano serial "${details.title}" (${details.episodes.length} odc.)!`);
      }
      setRecResults((prev) => prev.filter((r) => r.tmdbId !== item.tmdbId));
      setShowTMDBModal(false);
    } catch {
      showToast('Nie udało się pobrać szczegółów z TMDB.', 'error');
    } finally {
      setTmdbAddingId(null);
    }
  };

  // --- SYNCHRONIZACJA ODCINKÓW Z TMDB (Z ZACHOWANIEM OBEJRZANYCH) ---
  const handleSyncSeriesEpisodes = async (series) => {
    if (!user) return;
    setSyncLoadingId(series.id);
    try {
      let tmdbId = series.tmdbId;
      if (!tmdbId) {
        const cleanTitle = series.title.replace(/\s+s\d+$/i, '').trim();
        const found = await searchTMDB(cleanTitle);
        const match = found.find((r) => r.mediaType === 'tv');
        if (!match) throw new Error('Nie znaleziono tego serialu w TMDB.');
        tmdbId = match.tmdbId;
      }

      const details = await getTMDBDetails(tmdbId, 'tv');
      const existingEps = Array.isArray(series.episodes) ? series.episodes : [];
      const watchedByKey = new Set();
      const watchedById = new Set();

      existingEps.forEach((ep) => {
        if (ep.watched) {
          watchedByKey.add(`${ep.season}_${ep.number}`);
          if (ep.id) watchedById.add(ep.id);
        }
      });

      const mergedEpisodes = details.episodes.map((ep) => ({
        ...ep,
        watched: watchedById.has(ep.id) || watchedByKey.has(`${ep.season}_${ep.number}`)
      }));

      const addedCount = Math.max(0, mergedEpisodes.length - existingEps.length);

      await updateDoc(getDocRef('series', series.id), {
        tmdbId,
        episodes: mergedEpisodes,
        posterUrl: series.posterUrl || details.posterUrl || '',
        trailerUrl: series.trailerUrl || details.trailerUrl || '',
        lastSyncedAt: TODAY_ISO
      });

      showToast(
        addedCount > 0
          ? `Zsynchronizowano! Dodano ${addedCount} nowych odc. (łącznie ${mergedEpisodes.length}).`
          : `Odcinki i daty premier są aktualne (${mergedEpisodes.length} odc.).`
      );
    } catch (err) {
      console.error('Błąd synchronizacji odcinków:', err);
      showToast(err.message || 'Nie udało się odświeżyć odcinków z TMDB.', 'error');
    } finally {
      setSyncLoadingId(null);
    }
  };

  // --- OPERACJE NA SERIALACH ---
  const addManualSeries = async (e) => {
    e.preventDefault();
    if (!user || !newSeries.title.trim()) return;
    const count = Math.max(1, Number(newSeries.episodeCount) || 1);
    const episodes = Array.from({ length: count }, (_, i) => ({
      id: `ep_${Date.now()}_${i + 1}`,
      season: Number(newSeries.season) || 1,
      number: i + 1,
      title: `Odcinek ${i + 1}`,
      releaseDate: newSeries.releaseDate || TODAY_ISO,
      watched: false
    }));

    await addDoc(getColRef('series'), {
      title: newSeries.title.trim(),
      platform: newSeries.platform,
      category: newSeries.category,
      episodeDuration: Number(newSeries.episodeDuration) || 45,
      rating: Number(newSeries.rating) || 0,
      notes: newSeries.notes,
      tags: [],
      votes: [],
      episodes
    });

    setShowManualSeriesModal(false);
    setNewSeries({
      title: '',
      platform: 'Netflix',
      category: 'Kryminał',
      episodeDuration: 45,
      rating: 0,
      season: 1,
      episodeCount: 8,
      releaseDate: TODAY_ISO,
      notes: ''
    });
    showToast('Dodano nowy serial!');
  };

  const toggleEpisodeWatched = async (series, episodeId) => {
    if (!user) return;
    const updatedEpisodes = series.episodes.map((ep) =>
      ep.id === episodeId ? { ...ep, watched: !ep.watched } : ep
    );
    await updateDoc(getDocRef('series', series.id), { episodes: updatedEpisodes });
  };

  const markNextEpisodeWatched = async (series) => {
    const stats = getSeriesStats(series);
    if (!stats.nextEpisode) return;
    await toggleEpisodeWatched(series, stats.nextEpisode.id);
    showToast(`Oznaczono jako obejrzany: ${series.title} — S${stats.nextEpisode.season}E${stats.nextEpisode.number}`);
  };

  const markSeasonWatched = async (series, seasonNum, watchedVal) => {
    if (!user) return;
    const updatedEpisodes = series.episodes.map((ep) =>
      ep.season === seasonNum ? { ...ep, watched: watchedVal } : ep
    );
    await updateDoc(getDocRef('series', series.id), { episodes: updatedEpisodes });
    showToast(`Zaktualizowano sezon ${seasonNum} (${series.title})`);
  };

  const addEpisodeToSeries = async (series) => {
    if (!user) return;
    const eps = series.episodes || [];
    const last = eps[eps.length - 1];
    const nextSeason = last ? last.season : 1;
    const nextNum = last ? last.number + 1 : 1;
    const updated = [
      ...eps,
      {
        id: `ep_${Date.now()}`,
        season: nextSeason,
        number: nextNum,
        title: `Odcinek ${nextNum}`,
        releaseDate: TODAY_ISO,
        watched: false
      }
    ];
    await updateDoc(getDocRef('series', series.id), { episodes: updated });
    showToast(`Dodano odcinek ${nextNum} do ${series.title}`);
  };

  const updateSeriesField = async (seriesId, field, value) => {
    if (!user) return;
    await updateDoc(getDocRef('series', seriesId), { [field]: value });
  };

  const deleteSeries = async (seriesId) => {
    if (!user) return;
    await deleteDoc(getDocRef('series', seriesId));
    showToast('Usunięto serial.');
  };

  // --- OPERACJE NA FILMACH ---
  const addManualMovie = async (e) => {
    e.preventDefault();
    if (!user || !newMovie.title.trim()) return;
    await addDoc(getColRef('movies'), {
      ...newMovie,
      title: newMovie.title.trim(),
      duration: Number(newMovie.duration) || 120,
      rating: Number(newMovie.rating) || 0,
      tags: [],
      votes: []
    });
    setShowManualMovieModal(false);
    setNewMovie({
      title: '',
      platform: 'Netflix',
      category: 'Thriller',
      releaseYear: new Date().getFullYear().toString(),
      duration: 120,
      rating: 0,
      watched: false,
      notes: ''
    });
    showToast('Dodano nowy film!');
  };

  const updateMovieField = async (movieId, field, value) => {
    if (!user) return;
    await updateDoc(getDocRef('movies', movieId), { [field]: value });
  };

  const deleteMovie = async (movieId) => {
    if (!user) return;
    await deleteDoc(getDocRef('movies', movieId));
    showToast('Usunięto film.');
  };

  // --- OPERACJE NA PLANERZE ---
  const addPlannerItem = async (item) => {
    if (!user) return;
    await addDoc(getColRef('planner'), {
      title: item.title,
      type: item.type || 'Serial',
      platform: item.platform || 'Inna',
      releaseDate: item.releaseDate || TODAY_ISO,
      note: item.note || '',
      source: item.source || 'Ręcznie'
    });
    showToast('Dodano do Planera premier!');
  };

  const deletePlannerItem = async (id) => {
    if (!user) return;
    await deleteDoc(getDocRef('planner', id));
    showToast('Usunięto wpis z planera.');
  };

  // --- HYBRYDOWE SPRAWDZANIE SEZONU (TMDB -> AI NA ŻĄDANIE Z CACHE W FIRESTORE) ---
  const handleCheckNewSeason = async (series) => {
    setSeasonCheckLoadingId(series.id);
    setAiNewsError('');
    try {
      const res = await checkNewSeasonWithTMDB(series);
      setSeasonCheckResult({
        series,
        ...res,
        aiNews: series.aiSeasonNews || null
      });
    } catch (err) {
      console.error('Błąd sprawdzania sezonu:', err);
      showToast(err.message || 'Nie udało się sprawdzić statusu serialu w TMDB.', 'error');
    } finally {
      setSeasonCheckLoadingId(null);
    }
  };

  const handleCheckSeasonAI = async () => {
    if (!seasonCheckResult?.series || !user) return;
    setAiNewsLoading(true);
    setAiNewsError('');
    try {
      const aiNews = await checkSeasonNewsWithAI(seasonCheckResult.series.title);
      await updateDoc(getDocRef('series', seasonCheckResult.series.id), {
        aiSeasonNews: aiNews
      });
      setSeasonCheckResult((prev) => (prev ? { ...prev, aiNews } : prev));
      showToast('Pobrano i zapisano newsy z sieci (AI)!');
    } catch (err) {
      console.error('Błąd sprawdzania newsów AI:', err);
      setAiNewsError(err.message || 'Nie udało się pobrać newsów z Gemini AI.');
    } finally {
      setAiNewsLoading(false);
    }
  };

  // --- REKOMENDACJE TMDB ---
  const fetchRecs = async (overrides = {}) => {
    setRecLoading(true);
    setRecError('');
    const nextPage = overrides.page ?? 1;
    try {
      const recs = await getTMDBRecommendations({
        seriesList,
        moviesList,
        recType: overrides.type ?? recType,
        recCategory: overrides.category ?? recCategory,
        recCountry: overrides.country ?? recCountry,
        recPlatform: overrides.platform ?? recPlatform,
        recEra: overrides.era ?? recEra,
        dismissedIds: dismissedRecs,
        page: nextPage
      });
      setRecPage(nextPage);
      if (recs.length === 0) {
        setRecError('Brak nowych propozycji dla tych filtrów. Spróbuj zmienić ustawienia.');
      }
      setRecResults(recs);
    } catch (err) {
      setRecError(err.message || 'Nie udało się pobrać rekomendacji z TMDB.');
    } finally {
      setRecLoading(false);
    }
  };

  const handleGetRecommendations = (e) => {
    e.preventDefault();
    fetchRecs({ page: 1 });
  };

  const applyPreset = (p) => {
    setRecType(p.type);
    setRecCategory(p.category);
    setRecCountry(p.country);
    setRecPlatform(p.platform);
    setRecEra(p.era);
    fetchRecs({
      type: p.type,
      category: p.category,
      country: p.country,
      platform: p.platform,
      era: p.era,
      page: 1
    });
  };

  const dismissRec = (tmdbId) => {
    setDismissedRecs((prev) => [...prev, tmdbId]);
    setRecResults((prev) => prev.filter((r) => r.tmdbId !== tmdbId));
  };

  const handleRandomPick = () => {
    const candidates = [
      ...seriesList
        .filter((s) => getSeriesStats(s).status !== 'Ukończony')
        .filter((s) => randomPlatform === 'Wszystkie' || s.platform === randomPlatform)
        .map((s) => ({ ...s, mediaLabel: 'Serial', info: `${s.episodeDuration || 45} min/odc.` })),
      ...moviesList
        .filter((m) => !m.watched)
        .filter((m) => randomPlatform === 'Wszystkie' || m.platform === randomPlatform)
        .map((m) => ({ ...m, mediaLabel: 'Film', info: `${m.duration || 120} min` }))
    ];
    if (candidates.length === 0) {
      showToast('Brak nieobejrzanych tytułów dla wybranej platformy!', 'error');
      setRandomPick(null);
      return;
    }
    setRandomPick(candidates[Math.floor(Math.random() * candidates.length)]);
  };

  // --- FILMOWY TINDER (MATCH NA WIECZÓR W POKOJU RAZEM) ---
  const tinderData = useMemo(() => {
    if (!user) return { deck: [], matches: [] };
    const unwatchedAll = [
      ...moviesList
        .filter((m) => !m.watched)
        .map((m) => ({
          ...m,
          colName: 'movies',
          mediaLabel: 'Film',
          info: `${m.releaseYear || ''} • ${m.duration || 120} min`
        })),
      ...seriesList
        .filter((s) => getSeriesStats(s).status !== 'Ukończony')
        .map((s) => ({
          ...s,
          colName: 'series',
          mediaLabel: 'Serial',
          info: `${s.episodeDuration || 45} min/odc.`
        }))
    ];

    const matches = unwatchedAll.filter((item) => {
      const likes = Array.isArray(item.tinderLikes) ? item.tinderLikes : [];
      return likes.length >= 2;
    });

    const deck = unwatchedAll.filter((item) => {
      const likes = Array.isArray(item.tinderLikes) ? item.tinderLikes : [];
      const passes = Array.isArray(item.tinderPasses) ? item.tinderPasses : [];
      return !likes.includes(user.uid) && !passes.includes(user.uid);
    });

    return { deck, matches };
  }, [moviesList, seriesList, user]);

  const handleTinderSwipe = async (item, liked) => {
    if (!user || !item || tinderSwiping) return;
    setTinderSwiping(true);
    try {
      const currentLikes = Array.isArray(item.tinderLikes) ? item.tinderLikes : [];
      const currentPasses = Array.isArray(item.tinderPasses) ? item.tinderPasses : [];

      if (liked) {
        const updatedLikes = currentLikes.includes(user.uid) ? currentLikes : [...currentLikes, user.uid];
        const updatedPasses = currentPasses.filter((id) => id !== user.uid);
        await updateDoc(getDocRef(item.colName, item.id), {
          tinderLikes: updatedLikes,
          tinderPasses: updatedPasses
        });
        if (updatedLikes.length >= 2) {
          setTinderMatchModal(item);
        }
      } else {
        const updatedPasses = currentPasses.includes(user.uid) ? currentPasses : [...currentPasses, user.uid];
        const updatedLikes = currentLikes.filter((id) => id !== user.uid);
        await updateDoc(getDocRef(item.colName, item.id), {
          tinderLikes: updatedLikes,
          tinderPasses: updatedPasses
        });
      }
    } catch {
      showToast('Błąd zapisu głosu w Tinderze.', 'error');
    } finally {
      setTinderSwiping(false);
    }
  };

  const handleResetTinder = async () => {
    if (!user) return;
    try {
      const toReset = [
        ...moviesList.map((m) => ({ colName: 'movies', id: m.id, likes: m.tinderLikes, passes: m.tinderPasses })),
        ...seriesList.map((s) => ({ colName: 'series', id: s.id, likes: s.tinderLikes, passes: s.tinderPasses }))
      ].filter((x) => (x.likes && x.likes.length > 0) || (x.passes && x.passes.length > 0));

      for (const item of toReset) {
        await updateDoc(getDocRef(item.colName, item.id), {
          tinderLikes: [],
          tinderPasses: []
        });
      }
      showToast('Zresetowano karty Filmowego Tindera!');
    } catch {
      showToast('Nie udało się zresetować kart.', 'error');
    }
  };

  // --- STATYSTYKI I DANE DO WYKRESÓW ---
  const filteredSeries = useMemo(() => {
    return seriesList.filter((s) => {
      const stats = getSeriesStats(s);
      if (platformFilter !== 'Wszystkie' && s.platform !== platformFilter) return false;
      if (statusFilter !== 'Wszystkie' && stats.status !== statusFilter) return false;
      if (tagFilter !== 'Wszystkie' && !(Array.isArray(s.tags) && s.tags.includes(tagFilter))) return false;
      if (searchQuery && !s.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [seriesList, platformFilter, statusFilter, tagFilter, searchQuery]);

  const filteredMovies = useMemo(() => {
    return moviesList.filter((m) => {
      if (platformFilter !== 'Wszystkie' && m.platform !== platformFilter) return false;
      if (tagFilter !== 'Wszystkie' && !(Array.isArray(m.tags) && m.tags.includes(tagFilter))) return false;
      if (searchQuery && !m.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [moviesList, platformFilter, tagFilter, searchQuery]);

  const kpi = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let toWatch = 0;
    let totalEp = 0;
    let watchedEp = 0;
    let watchedMin = 0;
    let remainingMin = 0;

    seriesList.forEach((s) => {
      const st = getSeriesStats(s);
      if (st.status === 'Ukończony') completed++;
      else if (st.status === 'W trakcie') inProgress++;
      else toWatch++;
      totalEp += st.total;
      watchedEp += st.watched;
      watchedMin += st.watchedMinutes;
      remainingMin += st.remainingMinutes;
    });

    const watchedMovies = moviesList.filter((m) => m.watched);
    watchedMovies.forEach((m) => {
      watchedMin += Number(m.duration) || 120;
    });
    moviesList
      .filter((m) => !m.watched)
      .forEach((m) => {
        remainingMin += Number(m.duration) || 120;
      });

    return {
      totalSeries: seriesList.length,
      completed,
      inProgress,
      toWatch,
      totalEp,
      watchedEp,
      totalMovies: moviesList.length,
      watchedMoviesCount: watchedMovies.length,
      watchedHours: formatHours(watchedMin),
      remainingHours: formatHours(remainingMin)
    };
  }, [seriesList, moviesList]);

  const continueWatching = useMemo(() => {
    return seriesList
      .map((s) => ({ ...s, stats: getSeriesStats(s) }))
      .filter((s) => s.stats.status === 'W trakcie' && s.stats.nextEpisode);
  }, [seriesList]);

  const platformChartData = useMemo(() => {
    const map = {};
    PLATFORMS.forEach((p) => {
      map[p] = { platform: p, Obejrzane: 0, Pozostałe: 0, ratingSum: 0, ratingCount: 0 };
    });
    seriesList.forEach((s) => {
      const p = map[s.platform] ? s.platform : 'Inna';
      const st = getSeriesStats(s);
      map[p].Obejrzane += st.watched;
      map[p].Pozostałe += st.total - st.watched;
      if (s.rating > 0) {
        map[p].ratingSum += Number(s.rating);
        map[p].ratingCount += 1;
      }
    });
    moviesList.forEach((m) => {
      const p = map[m.platform] ? m.platform : 'Inna';
      if (m.rating > 0) {
        map[p].ratingSum += Number(m.rating);
        map[p].ratingCount += 1;
      }
    });
    return Object.values(map)
      .filter((d) => d.Obejrzane > 0 || d.Pozostałe > 0 || d.ratingCount > 0)
      .map((d) => ({
        ...d,
        avgRating: d.ratingCount > 0 ? Number((d.ratingSum / d.ratingCount).toFixed(1)) : 0
      }));
  }, [seriesList, moviesList]);

  const categoryChartData = useMemo(() => {
    const counts = {};
    [...seriesList, ...moviesList].forEach((item) => {
      const cat = item.category || 'Inna';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [seriesList, moviesList]);

  const topRated = useMemo(() => {
    const all = [
      ...seriesList.map((s) => ({ title: s.title, type: 'Serial', platform: s.platform, rating: Number(s.rating) || 0 })),
      ...moviesList.map((m) => ({ title: m.title, type: 'Film', platform: m.platform, rating: Number(m.rating) || 0 }))
    ];
    return all
      .filter((x) => x.rating > 0)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 5);
  }, [seriesList, moviesList]);

  const plannerSections = useMemo(() => {
    const epItems = [];
    seriesList.forEach((s) => {
      (s.episodes || []).forEach((ep) => {
        if (!ep.watched && ep.releaseDate) {
          epItems.push({
            id: `${s.id}_${ep.id}`,
            title: `${s.title} — S${ep.season}E${ep.number}`,
            type: 'Odcinek',
            platform: s.platform,
            releaseDate: ep.releaseDate,
            note: ep.title,
            isCustom: false,
            series: s,
            episodeId: ep.id
          });
        }
      });
    });

    const customItems = plannerList.map((p) => ({ ...p, isCustom: true }));
    const combined = [...epItems, ...customItems].sort((a, b) =>
      (a.releaseDate || '').localeCompare(b.releaseDate || '')
    );

    return {
      overdue: combined.filter((i) => i.releaseDate <= TODAY_ISO),
      upcoming: combined.filter((i) => i.releaseDate > TODAY_ISO)
    };
  }, [seriesList, plannerList]);

  // --- EKRAN ŁADOWANIA ---
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  // --- EKRAN LOGOWANIA ---
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl p-8 backdrop-blur">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center shadow-lg">
              <Tv className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">WatchTracker</h1>
              <p className="text-xs text-slate-400">Twój inteligentny tracker filmów i seriali</p>
            </div>
          </div>

          <button
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-100 text-slate-900 font-semibold py-2.5 px-4 rounded-xl transition mb-4 shadow"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Zaloguj się przez Google
          </button>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-slate-900 px-3 text-slate-500">lub użyj emaila</span>
            </div>
          </div>

          <div className="flex bg-slate-950 p-1 rounded-xl mb-4 border border-slate-800">
            <button
              onClick={() => setAuthMode('login')}
              className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition ${authMode === 'login' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Zaloguj się
            </button>
            <button
              onClick={() => setAuthMode('register')}
              className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition ${authMode === 'register' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Zarejestruj się
            </button>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-3">
            <input type="email" required placeholder="Adres email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500" />
            <input type="password" required placeholder="Hasło" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500" />
            {authError && (
              <p className="text-xs text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> {authError}
              </p>
            )}
            <button type="submit" className="w-full bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-400 hover:to-blue-500 text-white font-semibold py-2.5 rounded-xl transition shadow-lg">
              {authMode === 'login' ? 'Wejdź do aplikacji' : 'Utwórz konto'}
            </button>
          </form>

          <button onClick={handleGuestLogin} className="w-full mt-4 text-xs text-slate-400 hover:text-emerald-400 transition">
            Wypróbuj bez rejestracji (tryb gościa)
          </button>
        </div>
      </div>
    );
  }

  const activeTinderCard = tinderData.deck[0] || null;

  // --- GŁÓWNY INTERFEJS APLIKACJI ---
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col pb-16 md:pb-0">
      {/* TOAST */}
      {toast && (
        <div
          className={`fixed bottom-20 md:bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-2 text-sm font-medium transition ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-700 text-rose-200'
              : 'bg-emerald-950/95 border-emerald-700 text-emerald-200'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      {/* NAGŁÓWEK */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center shadow">
              <Tv className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-base sm:text-lg leading-tight">WatchTracker</h1>
              {roomCode ? (
                <p className="text-[11px] text-violet-400 font-semibold">Pokój: {roomCode}</p>
              ) : (
                <p className="text-[11px] text-slate-400 hidden sm:block">Filmy, seriale i planer premier</p>
              )}
            </div>
          </div>

          {/* ZAKŁADKI (DESKTOP) */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'series', label: 'Seriale', icon: Tv },
              { id: 'movies', label: 'Filmy', icon: Film },
              { id: 'tonight', label: 'Wieczór', icon: Dices },
              { id: 'planner', label: 'Planer', icon: CalendarClock }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    activeTab === tab.id ? 'bg-slate-800 text-emerald-400 shadow-sm' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* PRZYCISKI AKCJI */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBackupModal(true)}
              title="Import / Eksport biblioteki (JSON / CSV)"
              className="p-2 rounded-xl border bg-slate-950 border-slate-800 text-slate-400 hover:text-white transition"
            >
              <Database className="w-4 h-4" />
            </button>

            <button
              onClick={() => setShowRoomModal(true)}
              title="Wspólna lista (tryb dla dwóch osób)"
              className={`p-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition ${
                roomCode
                  ? 'bg-violet-600/20 border-violet-500 text-violet-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">{roomCode ? roomCode : 'Razem'}</span>
            </button>

            <button
              onClick={() => {
                setShowTMDBModal(true);
                setTmdbError('');
              }}
              className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-400 hover:to-blue-500 text-white text-sm font-semibold px-3 py-2 rounded-xl transition shadow-lg"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Dodaj z TMDB</span>
            </button>

            <button
              onClick={handleLogout}
              title="Wyloguj się"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* DOLNA NAWIGACJA (MOBILE / PWA) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur border-t border-slate-800 flex justify-around py-2">
        {[
          { id: 'dashboard', label: 'Start', icon: LayoutDashboard },
          { id: 'series', label: 'Seriale', icon: Tv },
          { id: 'movies', label: 'Filmy', icon: Film },
          { id: 'tonight', label: 'Wieczór', icon: Dices },
          { id: 'planner', label: 'Planer', icon: CalendarClock }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] ${
                activeTab === tab.id ? 'text-emerald-400 font-semibold' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* ZAWARTOŚĆ */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* PUSTY STAN - ZAŁADUJ PRZYKŁADY */}
        {!dataLoading && seriesList.length === 0 && moviesList.length === 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
            <Sparkles className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <h2 className="text-xl font-bold mb-2">Twoja biblioteka jest jeszcze pusta</h2>
            <p className="text-slate-400 text-sm max-w-md mx-auto mb-5">
              Załaduj przykładową listę, zaimportuj plik CSV/JSON lub wyszukaj pierwszy film/serial w bazie TMDB.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button onClick={loadSampleData} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-2.5 rounded-xl transition">
                Załaduj przykładową listę
              </button>
              <button onClick={() => setShowBackupModal(true)} className="bg-slate-800 hover:bg-slate-700 text-white font-semibold px-5 py-2.5 rounded-xl transition flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-400" /> Importuj CSV / JSON
              </button>
              <button onClick={() => setShowTMDBModal(true)} className="bg-slate-800 hover:bg-slate-700 text-white font-semibold px-5 py-2.5 rounded-xl transition flex items-center gap-2">
                <Search className="w-4 h-4 text-blue-400" /> Wyszukaj w TMDB
              </button>
            </div>
          </div>
        )}

        {/* --- ZAKŁADKA: DASHBOARD --- */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* KARTY KPI */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Seriale łącznie', value: kpi.totalSeries, sub: `${kpi.completed} ukończ. • ${kpi.inProgress} w trakcie`, color: 'text-white' },
                { label: 'Odcinki obejrzane', value: `${kpi.watchedEp} / ${kpi.totalEp}`, sub: `${kpi.totalEp > 0 ? Math.round((kpi.watchedEp / kpi.totalEp) * 100) : 0}% całości`, color: 'text-emerald-400' },
                { label: 'Do obejrzenia', value: kpi.toWatch, sub: 'seriale w kolejce', color: 'text-amber-400' },
                { label: 'Filmy', value: `${kpi.watchedMoviesCount} / ${kpi.totalMovies}`, sub: 'obejrzane / wszystkie', color: 'text-blue-400' },
                { label: 'Czas obejrzany', value: `${kpi.watchedHours} h`, sub: 'przed ekranem', color: 'text-emerald-300' },
                { label: 'Pozostało', value: `${kpi.remainingHours} h`, sub: 'do nadrobienia', color: 'text-slate-300' }
              ].map((card, i) => (
                <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                  <p className="text-xs text-slate-400 mb-1">{card.label}</p>
                  <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{card.sub}</p>
                </div>
              ))}
            </div>

            {/* SZYBKI WIDOK: CO OGLĄDAĆ DALEJ */}
            {continueWatching.length > 0 && (
              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h2 className="text-base font-bold flex items-center gap-2 mb-4">
                  <Play className="w-4 h-4 text-emerald-400" /> Co oglądać dalej?
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {continueWatching.map((s) => (
                    <div key={s.id} className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => openTitleCard(s, 'series')}
                          title="Otwórz pełną kartę tytułu (obsada i gdzie obejrzeć)"
                          className="shrink-0 hover:opacity-85 transition"
                        >
                          {s.posterUrl ? (
                            <img src={s.posterUrl} alt={s.title} className="w-11 h-16 object-cover rounded-lg" />
                          ) : (
                            <div className="w-11 h-16 bg-slate-800 rounded-lg flex items-center justify-center">
                              <Tv className="w-4 h-4 text-slate-500" />
                            </div>
                          )}
                        </button>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">{s.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            <span className="text-amber-400 font-medium">S{s.stats.nextEpisode.season}E{s.stats.nextEpisode.number}</span> • {s.platform}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{s.stats.nextEpisode.title}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => markNextEpisodeWatched(s)}
                        className="shrink-0 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 text-xs font-semibold px-2.5 py-2 rounded-lg transition flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> +1
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* SLICERY / FILTRY JEDNYM KLIKNIĘCIEM */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-400 flex items-center gap-1 mr-1">
                  <Filter className="w-3.5 h-3.5" /> Platforma:
                </span>
                {['Wszystkie', ...PLATFORMS].map((p) => (
                  <button
                    key={p}
                    onClick={() => setPlatformFilter(p)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                      platformFilter === p ? 'bg-blue-600 text-white' : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-400 mr-1">Status:</span>
                {STATUSES.map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                      statusFilter === st ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              {allUsedTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-400 flex items-center gap-1 mr-1">
                    <Tag className="w-3.5 h-3.5" /> Kolekcja / Tag:
                  </span>
                  {['Wszystkie', ...allUsedTags].map((t) => (
                    <button
                      key={t}
                      onClick={() => setTagFilter(t)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                        tagFilter === t ? 'bg-violet-600 text-white' : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {t === 'Wszystkie' ? 'Wszystkie' : `#${t}`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* TABELA POSTĘP SERIALI */}
            <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                <h2 className="text-base font-bold">Postęp seriali</h2>
                <span className="text-xs text-slate-400">{filteredSeries.length} pozycji</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950 text-slate-400 text-xs uppercase">
                    <tr>
                      <th className="px-5 py-3">Tytuł</th>
                      <th className="px-4 py-3">Platforma</th>
                      <th className="px-4 py-3">Odcinki</th>
                      <th className="px-4 py-3 w-48">Postęp %</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Ocena</th>
                      <th className="px-4 py-3 text-right">Status TMDB / AI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {filteredSeries.map((s) => {
                      const st = getSeriesStats(s);
                      return (
                        <tr key={s.id} className="hover:bg-slate-800/40 transition">
                          <td className="px-5 py-3 font-medium">
                            <button
                              type="button"
                              onClick={() => openTitleCard(s, 'series')}
                              className="hover:text-emerald-400 transition text-left"
                            >
                              {s.title}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-slate-400">{s.platform}</td>
                          <td className="px-4 py-3 text-slate-300">{st.watched} / {st.total}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${st.progress === 100 ? 'bg-emerald-500' : st.progress > 0 ? 'bg-blue-500' : 'bg-slate-600'}`}
                                  style={{ width: `${st.progress}%` }}
                                />
                              </div>
                              <span className="text-xs text-slate-400 w-9 text-right">{st.progress}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                                st.status === 'Ukończony'
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : st.status === 'W trakcie'
                                  ? 'bg-blue-500/15 text-blue-400'
                                  : 'bg-amber-500/15 text-amber-400'
                              }`}
                            >
                              {st.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {s.rating > 0 ? (
                              <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                                <Star className="w-3.5 h-3.5 fill-amber-400" /> {s.rating}/10
                              </span>
                            ) : (
                              <span className="text-slate-600">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => handleCheckNewSeason(s)}
                              disabled={seasonCheckLoadingId === s.id}
                              className="inline-flex items-center gap-1 text-xs bg-slate-800 hover:bg-slate-700 text-blue-300 px-2.5 py-1.5 rounded-lg transition disabled:opacity-50"
                            >
                              {seasonCheckLoadingId === s.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                              Nowy sezon?
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredSeries.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-5 py-8 text-center text-slate-500 text-sm">
                          Brak seriali pasujących do wybranych filtrów.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* WYKRESY */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-400" /> Odcinki wg platformy
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={platformChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="platform" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 12 }} />
                      <Legend />
                      <Bar dataKey="Obejrzane" stackId="a" fill="#10b981" radius={[0, 0, 4, 4]} />
                      <Bar dataKey="Pozostałe" stackId="a" fill="#334155" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="text-sm font-bold mb-4">Podział na kategorie</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryChartData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                        {categoryChartData.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 12 }} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* TOP 5 I ŚREDNIA OCENA WG PLATFORMY */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" /> Top 5 najlepiej ocenianych
                </h3>
                {topRated.length === 0 ? (
                  <p className="text-sm text-slate-500">Oceń swoje filmy lub seriale, aby zobaczyć ranking.</p>
                ) : (
                  <div className="space-y-2.5">
                    {topRated.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-xs font-bold text-slate-500 w-4">#{idx + 1}</span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{item.title}</p>
                            <p className="text-[11px] text-slate-400">{item.type} • {item.platform}</p>
                          </div>
                        </div>
                        <span className="flex items-center gap-1 text-amber-400 font-bold text-sm">
                          <Star className="w-4 h-4 fill-amber-400" /> {item.rating}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="text-sm font-bold mb-4">Średnia ocena wg platformy</h3>
                <div className="space-y-3">
                  {platformChartData.filter((d) => d.avgRating > 0).map((d) => (
                    <div key={d.platform} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300 font-medium">{d.platform}</span>
                        <span className="text-amber-400 font-bold">{d.avgRating} / 10</span>
                      </div>
                      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-400 rounded-full" style={{ width: `${d.avgRating * 10}%` }} />
                      </div>
                    </div>
                  ))}
                  {platformChartData.filter((d) => d.avgRating > 0).length === 0 && (
                    <p className="text-sm text-slate-500">Brak ocenionych pozycji.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- ZAKŁADKA: SERIALE --- */}
        {activeTab === 'series' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Szukaj serialu..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                onClick={() => setShowManualSeriesModal(true)}
                className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium px-4 py-2 rounded-xl transition"
              >
                <Plus className="w-4 h-4" /> Dodaj serial ręcznie
              </button>
            </div>

            {allUsedTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-400 flex items-center gap-1 mr-1">
                  <Tag className="w-3.5 h-3.5" /> Tagi:
                </span>
                {['Wszystkie', ...allUsedTags].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTagFilter(t)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                      tagFilter === t ? 'bg-violet-600 text-white' : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {t === 'Wszystkie' ? 'Wszystkie' : `#${t}`}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-3">
              {filteredSeries.map((s) => {
                const st = getSeriesStats(s);
                const isOpen = expandedSeriesId === s.id;
                const seasons = [...new Set((s.episodes || []).map((e) => e.season))].sort((a, b) => a - b);
                const votes = Array.isArray(s.votes) ? s.votes : [];
                const voted = votes.includes(user.uid);
                const tags = Array.isArray(s.tags) ? s.tags : [];

                return (
                  <div key={s.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                    <div
                      onClick={() => setExpandedSeriesId(isOpen ? null : s.id)}
                      className="p-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-slate-800/40 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openTitleCard(s, 'series');
                          }}
                          title="Kliknij plakat, aby otworzyć pełną kartę (obsada i gdzie obejrzeć)"
                          className="shrink-0 group relative"
                        >
                          {s.posterUrl ? (
                            <img src={s.posterUrl} alt={s.title} className="w-12 h-16 object-cover rounded-lg shadow group-hover:ring-2 group-hover:ring-emerald-400 transition" />
                          ) : (
                            <div className="w-12 h-16 bg-slate-800 rounded-lg flex items-center justify-center group-hover:ring-2 group-hover:ring-emerald-400 transition">
                              <Tv className="w-5 h-5 text-slate-500" />
                            </div>
                          )}
                        </button>
                        <div className="min-w-0">
                          <h3 className="font-bold text-base truncate">{s.title}</h3>
                          <p className="text-xs text-slate-400">
                            {s.platform} • {s.category} • {st.watched}/{st.total} odc. ({st.progress}%)
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <div className="w-28 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500" style={{ width: `${st.progress}%` }} />
                            </div>
                            {tags.map((t) => (
                              <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/30">
                                #{t}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => openTitleCard(s, 'series')}
                          title="Pełna karta tytułu (obsada + gdzie obejrzeć)"
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition"
                        >
                          <Info className="w-4 h-4" />
                        </button>
                        {roomCode && (
                          <button
                            onClick={() => toggleVote('series', s)}
                            className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 border ${
                              voted ? 'bg-violet-600/30 border-violet-500 text-violet-200' : 'bg-slate-950 border-slate-800 text-slate-400'
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" /> {votes.length}
                          </button>
                        )}
                        {s.trailerUrl && (
                          <a href={s.trailerUrl} target="_blank" rel="noreferrer" className="p-1.5 bg-rose-600/20 text-rose-400 hover:bg-rose-600 hover:text-white rounded-lg transition" title="Zwiastun YouTube">
                            <Play className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          onClick={() => handleSyncSeriesEpisodes(s)}
                          disabled={syncLoadingId === s.id}
                          title="Odśwież odcinki i daty premier z TMDB (zachowuje obejrzane)"
                          className="p-1.5 bg-emerald-600/15 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 rounded-lg transition disabled:opacity-50"
                        >
                          <RefreshCw className={`w-4 h-4 ${syncLoadingId === s.id ? 'animate-spin' : ''}`} />
                        </button>
                        <select
                          value={s.rating || 0}
                          onChange={(e) => updateSeriesField(s.id, 'rating', Number(e.target.value))}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-amber-400 focus:outline-none"
                        >
                          <option value={0}>Brak oceny</option>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <option key={n} value={n}>★ {n}/10</option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleCheckNewSeason(s)}
                          disabled={seasonCheckLoadingId === s.id}
                          className="bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/30 text-xs font-medium px-2.5 py-1.5 rounded-lg transition flex items-center gap-1"
                        >
                          {seasonCheckLoadingId === s.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                          Nowy sezon?
                        </button>
                        <button onClick={() => deleteSeries(s.id)} className="p-1.5 text-slate-500 hover:text-rose-400 transition" title="Usuń serial">
                          <Trash2 className="w-4 h-4" />
                        </button>
                        {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </div>
                    </div>

                    {isOpen && (
                      <div className="border-t border-slate-800 bg-slate-950/60 p-4 sm:p-5 space-y-4">
                        {s.notes && <p className="text-xs text-slate-400 italic">{s.notes}</p>}

                        {/* TAGI / KOLEKCJE SERIALU */}
                        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/70 border border-slate-800 rounded-xl p-2.5">
                          <span className="text-[11px] text-slate-400 flex items-center gap-1 mr-1">
                            <Tag className="w-3 h-3" /> Tagi:
                          </span>
                          {SUGGESTED_TAGS.map((t) => {
                            const active = tags.includes(t);
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() => toggleTagOnItem('series', s, t)}
                                className={`text-[11px] px-2 py-0.5 rounded-md border transition ${
                                  active
                                    ? 'bg-violet-600/30 border-violet-500 text-violet-200'
                                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                                }`}
                              >
                                {active ? '✓ ' : '+ '}
                                {t}
                              </button>
                            );
                          })}
                          {tags
                            .filter((t) => !SUGGESTED_TAGS.includes(t))
                            .map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => toggleTagOnItem('series', s, t)}
                                className="text-[11px] px-2 py-0.5 rounded-md border bg-violet-600/30 border-violet-500 text-violet-200"
                              >
                                × {t}
                              </button>
                            ))}
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const val = (inlineTagInputs[s.id] || '').trim();
                              if (!val) return;
                              addCustomTagToItem('series', s, val);
                              setInlineTagInputs((prev) => ({ ...prev, [s.id]: '' }));
                            }}
                            className="inline-flex items-center gap-1 ml-auto"
                          >
                            <input
                              type="text"
                              placeholder="Własny tag..."
                              value={inlineTagInputs[s.id] || ''}
                              onChange={(e) => setInlineTagInputs((prev) => ({ ...prev, [s.id]: e.target.value }))}
                              className="w-28 bg-slate-950 border border-slate-800 rounded-md px-2 py-0.5 text-[11px] focus:outline-none focus:border-violet-500"
                            />
                            <button type="submit" className="text-[11px] bg-violet-600 hover:bg-violet-500 text-white px-2 py-0.5 rounded-md">
                              +
                            </button>
                          </form>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-2">
                            {seasons.map((sn) => (
                              <button
                                key={sn}
                                onClick={() => markSeasonWatched(s, sn, true)}
                                className="text-xs bg-emerald-600/15 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 px-2.5 py-1 rounded-lg transition"
                              >
                                Oznacz cały sezon {sn}
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => handleSyncSeriesEpisodes(s)}
                              disabled={syncLoadingId === s.id}
                              className="text-xs bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 px-3 py-1 rounded-lg transition flex items-center gap-1.5 disabled:opacity-50"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${syncLoadingId === s.id ? 'animate-spin' : ''}`} />
                              Odśwież odcinki (TMDB)
                            </button>
                            <button
                              onClick={() => addEpisodeToSeries(s)}
                              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1 rounded-lg transition flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" /> Dodaj odcinek
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-96 overflow-y-auto pr-1">
                          {(s.episodes || []).map((ep) => (
                            <button
                              key={ep.id}
                              onClick={() => toggleEpisodeWatched(s, ep.id)}
                              className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition ${
                                ep.watched
                                  ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-200'
                                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              {ep.watched ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-semibold truncate">S{ep.season}E{ep.number} — {ep.title}</p>
                                <p className="text-[11px] text-slate-500">{ep.releaseDate || 'Brak daty'}</p>
                                {ep.overview && <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">{ep.overview}</p>}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* --- ZAKŁADKA: FILMY --- */}
        {activeTab === 'movies' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Szukaj filmu..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                onClick={() => setShowManualMovieModal(true)}
                className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium px-4 py-2 rounded-xl transition"
              >
                <Plus className="w-4 h-4" /> Dodaj film ręcznie
              </button>
            </div>

            {allUsedTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-400 flex items-center gap-1 mr-1">
                  <Tag className="w-3.5 h-3.5" /> Tagi:
                </span>
                {['Wszystkie', ...allUsedTags].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTagFilter(t)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                      tagFilter === t ? 'bg-violet-600 text-white' : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {t === 'Wszystkie' ? 'Wszystkie' : `#${t}`}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMovies.map((m) => {
                const votes = Array.isArray(m.votes) ? m.votes : [];
                const voted = votes.includes(user.uid);
                const tags = Array.isArray(m.tags) ? m.tags : [];
                return (
                  <div key={m.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between">
                    <div className="p-4 flex gap-3">
                      <button
                        type="button"
                        onClick={() => openTitleCard(m, 'movies')}
                        title="Kliknij plakat, aby otworzyć pełną kartę (obsada i gdzie wypożyczyć)"
                        className="shrink-0 group"
                      >
                        {m.posterUrl ? (
                          <img src={m.posterUrl} alt={m.title} className="w-20 h-28 object-cover rounded-xl shadow group-hover:ring-2 group-hover:ring-emerald-400 transition" />
                        ) : (
                          <div className="w-20 h-28 bg-slate-800 rounded-xl flex items-center justify-center group-hover:ring-2 group-hover:ring-emerald-400 transition">
                            <Film className="w-6 h-6 text-slate-500" />
                          </div>
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openTitleCard(m, 'movies')}
                            className="font-bold text-sm leading-snug text-left hover:text-emerald-400 transition"
                          >
                            {m.title}
                          </button>
                          <button onClick={() => deleteMovie(m.id)} className="text-slate-500 hover:text-rose-400 transition shrink-0">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          {m.platform} • {m.category} • {m.releaseYear} • {m.duration} min
                        </p>
                        {m.notes && <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-2">{m.notes}</p>}
                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {tags.map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => toggleTagOnItem('movies', m, t)}
                                title="Kliknij, aby usunąć tag"
                                className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/30 hover:bg-rose-500/20 hover:text-rose-200 transition"
                              >
                                #{t}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-4 py-3 bg-slate-950/60 border-t border-slate-800 flex items-center justify-between gap-2">
                      <button
                        onClick={() => updateMovieField(m.id, 'watched', !m.watched)}
                        className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition ${
                          m.watched ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {m.watched ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                        {m.watched ? 'Obejrzany' : 'Do obejrzenia'}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openTitleCard(m, 'movies')}
                          title="Obsada, gdzie wypożyczyć i tagi"
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                        {roomCode && (
                          <button
                            onClick={() => toggleVote('movies', m)}
                            className={`px-2 py-1 rounded-lg text-xs flex items-center gap-1 border ${
                              voted ? 'bg-violet-600/30 border-violet-500 text-violet-200' : 'bg-slate-900 border-slate-800 text-slate-400'
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" /> {votes.length}
                          </button>
                        )}
                        {m.trailerUrl && (
                          <a href={m.trailerUrl} target="_blank" rel="noreferrer" className="p-1.5 bg-rose-600/20 text-rose-400 hover:bg-rose-600 hover:text-white rounded-lg" title="Zwiastun YouTube">
                            <Play className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <select
                          value={m.rating || 0}
                          onChange={(e) => updateMovieField(m.id, 'rating', Number(e.target.value))}
                          className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs text-amber-400"
                        >
                          <option value={0}>Oceń</option>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <option key={n} value={n}>★ {n}/10</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* --- ZAKŁADKA: WIECZÓR (REKOMENDACJE TMDB + FILMOWY TINDER + LOSOWANIE) --- */}
        {activeTab === 'tonight' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 w-fit">
              <button
                onClick={() => setTonightSubTab('recs')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  tonightSubTab === 'recs' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-4 h-4" /> Polecane (TMDB)
              </button>
              <button
                onClick={() => setTonightSubTab('tinder')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  tonightSubTab === 'tinder' ? 'bg-gradient-to-r from-pink-600 to-violet-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Flame className="w-4 h-4" /> Filmowy Tinder
                {roomCode && tinderData.matches.length > 0 && (
                  <span className="bg-white/20 text-white text-[11px] px-1.5 py-0.5 rounded-full">
                    {tinderData.matches.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setTonightSubTab('random')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  tonightSubTab === 'random' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Dices className="w-4 h-4" /> Losowanie
              </button>
            </div>

            {tonightSubTab === 'recs' && (
              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                  <h2 className="text-lg font-bold">Co dziś obejrzeć? (TMDB)</h2>
                </div>
                <p className="text-xs text-slate-400">
                  Wybierz szybki preset albo ustaw własne filtry (platforma w Polsce, kraj, gatunek, okres) — bez limitów AI.
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => applyPreset(p)}
                      className="text-xs bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 text-slate-300 px-2.5 py-1.5 rounded-lg transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleGetRecommendations} className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                    <div>
                      <label className="text-[11px] text-slate-400 mb-1 block">Typ</label>
                      <select value={recType} onChange={(e) => setRecType(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs">
                        <option value="Wszystkie">Filmy i seriale</option>
                        <option value="Film">Tylko filmy</option>
                        <option value="Serial">Tylko seriale</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 mb-1 block">Gatunek</label>
                      <select value={recCategory} onChange={(e) => setRecCategory(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs">
                        <option value="Wszystkie">Wg moich ocen / dowolny</option>
                        {Object.keys(CATEGORY_TO_TMDB_GENRE).map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 mb-1 block">Kraj</label>
                      <select value={recCountry} onChange={(e) => setRecCountry(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs">
                        {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 mb-1 block">Platforma (PL)</label>
                      <select value={recPlatform} onChange={(e) => setRecPlatform(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs">
                        <option value="Wszystkie">Dowolna</option>
                        {Object.keys(PLATFORM_TO_TMDB_PROVIDER).map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="text-[11px] text-slate-400 mb-1 block">Okres / Jakość</label>
                      <select value={recEra} onChange={(e) => setRecEra(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs">
                        <option value="Wszystkie">Dowolne lata</option>
                        <option value="new">Nowości (2025–2026)</option>
                        <option value="recent">Ostatnie 5 lat (2021+)</option>
                        <option value="classic">Klasyki (do 2014)</option>
                        <option value="top">Tylko perełki (ocena 8.0+)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={recLoading}
                      className="flex-1 bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-400 hover:to-blue-500 text-white font-semibold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition"
                    >
                      {recLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      Pokaż polecane
                    </button>
                    {recResults.length > 0 && (
                      <button
                        type="button"
                        disabled={recLoading}
                        onClick={() => fetchRecs({ page: recPage >= 5 ? 1 : recPage + 1 })}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium px-4 py-2.5 rounded-xl text-xs transition"
                      >
                        Inne →
                      </button>
                    )}
                  </div>
                </form>

                {recError && <p className="text-xs text-rose-400">{recError}</p>}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {recResults.map((rec) => (
                    <div key={`${rec.mediaType}_${rec.tmdbId}`} className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex gap-3 items-center">
                      {rec.posterUrl ? (
                        <img src={rec.posterUrl} alt={rec.title} className="w-14 h-20 object-cover rounded-lg shrink-0" />
                      ) : (
                        <div className="w-14 h-20 bg-slate-800 rounded-lg flex items-center justify-center shrink-0">
                          <Film className="w-5 h-5 text-slate-500" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400">{rec.type}</span>
                          <span className="text-xs text-slate-400">{rec.releaseYear}</span>
                          {rec.voteAverage > 0 && <span className="text-xs text-amber-400">★ {rec.voteAverage}</span>}
                        </div>
                        <h3 className="font-bold text-sm truncate mt-0.5">{rec.title}</h3>
                        <p className="text-[11px] text-blue-300 truncate">{rec.reason}</p>
                        <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{rec.overview}</p>
                      </div>
                      <div className="flex flex-col gap-1.5 shrink-0">
                        <button
                          onClick={() => handleAddFromTMDB(rec)}
                          disabled={tmdbAddingId === rec.tmdbId}
                          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 transition"
                        >
                          {tmdbAddingId === rec.tmdbId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                          Dodaj
                        </button>
                        <button
                          onClick={() => dismissRec(rec.tmdbId)}
                          title="Nie interesuje mnie"
                          className="bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-800 text-[11px] px-2 py-1 rounded-lg transition"
                        >
                          Odrzuć
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {tonightSubTab === 'tinder' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Flame className="w-5 h-5 text-pink-500" />
                      <h2 className="text-lg font-bold">Filmowy Tinder (Match na wieczór)</h2>
                    </div>
                    {roomCode && (
                      <button
                        onClick={handleResetTinder}
                        title="Zacznij głosowanie od nowa"
                        className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Reset
                      </button>
                    )}
                  </div>

                  {!roomCode ? (
                    <div className="bg-slate-950 border border-violet-500/30 rounded-2xl p-6 text-center space-y-3">
                      <Users className="w-10 h-10 text-violet-400 mx-auto" />
                      <h3 className="font-bold text-base">Dołącz do wspólnego pokoju „Razem”</h3>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        Filmowy Tinder działa w trybie wspólnym dla dwóch osób. Wpiszcie ten sam kod pokoju na dwóch telefonach, przesuwajcie karty i czekajcie na wspólny Match!
                      </p>
                      <button
                        onClick={() => setShowRoomModal(true)}
                        className="bg-violet-600 hover:bg-violet-500 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition"
                      >
                        Utwórz / dołącz do pokoju
                      </button>
                    </div>
                  ) : activeTinderCard ? (
                    <div className="space-y-4">
                      <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                        <div className="relative h-72 sm:h-80 bg-slate-900 flex items-center justify-center overflow-hidden">
                          {activeTinderCard.posterUrl ? (
                            <>
                              <img
                                src={activeTinderCard.posterUrl}
                                alt=""
                                className="absolute inset-0 w-full h-full object-cover blur-xl opacity-30 scale-110"
                              />
                              <img
                                src={activeTinderCard.posterUrl}
                                alt={activeTinderCard.title}
                                className="relative h-full object-contain py-3 drop-shadow-2xl"
                              />
                            </>
                          ) : (
                            <Clapperboard className="w-16 h-16 text-slate-600" />
                          )}
                          <span className="absolute top-3 left-3 bg-slate-950/85 border border-slate-700 text-emerald-400 text-xs font-bold px-2.5 py-1 rounded-lg">
                            {activeTinderCard.mediaLabel} • {activeTinderCard.platform}
                          </span>
                          <span className="absolute top-3 right-3 bg-slate-950/85 border border-slate-700 text-slate-300 text-xs px-2.5 py-1 rounded-lg">
                            Pozostało: {tinderData.deck.length}
                          </span>
                        </div>

                        <div className="p-5 space-y-2">
                          <h3 className="text-xl font-bold">{activeTinderCard.title}</h3>
                          <p className="text-xs text-slate-400">
                            {activeTinderCard.category} • {activeTinderCard.info}
                          </p>
                          {activeTinderCard.notes && (
                            <p className="text-xs text-slate-300 line-clamp-3">{activeTinderCard.notes}</p>
                          )}
                          {activeTinderCard.trailerUrl && (
                            <a
                              href={activeTinderCard.trailerUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs text-rose-400 hover:underline pt-1"
                            >
                              <Play className="w-3.5 h-3.5" /> Zobacz zwiastun przed decyzją
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <button
                          onClick={() => handleTinderSwipe(activeTinderCard, false)}
                          disabled={tinderSwiping}
                          className="bg-slate-950 hover:bg-rose-950/60 border border-rose-500/40 text-rose-400 font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 text-base transition disabled:opacity-50"
                        >
                          <X className="w-6 h-6" /> Nie dziś
                        </button>
                        <button
                          onClick={() => handleTinderSwipe(activeTinderCard, true)}
                          disabled={tinderSwiping}
                          className="bg-gradient-to-r from-pink-600 to-emerald-500 hover:from-pink-500 hover:to-emerald-400 text-white font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 text-base shadow-lg transition disabled:opacity-50"
                        >
                          <Heart className="w-6 h-6 fill-white" /> Oglądamy!
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-8 text-center space-y-3">
                      <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                      <h3 className="font-bold text-base">Oceniliście już wszystkie tytuły w kolejce!</h3>
                      <p className="text-xs text-slate-400">
                        Sprawdź listę wspólnych Matchy obok albo zresetuj karty, aby zagłosować ponownie.
                      </p>
                      <button
                        onClick={handleResetTinder}
                        className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold px-4 py-2 rounded-xl inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Zacznij od nowa
                      </button>
                    </div>
                  )}
                </section>

                <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      <Heart className="w-5 h-5 text-pink-500 fill-pink-500" /> Wasze Matche ({tinderData.matches.length})
                    </h2>
                    {roomCode && <span className="text-xs text-violet-400 font-medium">Pokój: {roomCode}</span>}
                  </div>
                  <p className="text-xs text-slate-400">
                    Tutaj pojawiają się tytuły, przy których obie osoby kliknęły „Oglądamy!”.
                  </p>

                  {tinderData.matches.length === 0 ? (
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-500">
                      Jeszcze brak wspólnych Matchy. Przesuńcie kilka kart w lewo lub w prawo!
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {tinderData.matches.map((m) => (
                        <div key={`${m.colName}_${m.id}`} className="bg-gradient-to-r from-pink-950/30 to-violet-950/30 border border-pink-500/40 rounded-xl p-3 flex items-center gap-3">
                          {m.posterUrl ? (
                            <img src={m.posterUrl} alt={m.title} className="w-12 h-16 object-cover rounded-lg shrink-0" />
                          ) : (
                            <div className="w-12 h-16 bg-slate-800 rounded-lg flex items-center justify-center shrink-0">
                              <Film className="w-5 h-5 text-pink-400" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <span className="text-[10px] uppercase font-bold text-pink-400">Mamy Match! • {m.mediaLabel}</span>
                            <h3 className="font-bold text-sm truncate">{m.title}</h3>
                            <p className="text-xs text-slate-400">{m.platform} • {m.info}</p>
                          </div>
                          {m.trailerUrl && (
                            <a
                              href={m.trailerUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 bg-rose-600/20 text-rose-400 hover:bg-rose-600 hover:text-white rounded-lg transition"
                              title="Zwiastun YouTube"
                            >
                              <Play className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {tonightSubTab === 'random' && (
              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 max-w-2xl">
                <div className="flex items-center gap-2">
                  <Dices className="w-5 h-5 text-amber-400" />
                  <h2 className="text-lg font-bold">Losowanie wieczorne</h2>
                </div>
                <p className="text-xs text-slate-400">Nie możesz się zdecydować? Wylosuj 1 nieobejrzany tytuł ze swojej biblioteki.</p>

                <div className="flex gap-2">
                  <select value={randomPlatform} onChange={(e) => setRandomPlatform(e.target.value)} className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                    <option value="Wszystkie">Wszystkie platformy</option>
                    {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
                  </select>
                  <button onClick={handleRandomPick} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-2 rounded-xl text-sm flex items-center gap-2 transition">
                    <Dices className="w-4 h-4" /> Losuj!
                  </button>
                </div>

                {randomPick && (
                  <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-amber-500/40 rounded-2xl p-5 flex gap-4 items-center">
                    {randomPick.posterUrl ? (
                      <img src={randomPick.posterUrl} alt={randomPick.title} className="w-20 h-28 object-cover rounded-xl shadow-lg" />
                    ) : (
                      <div className="w-20 h-28 bg-slate-800 rounded-xl flex items-center justify-center">
                        <Clapperboard className="w-7 h-7 text-amber-400" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] uppercase font-bold text-amber-400">Wylosowano na dziś</span>
                      <h3 className="text-lg font-bold mt-0.5">{randomPick.title}</h3>
                      <p className="text-xs text-slate-400 mt-1">{randomPick.mediaLabel} • {randomPick.platform} • {randomPick.info}</p>
                      {randomPick.trailerUrl && (
                        <a href={randomPick.trailerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-rose-400 hover:underline mt-2">
                          <Play className="w-4 h-4" /> Obejrzyj zwiastun
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        )}

        {/* --- ZAKŁADKA: PLANER --- */}
        {activeTab === 'planner' && (
          <div className="space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPlanner.title.trim()) return;
                addPlannerItem(newPlanner);
                setNewPlanner({ title: '', type: 'Serial', platform: 'Netflix', releaseDate: TODAY_ISO, note: '' });
              }}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-5 gap-3"
            >
              <input
                type="text"
                required
                placeholder="Tytuł premiery / wydarzenia..."
                value={newPlanner.title}
                onChange={(e) => setNewPlanner({ ...newPlanner, title: e.target.value })}
                className="sm:col-span-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
              />
              <select value={newPlanner.platform} onChange={(e) => setNewPlanner({ ...newPlanner, platform: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <input type="date" value={newPlanner.releaseDate} onChange={(e) => setNewPlanner({ ...newPlanner, releaseDate: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl px-4 py-2 text-sm transition flex items-center justify-center gap-1">
                <CalendarPlus className="w-4 h-4" /> Dodaj
              </button>
            </form>

            <section className="space-y-3">
              <h2 className="text-base font-bold text-amber-400 flex items-center gap-2">
                <Clock className="w-4 h-4" /> Już wyszło, do nadrobienia ({plannerSections.overdue.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {plannerSections.overdue.slice(0, 20).map((item) => (
                  <div key={item.id} className="bg-amber-950/20 border border-amber-500/30 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{item.title}</p>
                      <p className="text-xs text-slate-400">{item.platform} • Premiera: {item.releaseDate}</p>
                      {item.note && <p className="text-[11px] text-amber-300/80 mt-0.5 truncate">{item.note}</p>}
                    </div>
                    {item.isCustom ? (
                      <button onClick={() => deletePlannerItem(item.id)} className="text-slate-500 hover:text-rose-400 p-1.5 shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : (
                      <button onClick={() => toggleEpisodeWatched(item.series, item.episodeId)} className="bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-xs font-medium px-3 py-1.5 rounded-lg transition shrink-0">
                        Obejrzane
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-base font-bold text-violet-300 flex items-center gap-2">
                <CalendarClock className="w-4 h-4" /> Nadchodzące premiery ({plannerSections.upcoming.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {plannerSections.upcoming.slice(0, 20).map((item) => (
                  <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm truncate">{item.title}</p>
                      <p className="text-xs text-slate-400">{item.platform} • Premiera: <span className="text-violet-300">{item.releaseDate}</span></p>
                      {item.note && <p className="text-[11px] text-slate-500 mt-0.5 truncate">{item.note}</p>}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={buildGoogleCalendarUrl(item)}
                        target="_blank"
                        rel="noreferrer"
                        title="Dodaj do Kalendarza Google"
                        className="text-[11px] bg-blue-600/15 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/30 px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition"
                      >
                        <ExternalLink className="w-3 h-3" /> Google
                      </a>
                      <button
                        onClick={() => downloadICS(item)}
                        title="Pobierz plik .ics (Apple Calendar / iPhone / Outlook)"
                        className="text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition"
                      >
                        <Download className="w-3 h-3" /> .ics
                      </button>
                      {item.isCustom && (
                        <button onClick={() => deletePlannerItem(item.id)} className="text-slate-500 hover:text-rose-400 p-1.5">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* --- MODAL: PEŁNA KARTA TYTUŁU (OBSADA + GDZIE OBEJRZEĆ/WYPOŻYCZYĆ + TAGI) --- */}
      {titleCardState && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-bold truncate pr-4">
                {titleCardState.data?.title || titleCardState.item.title}
              </h2>
              <button onClick={() => setTitleCardState(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {titleCardState.loading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-400 text-sm">
                  <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
                  Pobieram obsadę i dostępność VOD w Polsce z TMDB...
                </div>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row gap-5">
                    {(titleCardState.data?.posterUrl || titleCardState.item.posterUrl) ? (
                      <img
                        src={titleCardState.data?.posterUrl || titleCardState.item.posterUrl}
                        alt={titleCardState.item.title}
                        className="w-32 h-48 object-cover rounded-xl shadow-lg shrink-0 mx-auto sm:mx-0"
                      />
                    ) : (
                      <div className="w-32 h-48 bg-slate-800 rounded-xl flex items-center justify-center shrink-0 mx-auto sm:mx-0">
                        <Film className="w-8 h-8 text-slate-500" />
                      </div>
                    )}

                    <div className="space-y-2.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                          {titleCardState.mediaType === 'tv' ? 'Serial' : 'Film'}
                        </span>
                        {titleCardState.data?.releaseYear && (
                          <span className="text-slate-400">{titleCardState.data.releaseYear}</span>
                        )}
                        {titleCardState.data?.runtimeInfo && (
                          <span className="text-slate-400">• {titleCardState.data.runtimeInfo}</span>
                        )}
                        {titleCardState.data?.voteAverage > 0 && (
                          <span className="text-amber-400 font-semibold">★ {titleCardState.data.voteAverage} (TMDB)</span>
                        )}
                      </div>

                      {titleCardState.data?.tagline && (
                        <p className="text-xs italic text-slate-400">„{titleCardState.data.tagline}”</p>
                      )}

                      <p className="text-xs text-slate-300 leading-relaxed">
                        {titleCardState.data?.overview || titleCardState.item.notes || 'Brak opisu.'}
                      </p>

                      {titleCardState.error && (
                        <p className="text-xs text-rose-400">{titleCardState.error}</p>
                      )}

                      {(titleCardState.data?.trailerUrl || titleCardState.item.trailerUrl) && (
                        <a
                          href={titleCardState.data?.trailerUrl || titleCardState.item.trailerUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-semibold px-3.5 py-2 rounded-xl transition"
                        >
                          <Play className="w-3.5 h-3.5" /> Obejrzyj zwiastun na YouTube
                        </a>
                      )}
                    </div>
                  </div>

                  {titleCardState.data?.providersPL && (
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                          Gdzie obejrzeć w Polsce (TMDB / JustWatch)
                        </h3>
                        {titleCardState.data.providersPL.link && (
                          <a
                            href={titleCardState.data.providersPL.link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-blue-400 hover:underline flex items-center gap-1"
                          >
                            Szczegóły <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      {titleCardState.data.providersPL.flatrate.length === 0 &&
                      titleCardState.data.providersPL.rent.length === 0 &&
                      titleCardState.data.providersPL.buy.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          Brak informacji o oficjalnej dostępności VOD w Polsce w bazie TMDB.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {titleCardState.data.providersPL.flatrate.length > 0 && (
                            <div>
                              <p className="text-[11px] text-slate-400 mb-1.5">W abonamencie:</p>
                              <div className="flex flex-wrap gap-2">
                                {titleCardState.data.providersPL.flatrate.map((p) => (
                                  <div key={p.id} className="flex items-center gap-1.5 bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-xs">
                                    {p.logoUrl && <img src={p.logoUrl} alt={p.name} className="w-5 h-5 rounded" />}
                                    <span>{p.name}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {titleCardState.data.providersPL.rent.length > 0 && (
                            <div>
                              <p className="text-[11px] text-slate-400 mb-1.5">Do wypożyczenia:</p>
                              <div className="flex flex-wrap gap-2">
                                {titleCardState.data.providersPL.rent.map((p) => (
                                  <div key={p.id} className="flex items-center gap-1.5 bg-slate-900 border border-amber-500/30 rounded-lg px-2 py-1 text-xs">
                                    {p.logoUrl && <img src={p.logoUrl} alt={p.name} className="w-5 h-5 rounded" />}
                                    <span>{p.name}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {titleCardState.data.providersPL.buy.length > 0 && (
                            <div>
                              <p className="text-[11px] text-slate-400 mb-1.5">Do kupienia:</p>
                              <div className="flex flex-wrap gap-2">
                                {titleCardState.data.providersPL.buy.map((p) => (
                                  <div key={p.id} className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs">
                                    {p.logoUrl && <img src={p.logoUrl} alt={p.name} className="w-5 h-5 rounded" />}
                                    <span>{p.name}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {titleCardState.data?.cast?.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Główna obsada</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {titleCardState.data.cast.map((actor) => (
                          <div key={actor.id} className="bg-slate-950 border border-slate-800 rounded-xl p-2 flex items-center gap-2.5">
                            {actor.profileUrl ? (
                              <img src={actor.profileUrl} alt={actor.name} className="w-10 h-10 object-cover rounded-full shrink-0" />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center shrink-0 text-xs font-bold text-slate-400">
                                {actor.name.slice(0, 1)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{actor.name}</p>
                              <p className="text-[10px] text-slate-400 truncate">{actor.character}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-violet-400 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" /> Twoje kolekcje / tagi
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTED_TAGS.map((t) => {
                        const active = (titleCardState.item.tags || []).includes(t);
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => toggleTagOnItem(titleCardState.colName, titleCardState.item, t)}
                            className={`text-xs px-2.5 py-1 rounded-lg border transition ${
                              active
                                ? 'bg-violet-600/30 border-violet-500 text-violet-200'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {t}
                          </button>
                        );
                      })}
                      {(titleCardState.item.tags || [])
                        .filter((t) => !SUGGESTED_TAGS.includes(t))
                        .map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => toggleTagOnItem(titleCardState.colName, titleCardState.item, t)}
                            className="text-xs px-2.5 py-1 rounded-lg border bg-violet-600/30 border-violet-500 text-violet-200"
                          >
                            × {t}
                          </button>
                        ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!customTagInput.trim()) return;
                        addCustomTagToItem(titleCardState.colName, titleCardState.item, customTagInput);
                        setCustomTagInput('');
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        placeholder="Wpisz własny tag (np. Jesienne wieczory)..."
                        value={customTagInput}
                        onChange={(e) => setCustomTagInput(e.target.value)}
                        className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-violet-500"
                      />
                      <button type="submit" className="bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition">
                        Dodaj tag
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: IMPORT / EKSPORT BIBLIOTEKI (JSON / CSV) --- */}
      {showBackupModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-400" /> Import / Eksport biblioteki
              </h2>
              <button onClick={() => setShowBackupModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Eksport (Kopia zapasowa)</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={handleExportJSON}
                  className="bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 rounded-xl p-3.5 text-left space-y-1 transition"
                >
                  <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-sm">
                    <Download className="w-4 h-4" /> Pełny JSON
                  </div>
                  <p className="text-[11px] text-slate-400">Wszystkie odcinki, oceny, tagi i planer.</p>
                </button>
                <button
                  onClick={handleExportCSV}
                  className="bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/50 rounded-xl p-3.5 text-left space-y-1 transition"
                >
                  <div className="flex items-center gap-1.5 text-blue-400 font-semibold text-sm">
                    <Download className="w-4 h-4" /> Excel (CSV)
                  </div>
                  <p className="text-[11px] text-slate-400">Tabela do otwarcia w Excelu / Sheets.</p>
                </button>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-4 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Import z pliku (.json lub .csv)</p>
              <p className="text-xs text-slate-400">
                Możesz wgrać wcześniej pobraną kopię <strong>.json</strong> albo plik <strong>.csv</strong> z Excela (wymagana kolumna <em>Tytuł</em>; opcjonalnie <em>Typ, Platforma, Kategoria, Status, Ocena, Tagi</em>). Duplikaty zostaną pominięte.
              </p>
              <label className="w-full cursor-pointer bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 font-semibold py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition">
                {importLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Importuję dane...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" /> Wybierz plik JSON lub CSV
                  </>
                )}
                <input
                  type="file"
                  accept=".json,.csv,.txt"
                  disabled={importLoading}
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: MAMY MATCH! (TINDER) --- */}
      {tinderMatchModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-gradient-to-b from-slate-900 to-slate-950 border border-pink-500/50 rounded-3xl p-6 text-center shadow-2xl space-y-4">
            <div className="w-14 h-14 rounded-full bg-pink-500/20 border border-pink-500/50 flex items-center justify-center mx-auto">
              <Heart className="w-8 h-8 text-pink-500 fill-pink-500 animate-pulse" />
            </div>
            <div>
              <p className="text-xs uppercase font-bold tracking-widest text-pink-400">Mamy Match!</p>
              <h2 className="text-2xl font-bold mt-1">{tinderMatchModal.title}</h2>
              <p className="text-xs text-slate-400 mt-1">
                {tinderMatchModal.mediaLabel} • {tinderMatchModal.platform}
              </p>
            </div>
            {tinderMatchModal.posterUrl && (
              <img
                src={tinderMatchModal.posterUrl}
                alt={tinderMatchModal.title}
                className="w-36 h-52 object-cover rounded-2xl mx-auto shadow-2xl border border-slate-700"
              />
            )}
            <div className="flex flex-col gap-2 pt-2">
              {tinderMatchModal.trailerUrl && (
                <a
                  href={tinderMatchModal.trailerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-rose-600 hover:bg-rose-500 text-white font-semibold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition"
                >
                  <Play className="w-4 h-4" /> Obejrzyj zwiastun
                </a>
              )}
              <button
                onClick={() => setTinderMatchModal(null)}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl text-sm transition"
              >
                Super, oglądamy!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: WYSZUKIWARKA TMDB --- */}
      {showTMDBModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Film className="w-5 h-5 text-emerald-400" /> Wyszukaj w TMDB (plakaty i odcinki)
              </h2>
              <button onClick={() => setShowTMDBModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTMDBSearch} className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Wpisz tytuł filmu lub serialu (np. Dexter, Diuna, Severance)..."
                value={tmdbQuery}
                onChange={(e) => setTmdbQuery(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={tmdbLoading}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-xl text-sm flex items-center gap-2"
              >
                {tmdbLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Szukaj
              </button>
            </form>

            {tmdbError && <p className="text-xs text-rose-400">{tmdbError}</p>}

            <div className="overflow-y-auto space-y-2.5 pr-1">
              {tmdbResults.map((item) => (
                <div key={`${item.mediaType}_${item.tmdbId}`} className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
                  {item.posterUrl ? (
                    <img src={item.posterUrl} alt={item.title} className="w-14 h-20 object-cover rounded-lg shrink-0" />
                  ) : (
                    <div className="w-14 h-20 bg-slate-800 rounded-lg flex items-center justify-center shrink-0">
                      <Film className="w-5 h-5 text-slate-500" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400">
                        {item.mediaType === 'tv' ? 'Serial' : 'Film'}
                      </span>
                      <span className="text-xs text-slate-400">{item.releaseYear}</span>
                      {item.voteAverage > 0 && <span className="text-xs text-amber-400">★ {item.voteAverage}</span>}
                    </div>
                    <h3 className="font-bold text-sm truncate mt-0.5">{item.title}</h3>
                    <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{item.overview || 'Brak opisu po polsku.'}</p>
                  </div>
                  <button
                    onClick={() => handleAddFromTMDB(item)}
                    disabled={tmdbAddingId === item.tmdbId}
                    className="shrink-0 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1"
                  >
                    {tmdbAddingId === item.tmdbId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    Dodaj
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: WSPÓLNY POKÓJ --- */}
      {showRoomModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Users className="w-5 h-5 text-violet-400" /> Wspólna lista (dla 2 osób)
              </h2>
              <button onClick={() => setShowRoomModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Wpisz dowolny kod pokoju (np. <strong>RAZEM2026</strong>). Gdy druga osoba wpisze ten sam kod na swoim telefonie, będziecie widzieć wspólną bibliotekę, głosować (👍) i używać Filmowego Tindera.
            </p>
            <form onSubmit={joinRoom} className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Kod pokoju (np. RAZEM2026)"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm uppercase"
              />
              <button type="submit" className="bg-violet-600 hover:bg-violet-500 text-white font-semibold px-4 py-2 rounded-xl text-sm">
                Dołącz
              </button>
            </form>
            {roomCode && (
              <button onClick={leaveRoom} className="w-full bg-slate-800 hover:bg-slate-700 text-rose-300 text-xs font-semibold py-2.5 rounded-xl">
                Opuść pokój ({roomCode}) i wróć do prywatnej listy
              </button>
            )}
          </div>
        </div>
      )}

      {/* --- MODAL: HYBRYDOWE SPRAWDZANIE NOWEGO SEZONU (TMDB + AI NA ŻĄDANIE Z CACHE) --- */}
      {seasonCheckResult && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400" /> {seasonCheckResult.series.title}
              </h3>
              <button onClick={() => setSeasonCheckResult(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">Oficjalny status (TMDB)</span>
              <p className="font-bold text-slate-100 text-sm">{seasonCheckResult.headline}</p>
              <p className="text-xs text-slate-300">{seasonCheckResult.details}</p>
              {seasonCheckResult.releaseDate && (
                <p className="text-xs text-amber-400 font-medium">Data w TMDB: {seasonCheckResult.releaseDate}</p>
              )}
            </div>

            <div className="bg-slate-950 border border-blue-800/50 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase font-bold tracking-wider text-blue-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Newsy z sieci (AI)
                </span>
                {seasonCheckResult.aiNews?.checkedAt && (
                  <span className="text-[11px] text-slate-500">
                    Zapisano w bazie: {seasonCheckResult.aiNews.checkedAt}
                  </span>
                )}
              </div>

              {seasonCheckResult.aiNews ? (
                <div className="space-y-1.5">
                  <p className="font-bold text-blue-300 text-sm">{seasonCheckResult.aiNews.headline}</p>
                  <p className="text-xs text-slate-300">{seasonCheckResult.aiNews.details}</p>
                  {seasonCheckResult.aiNews.releaseDate && (
                    <p className="text-xs text-amber-400 font-medium">
                      Przewidywana data (AI): {seasonCheckResult.aiNews.releaseDate}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Kliknij poniżej, aby jednorazowo sprawdzić zapowiedzi, wywiady i plotki o kolejnym sezonie. Wynik zapisze się w bazie danych.
                </p>
              )}

              {aiNewsError && <p className="text-xs text-rose-400">{aiNewsError}</p>}

              <button
                onClick={handleCheckSeasonAI}
                disabled={aiNewsLoading}
                className="w-full bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/40 font-semibold py-2 rounded-xl text-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {aiNewsLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Szukam newsów (AI)...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    {seasonCheckResult.aiNews ? 'Odśwież newsy w sieci (AI)' : 'Sprawdź newsy w sieci (AI)'}
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {(seasonCheckResult.hasUpdate || seasonCheckResult.aiNews?.hasUpdate) && (
                <button
                  onClick={() => {
                    const useAI = !seasonCheckResult.releaseDate && seasonCheckResult.aiNews?.releaseDate;
                    addPlannerItem({
                      title:
                        (useAI ? seasonCheckResult.aiNews.suggestedPlannerTitle : seasonCheckResult.suggestedPlannerTitle) ||
                        `${seasonCheckResult.series.title} — nowy sezon`,
                      type: 'Serial',
                      platform: seasonCheckResult.series.platform,
                      releaseDate:
                        seasonCheckResult.releaseDate || seasonCheckResult.aiNews?.releaseDate || TODAY_ISO,
                      note: useAI ? seasonCheckResult.aiNews.headline : seasonCheckResult.headline,
                      source: useAI ? 'Gemini AI' : 'TMDB'
                    });
                    setSeasonCheckResult(null);
                  }}
                  className="flex-1 bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2 rounded-xl text-sm flex items-center justify-center gap-1.5"
                >
                  <CalendarPlus className="w-4 h-4" /> Dodaj do planera
                </button>
              )}
              <button onClick={() => setSeasonCheckResult(null)} className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2 rounded-xl text-sm">
                Zamknij
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: RĘCZNE DODAWANIE SERIALU --- */}
      {showManualSeriesModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={addManualSeries} className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-bold text-lg">Dodaj serial</h2>
              <button type="button" onClick={() => setShowManualSeriesModal(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input type="text" required placeholder="Tytuł serialu" value={newSeries.title} onChange={(e) => setNewSeries({ ...newSeries, title: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <select value={newSeries.platform} onChange={(e) => setNewSeries({ ...newSeries, platform: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
              </select>
              <select value={newSeries.category} onChange={(e) => setNewSeries({ ...newSeries, category: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-400">Sezon</label>
                <input type="number" min={1} value={newSeries.season} onChange={(e) => setNewSeries({ ...newSeries, season: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-sm" />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Odcinków</label>
                <input type="number" min={1} value={newSeries.episodeCount} onChange={(e) => setNewSeries({ ...newSeries, episodeCount: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-sm" />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Min / odc.</label>
                <input type="number" min={10} value={newSeries.episodeDuration} onChange={(e) => setNewSeries({ ...newSeries, episodeDuration: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-sm" />
              </div>
            </div>
            <input type="date" value={newSeries.releaseDate} onChange={(e) => setNewSeries({ ...newSeries, releaseDate: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
            <textarea placeholder="Uwagi (opcjonalnie)" value={newSeries.notes} onChange={(e) => setNewSeries({ ...newSeries, notes: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm h-20" />
            <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl text-sm">
              Zapisz serial
            </button>
          </form>
        </div>
      )}

      {/* --- MODAL: RĘCZNE DODAWANIE FILMU --- */}
      {showManualMovieModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={addManualMovie} className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-bold text-lg">Dodaj film</h2>
              <button type="button" onClick={() => setShowManualMovieModal(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input type="text" required placeholder="Tytuł filmu" value={newMovie.title} onChange={(e) => setNewMovie({ ...newMovie, title: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <select value={newMovie.platform} onChange={(e) => setNewMovie({ ...newMovie, platform: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
              </select>
              <select value={newMovie.category} onChange={(e) => setNewMovie({ ...newMovie, category: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="Rok (np. 2026)" value={newMovie.releaseYear} onChange={(e) => setNewMovie({ ...newMovie, releaseYear: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <input type="number" placeholder="Czas (min)" value={newMovie.duration} onChange={(e) => setNewMovie({ ...newMovie, duration: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
            </div>
            <textarea placeholder="Uwagi (opcjonalnie)" value={newMovie.notes} onChange={(e) => setNewMovie({ ...newMovie, notes: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm h-20" />
            <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl text-sm">
              Zapisz film
            </button>
          </form>
        </div>
      )}
    </div>
  );
}