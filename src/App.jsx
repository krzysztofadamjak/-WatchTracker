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
  CalendarPlus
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

// --- PRZYKŁADOWE DANE Z EXCELA ---
const SAMPLE_SERIES = [
  {
    title: 'Dexter: Zmartwychwstanie s2',
    platform: 'CANAL+',
    category: 'Kryminał',
    rating: 9,
    episodeDuration: 52,
    notes: 'Kontynuacja hitowej serii o Dexterze.',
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

// --- GEMINI API: AUTO-DISCOVERY + SMART FALLBACK ---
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
      console.log('Wykryte modele Gemini dla Twojego klucza:', cachedGeminiModels);
      return cachedGeminiModels;
    }
  } catch (err) {
    console.warn('Nie udało się pobrać listy modeli, używam listy zapasowej:', err);
  }

  return ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-pro'];
}

async function callGeminiSmart(userPrompt, systemInstructionText) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Brak klucza VITE_GEMINI_API_KEY w ustawieniach Vercel.');
  }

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

        if (res.status === 404 || res.status === 429) {
          console.warn(`Model ${model} zwrócił ${res.status}, próbuję kolejny...`);
          break;
        }

        if (!res.ok) {
          console.warn(`Model ${model} zwrócił ${res.status}, próbuję tryb bez narzędzi...`);
          continue;
        }

        const data = await res.json();
        const text =
          data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || '')
            .join('')
            .trim() || '';

        if (text) {
          console.log(`Sukces! Odpowiedź z modelu: ${model}`);
          return text;
        }
      } catch (err) {
        console.warn(`Błąd sieci dla modelu ${model}:`, err);
      }
    }
  }

  throw new Error('Żaden z dostępnych modeli Gemini nie odpowiedział poprawnie.');
}

async function fetchMediaInfoWithAI(query) {
  const systemInstruction = `Jesteś ekspertem filmowo-serialowym. Wyszukaj dokładne informacje o podanym tytule (serialu lub filmie) i zwróć WYŁĄCZNIE poprawny obiekt JSON bez żadnego dodatkowego tekstu, markdown ani backticks.
Format JSON:
{
  "title": "Oficjalny polski lub oryginalny tytuł",
  "type": "Serial" lub "Film",
  "platform": "Netflix" | "HBO Max" | "CANAL+" | "Prime Video" | "Disney+" | "Apple TV+" | "Vider" | "Inna",
  "category": "Kryminał" | "Dramat" | "Komedia" | "Dokument" | "Thriller" | "Sci-Fi" | "Akcja" | "Inna",
  "seasons": liczba (dla filmu 1),
  "episodes": liczba (dla filmu 1),
  "duration": liczba minut (średni czas odcinka lub filmu),
  "releaseYear": "YYYY",
  "description": "Krótki opis 1-2 zdania po polsku",
  "seasonStatus": "Informacja czy jest nowy sezon lub kiedy planowana jest premiera po polsku",
  "upcomingDate": "YYYY-MM-DD jeśli znana przyszła premiera, w przeciwnym razie pusty string"
}`;

  const rawText = await callGeminiSmart(
    `Znajdź informacje o tytule: "${query}". Dzisiejsza data to ${TODAY_ISO}.`,
    systemInstruction
  );

  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Nie udało się odczytać danych JSON z odpowiedzi AI.');
  return JSON.parse(jsonMatch[0]);
}

async function checkNewSeasonWithAI(title) {
  const systemInstruction = `Sprawdź aktualny status kontynuacji serialu "${title}" (dzisiejsza data to ${TODAY_ISO}). Zwróć WYŁĄCZNIE poprawny obiekt JSON bez żadnego dodatkowego tekstu:
{
  "hasUpdate": true lub false,
  "headline": "Krótki nagłówek po polsku (np. Potwierdzony sezon 3 / Brak informacji o nowym sezonie)",
  "details": "1-2 zdania wyjaśnienia po polsku",
  "releaseDate": "YYYY-MM-DD jeśli znana przybliżona lub dokładna przyszła data, w przeciwnym razie pusty string",
  "suggestedPlannerTitle": "Np. ${title} — premiera nowego sezonu"
}`;

  const rawText = await callGeminiSmart(
    `Sprawdź czy serial "${title}" ma nowy sezon albo kiedy będzie jego premiera.`,
    systemInstruction
  );

  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Nie udało się odczytać odpowiedzi AI.');
  return JSON.parse(jsonMatch[0]);
}

// --- KOMPONENT GŁÓWNY ---
export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState('dashboard');
  const [seriesList, setSeriesList] = useState([]);
  const [moviesList, setMoviesList] = useState([]);
  const [plannerList, setPlannerList] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Filtry
  const [platformFilter, setPlatformFilter] = useState('Wszystkie');
  const [statusFilter, setStatusFilter] = useState('Wszystkie');
  const [searchQuery, setSearchQuery] = useState('');

  // Rozwinięte seriale
  const [expandedSeriesId, setExpandedSeriesId] = useState(null);

  // Modale i powiadomienia
  const [showAIModal, setShowAIModal] = useState(false);
  const [showManualSeriesModal, setShowManualSeriesModal] = useState(false);
  const [showManualMovieModal, setShowManualMovieModal] = useState(false);
  const [toast, setToast] = useState(null);

  // AI stany
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState('');

  // Sprawdzanie nowego sezonu
  const [seasonCheckLoadingId, setSeasonCheckLoadingId] = useState(null);
  const [seasonCheckResult, setSeasonCheckResult] = useState(null);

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
    const seriesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'series');
    const moviesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'movies');
    const plannerRef = collection(db, 'artifacts', appId, 'users', user.uid, 'planner');

    const unsubSeries = onSnapshot(
      seriesRef,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setSeriesList(items);
        setDataLoading(false);
      },
      (err) => {
        console.error(err);
        setDataLoading(false);
      }
    );

    const unsubMovies = onSnapshot(
      moviesRef,
      (snap) => {
        setMoviesList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error(err)
    );

    const unsubPlanner = onSnapshot(
      plannerRef,
      (snap) => {
        setPlannerList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error(err)
    );

    return () => {
      unsubSeries();
      unsubMovies();
      unsubPlanner();
    };
  }, [user]);

  // --- HANDLERY LOGOWANIA ---
  const handleGoogleLogin = async () => {
    setAuthError('');
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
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
    } catch (err) {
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
    } catch (err) {
      setAuthError('Nie udało się uruchomić sesji gościa.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  // --- ŁADOWANIE PRZYKŁADOWYCH DANYCH ---
  const loadSampleData = async () => {
    if (!user) return;
    try {
      for (const s of SAMPLE_SERIES) {
        await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'series'), s);
      }
      for (const m of SAMPLE_MOVIES) {
        await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'movies'), m);
      }
      for (const p of SAMPLE_PLANNER) {
        await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'planner'), p);
      }
      showToast('Przykładowa lista została załadowana!');
    } catch (err) {
      showToast('Błąd podczas ładowania danych.', 'error');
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

    await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'series'), {
      title: newSeries.title.trim(),
      platform: newSeries.platform,
      category: newSeries.category,
      episodeDuration: Number(newSeries.episodeDuration) || 45,
      rating: Number(newSeries.rating) || 0,
      notes: newSeries.notes,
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
    await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'series', series.id), {
      episodes: updatedEpisodes
    });
  };

  const markNextEpisodeWatched = async (series) => {
    const stats = getSeriesStats(series);
    if (!stats.nextEpisode) return;
    await toggleEpisodeWatched(series, stats.nextEpisode.id);
    showToast(`Oznaczono jako obejrzany: ${series.title} — odc. ${stats.nextEpisode.number}`);
  };

  const markSeasonWatched = async (series, seasonNum, watchedVal) => {
    if (!user) return;
    const updatedEpisodes = series.episodes.map((ep) =>
      ep.season === seasonNum ? { ...ep, watched: watchedVal } : ep
    );
    await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'series', series.id), {
      episodes: updatedEpisodes
    });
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
    await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'series', series.id), {
      episodes: updated
    });
    showToast(`Dodano odcinek ${nextNum} do ${series.title}`);
  };

  const updateSeriesField = async (seriesId, field, value) => {
    if (!user) return;
    await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'series', seriesId), {
      [field]: value
    });
  };

  const deleteSeries = async (seriesId) => {
    if (!user) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'series', seriesId));
    showToast('Usunięto serial.');
  };

  // --- OPERACJE NA FILMACH ---
  const addManualMovie = async (e) => {
    e.preventDefault();
    if (!user || !newMovie.title.trim()) return;
    await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'movies'), {
      ...newMovie,
      title: newMovie.title.trim(),
      duration: Number(newMovie.duration) || 120,
      rating: Number(newMovie.rating) || 0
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
    await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'movies', movieId), {
      [field]: value
    });
  };

  const deleteMovie = async (movieId) => {
    if (!user) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'movies', movieId));
    showToast('Usunięto film.');
  };

  // --- OPERACJE NA PLANERZE ---
  const addPlannerItem = async (item) => {
    if (!user) return;
    await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'planner'), {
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
    await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'planner', id));
    showToast('Usunięto wpis z planera.');
  };

  // --- AI HANDLERY ---
  const handleAISearch = async (e) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    setAiLoading(true);
    setAiError('');
    setAiResult(null);
    try {
      const data = await fetchMediaInfoWithAI(aiQuery.trim());
      setAiResult(data);
    } catch (err) {
      console.error('Błąd Gemini AI:', err);
      setAiError(err.message || 'Nie udało się pobrać danych z Gemini AI. Spróbuj ponownie.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveAIResult = async () => {
    if (!user || !aiResult) return;
    if (aiResult.type === 'Film') {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'movies'), {
        title: aiResult.title,
        platform: PLATFORMS.includes(aiResult.platform) ? aiResult.platform : 'Inna',
        category: CATEGORIES.includes(aiResult.category) ? aiResult.category : 'Inna',
        releaseYear: aiResult.releaseYear || '',
        duration: Number(aiResult.duration) || 120,
        rating: 0,
        watched: false,
        notes: aiResult.description || ''
      });
      showToast(`Dodano film "${aiResult.title}" z AI!`);
    } else {
      const epCount = Math.min(50, Math.max(1, Number(aiResult.episodes) || 8));
      const seasonsCount = Math.max(1, Number(aiResult.seasons) || 1);
      const epsPerSeason = Math.max(1, Math.ceil(epCount / seasonsCount));
      const episodes = Array.from({ length: epCount }, (_, i) => {
        const seasonNum = Math.min(seasonsCount, Math.floor(i / epsPerSeason) + 1);
        const epNum = (i % epsPerSeason) + 1;
        return {
          id: `ep_${Date.now()}_${i + 1}`,
          season: seasonNum,
          number: epNum,
          title: `Odcinek ${epNum}`,
          releaseDate: aiResult.upcomingDate || TODAY_ISO,
          watched: false
        };
      });

      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'series'), {
        title: aiResult.title,
        platform: PLATFORMS.includes(aiResult.platform) ? aiResult.platform : 'Inna',
        category: CATEGORIES.includes(aiResult.category) ? aiResult.category : 'Inna',
        episodeDuration: Number(aiResult.duration) || 45,
        rating: 0,
        notes: `${aiResult.description || ''} ${aiResult.seasonStatus ? `| ${aiResult.seasonStatus}` : ''}`.trim(),
        episodes
      });
      showToast(`Dodano serial "${aiResult.title}" (${epCount} odc.) z AI!`);
    }
    setShowAIModal(false);
    setAiResult(null);
    setAiQuery('');
  };

  const handleCheckNewSeason = async (series) => {
    setSeasonCheckLoadingId(series.id);
    try {
      const res = await checkNewSeasonWithAI(series.title);
      setSeasonCheckResult({ series, ...res });
    } catch (err) {
      console.error('Błąd sprawdzania sezonu:', err);
      showToast('Nie udało się sprawdzić statusu nowego sezonu.', 'error');
    } finally {
      setSeasonCheckLoadingId(null);
    }
  };

  // --- STATYSTYKI I DANE DO WYKRESÓW ---
  const filteredSeries = useMemo(() => {
    return seriesList.filter((s) => {
      const stats = getSeriesStats(s);
      if (platformFilter !== 'Wszystkie' && s.platform !== platformFilter) return false;
      if (statusFilter !== 'Wszystkie' && stats.status !== statusFilter) return false;
      if (searchQuery && !s.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [seriesList, platformFilter, statusFilter, searchQuery]);

  const filteredMovies = useMemo(() => {
    return moviesList.filter((m) => {
      if (platformFilter !== 'Wszystkie' && m.platform !== platformFilter) return false;
      if (searchQuery && !m.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [moviesList, platformFilter, searchQuery]);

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

    const overdue = combined.filter((i) => i.releaseDate <= TODAY_ISO);
    const upcoming = combined.filter((i) => i.releaseDate > TODAY_ISO);
    return { overdue, upcoming };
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
              <h1 className="text-2xl font-bold tracking-tight">WatchTracker AI</h1>
              <p className="text-xs text-slate-400">Twój inteligentny tracker filmów i seriali</p>
            </div>
          </div>

          <button
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-100 text-slate-900 font-semibold py-2.5 px-4 rounded-xl transition mb-4 shadow"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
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
              className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition ${
                authMode === 'login' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Zaloguj się
            </button>
            <button
              onClick={() => setAuthMode('register')}
              className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition ${
                authMode === 'register' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Zarejestruj się
            </button>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-3">
            <input
              type="email"
              required
              placeholder="Adres email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
            />
            <input
              type="password"
              required
              placeholder="Hasło"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
            />
            {authError && (
              <p className="text-xs text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> {authError}
              </p>
            )}
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-400 hover:to-blue-500 text-white font-semibold py-2.5 rounded-xl transition shadow-lg"
            >
              {authMode === 'login' ? 'Wejdź do aplikacji' : 'Utwórz konto'}
            </button>
          </form>

          <button
            onClick={handleGuestLogin}
            className="w-full mt-4 text-xs text-slate-400 hover:text-emerald-400 transition"
          >
            Wypróbuj bez rejestracji (tryb gościa)
          </button>
        </div>
      </div>
    );
  }

  // --- GŁÓWNY INTERFEJS APLIKACJI ---
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* TOAST */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-2 text-sm font-medium transition ${
            toast.type === 'error'
              ? 'bg-rose-950/90 border-rose-700 text-rose-200'
              : 'bg-emerald-950/90 border-emerald-700 text-emerald-200'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      {/* NAGŁÓWEK */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center shadow">
              <Tv className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">WatchTracker AI</h1>
              <p className="text-[11px] text-slate-400 hidden sm:block">Filmy, seriale i planer premier</p>
            </div>
          </div>

          {/* ZAKŁADKI (DESKTOP) */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'series', label: 'Seriale', icon: Tv },
              { id: 'movies', label: 'Filmy', icon: Film },
              { id: 'planner', label: 'Planer', icon: CalendarClock }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition ${
                    activeTab === tab.id
                      ? 'bg-slate-800 text-emerald-400 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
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
              onClick={() => {
                setShowAIModal(true);
                setAiResult(null);
                setAiError('');
              }}
              className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-400 hover:to-blue-500 text-white text-sm font-semibold px-3.5 py-2 rounded-xl transition shadow-lg"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Dodaj z AI</span>
            </button>
            <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-slate-800">
              <span className="text-xs text-slate-400 max-w-[140px] truncate">
                {user.displayName || user.email || 'Użytkownik'}
              </span>
              <button
                onClick={handleLogout}
                title="Wyloguj się"
                className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* ZAKŁADKI (MOBILE) */}
        <div className="flex md:hidden border-t border-slate-800 px-2 py-1.5 justify-around bg-slate-900">
          {[
            { id: 'dashboard', label: 'Start', icon: LayoutDashboard },
            { id: 'series', label: 'Seriale', icon: Tv },
            { id: 'movies', label: 'Filmy', icon: Film },
            { id: 'planner', label: 'Planer', icon: CalendarClock }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-xs ${
                  activeTab === tab.id ? 'text-emerald-400 font-medium' : 'text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* ZAWARTOŚĆ */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* PUSTY STAN - ZAŁADUJ PRZYKŁADY */}
        {!dataLoading && seriesList.length === 0 && moviesList.length === 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
            <Sparkles className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <h2 className="text-xl font-bold mb-2">Twoja biblioteka jest jeszcze pusta</h2>
            <p className="text-slate-400 text-sm max-w-md mx-auto mb-5">
              Załaduj przykładową listę z Excela (Dexter, Wśród nocnej ciszy, The Office PL, Diagnoza, Zaginiona dziewczyna) lub dodaj pierwszy tytuł za pomocą AI.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={loadSampleData}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-2.5 rounded-xl transition"
              >
                Załaduj przykładową listę
              </button>
              <button
                onClick={() => setShowAIModal(true)}
                className="bg-slate-800 hover:bg-slate-700 text-white font-semibold px-5 py-2.5 rounded-xl transition flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-blue-400" /> Wyszukaj z AI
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
                    <div
                      key={s.id}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{s.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Następny: <span className="text-amber-400 font-medium">S{s.stats.nextEpisode.season}E{s.stats.nextEpisode.number}</span> • {s.platform}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Premiera: {s.stats.nextEpisode.releaseDate || 'brak daty'}
                        </p>
                      </div>
                      <button
                        onClick={() => markNextEpisodeWatched(s)}
                        className="shrink-0 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 text-xs font-semibold px-3 py-2 rounded-lg transition flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> +1 odc.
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
                      platformFilter === p
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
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
                      statusFilter === st
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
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
                      <th className="px-4 py-3 text-right">Akcja AI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {filteredSeries.map((s) => {
                      const st = getSeriesStats(s);
                      return (
                        <tr key={s.id} className="hover:bg-slate-800/40 transition">
                          <td className="px-5 py-3 font-medium">{s.title}</td>
                          <td className="px-4 py-3 text-slate-400">{s.platform}</td>
                          <td className="px-4 py-3 text-slate-300">
                            {st.watched} / {st.total}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    st.progress === 100
                                      ? 'bg-emerald-500'
                                      : st.progress > 0
                                      ? 'bg-blue-500'
                                      : 'bg-slate-600'
                                  }`}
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
                              {seasonCheckLoadingId === s.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="w-3.5 h-3.5" />
                              )}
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
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 12 }}
                      />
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
                      <Pie
                        data={categoryChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryChartData.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 12 }}
                      />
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
                      <div
                        key={idx}
                        className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-xs font-bold text-slate-500 w-4">#{idx + 1}</span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{item.title}</p>
                            <p className="text-[11px] text-slate-400">
                              {item.type} • {item.platform}
                            </p>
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
                        <div
                          className="h-full bg-amber-400 rounded-full"
                          style={{ width: `${d.avgRating * 10}%` }}
                        />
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

            <div className="space-y-3">
              {filteredSeries.map((s) => {
                const st = getSeriesStats(s);
                const isOpen = expandedSeriesId === s.id;
                const seasons = [...new Set((s.episodes || []).map((e) => e.season))].sort((a, b) => a - b);

                return (
                  <div key={s.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                    <div
                      onClick={() => setExpandedSeriesId(isOpen ? null : s.id)}
                      className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-slate-800/40 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {isOpen ? (
                          <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <h3 className="font-bold text-base truncate">{s.title}</h3>
                          <p className="text-xs text-slate-400">
                            {s.platform} • {s.category} • {s.episodeDuration || 45} min/odc. • {st.watched}/{st.total} odc. ({st.progress}%)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={s.rating || 0}
                          onChange={(e) => updateSeriesField(s.id, 'rating', Number(e.target.value))}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-amber-400 focus:outline-none"
                        >
                          <option value={0}>Brak oceny</option>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <option key={n} value={n}>
                              ★ {n}/10
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleCheckNewSeason(s)}
                          disabled={seasonCheckLoadingId === s.id}
                          className="bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/30 text-xs font-medium px-2.5 py-1.5 rounded-lg transition flex items-center gap-1"
                        >
                          {seasonCheckLoadingId === s.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          Sprawdź nowy sezon (AI)
                        </button>
                        <button
                          onClick={() => deleteSeries(s.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                          title="Usuń serial"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="border-t border-slate-800 bg-slate-950/60 p-4 sm:p-5 space-y-4">
                        {s.notes && <p className="text-xs text-slate-400 italic">{s.notes}</p>}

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
                          <button
                            onClick={() => addEpisodeToSeries(s)}
                            className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1 rounded-lg transition flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> Dodaj odcinek
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {(s.episodes || []).map((ep) => (
                            <button
                              key={ep.id}
                              onClick={() => toggleEpisodeWatched(s, ep.id)}
                              className={`flex items-center justify-between p-3 rounded-xl border text-left transition ${
                                ep.watched
                                  ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-200'
                                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {ep.watched ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                ) : (
                                  <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">
                                    S{ep.season}E{ep.number} — {ep.title}
                                  </p>
                                  <p className="text-[11px] text-slate-500">{ep.releaseDate || 'Brak daty'}</p>
                                </div>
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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMovies.map((m) => (
                <div
                  key={m.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-base">{m.title}</h3>
                      <button
                        onClick={() => deleteMovie(m.id)}
                        className="text-slate-500 hover:text-rose-400 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      {m.platform} • {m.category} • {m.releaseYear} • {m.duration} min
                    </p>
                    {m.notes && <p className="text-xs text-slate-400 mt-2 italic">{m.notes}</p>}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                    <button
                      onClick={() => updateMovieField(m.id, 'watched', !m.watched)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition ${
                        m.watched
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {m.watched ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                      {m.watched ? 'Obejrzany' : 'Do obejrzenia'}
                    </button>

                    <select
                      value={m.rating || 0}
                      onChange={(e) => updateMovieField(m.id, 'rating', Number(e.target.value))}
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-amber-400"
                    >
                      <option value={0}>Oceń</option>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>
                          ★ {n}/10
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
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
              <select
                value={newPlanner.platform}
                onChange={(e) => setNewPlanner({ ...newPlanner, platform: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={newPlanner.releaseDate}
                onChange={(e) => setNewPlanner({ ...newPlanner, releaseDate: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl px-4 py-2 text-sm transition flex items-center justify-center gap-1"
              >
                <CalendarPlus className="w-4 h-4" /> Dodaj
              </button>
            </form>

            <section className="space-y-3">
              <h2 className="text-base font-bold text-amber-400 flex items-center gap-2">
                <Clock className="w-4 h-4" /> Już wyszło, do nadrobienia ({plannerSections.overdue.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {plannerSections.overdue.map((item) => (
                  <div
                    key={item.id}
                    className="bg-amber-950/20 border border-amber-500/30 rounded-xl p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-sm">{item.title}</p>
                      <p className="text-xs text-slate-400">
                        {item.platform} • Premiera: {item.releaseDate}
                      </p>
                      {item.note && <p className="text-[11px] text-amber-300/80 mt-0.5">{item.note}</p>}
                    </div>
                    {item.isCustom ? (
                      <button
                        onClick={() => deletePlannerItem(item.id)}
                        className="text-slate-500 hover:text-rose-400 p-1.5"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => toggleEpisodeWatched(item.series, item.episodeId)}
                        className="bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-xs font-medium px-3 py-1.5 rounded-lg transition"
                      >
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
                {plannerSections.upcoming.map((item) => (
                  <div
                    key={item.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-sm">{item.title}</p>
                      <p className="text-xs text-slate-400">
                        {item.platform} • Premiera: <span className="text-violet-300">{item.releaseDate}</span>
                      </p>
                      {item.note && <p className="text-[11px] text-slate-500 mt-0.5">{item.note}</p>}
                    </div>
                    {item.isCustom && (
                      <button
                        onClick={() => deletePlannerItem(item.id)}
                        className="text-slate-500 hover:text-rose-400 p-1.5"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* --- MODAL: DODAJ Z AI --- */}
      {showAIModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" /> Wyszukaj z Gemini AI
              </h2>
              <button onClick={() => setShowAIModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAISearch} className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Wpisz tytuł serialu lub filmu (np. Severance, Diuna 2)..."
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 transition"
              >
                {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Szukaj
              </button>
            </form>

            {aiError && <p className="text-xs text-rose-400">{aiError}</p>}

            {aiResult && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] uppercase font-bold text-emerald-400">{aiResult.type}</span>
                    <h3 className="text-base font-bold">{aiResult.title}</h3>
                    <p className="text-xs text-slate-400">
                      {aiResult.platform} • {aiResult.category} • {aiResult.releaseYear}
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-300">
                    {aiResult.type === 'Serial' ? (
                      <>
                        <p>{aiResult.seasons} sezon(y)</p>
                        <p>{aiResult.episodes} odcinków</p>
                      </>
                    ) : (
                      <p>{aiResult.duration} min</p>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-300">{aiResult.description}</p>
                {aiResult.seasonStatus && (
                  <div className="bg-blue-950/40 border border-blue-800/50 rounded-lg p-2.5 text-xs text-blue-200">
                    <strong>Status / Nowy sezon:</strong> {aiResult.seasonStatus}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={handleSaveAIResult}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 rounded-xl text-sm transition"
                  >
                    Dodaj do biblioteki
                  </button>
                  {aiResult.upcomingDate && (
                    <button
                      onClick={() =>
                        addPlannerItem({
                          title: `${aiResult.title} — premiera`,
                          type: aiResult.type,
                          platform: aiResult.platform,
                          releaseDate: aiResult.upcomingDate,
                          note: aiResult.seasonStatus,
                          source: 'Gemini AI'
                        })
                      }
                      className="bg-violet-600 hover:bg-violet-500 text-white font-semibold px-3 py-2 rounded-xl text-sm transition flex items-center gap-1"
                    >
                      <CalendarPlus className="w-4 h-4" /> Do planera
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- MODAL: WYNIK SPRAWDZANIA NOWEGO SEZONU --- */}
      {seasonCheckResult && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400" /> {seasonCheckResult.series.title}
              </h3>
              <button onClick={() => setSeasonCheckResult(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
              <p className="font-bold text-emerald-400 text-sm">{seasonCheckResult.headline}</p>
              <p className="text-xs text-slate-300">{seasonCheckResult.details}</p>
              {seasonCheckResult.releaseDate && (
                <p className="text-xs text-amber-400 font-medium">
                  Przewidywana data: {seasonCheckResult.releaseDate}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              {seasonCheckResult.hasUpdate && (
                <button
                  onClick={() => {
                    addPlannerItem({
                      title: seasonCheckResult.suggestedPlannerTitle || `${seasonCheckResult.series.title} — nowy sezon`,
                      type: 'Serial',
                      platform: seasonCheckResult.series.platform,
                      releaseDate: seasonCheckResult.releaseDate || TODAY_ISO,
                      note: seasonCheckResult.headline,
                      source: 'Gemini AI'
                    });
                    setSeasonCheckResult(null);
                  }}
                  className="flex-1 bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2 rounded-xl text-sm flex items-center justify-center gap-1.5"
                >
                  <CalendarPlus className="w-4 h-4" /> Dodaj do planera
                </button>
              )}
              <button
                onClick={() => setSeasonCheckResult(null)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2 rounded-xl text-sm"
              >
                Zamknij
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: RĘCZNE DODAWANIE SERIALU --- */}
      {showManualSeriesModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={addManualSeries}
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-bold text-lg">Dodaj serial</h2>
              <button type="button" onClick={() => setShowManualSeriesModal(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="Tytuł serialu"
              value={newSeries.title}
              onChange={(e) => setNewSeries({ ...newSeries, title: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newSeries.platform}
                onChange={(e) => setNewSeries({ ...newSeries, platform: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
              >
                {PLATFORMS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              <select
                value={newSeries.category}
                onChange={(e) => setNewSeries({ ...newSeries, category: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-400">Sezon</label>
                <input
                  type="number"
                  min={1}
                  value={newSeries.season}
                  onChange={(e) => setNewSeries({ ...newSeries, season: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Odcinków</label>
                <input
                  type="number"
                  min={1}
                  value={newSeries.episodeCount}
                  onChange={(e) => setNewSeries({ ...newSeries, episodeCount: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Min / odc.</label>
                <input
                  type="number"
                  min={10}
                  value={newSeries.episodeDuration}
                  onChange={(e) => setNewSeries({ ...newSeries, episodeDuration: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-sm"
                />
              </div>
            </div>
            <input
              type="date"
              value={newSeries.releaseDate}
              onChange={(e) => setNewSeries({ ...newSeries, releaseDate: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Uwagi (opcjonalnie)"
              value={newSeries.notes}
              onChange={(e) => setNewSeries({ ...newSeries, notes: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm h-20"
            />
            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl text-sm"
            >
              Zapisz serial
            </button>
          </form>
        </div>
      )}

      {/* --- MODAL: RĘCZNE DODAWANIE FILMU --- */}
      {showManualMovieModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={addManualMovie}
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-bold text-lg">Dodaj film</h2>
              <button type="button" onClick={() => setShowManualMovieModal(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="Tytuł filmu"
              value={newMovie.title}
              onChange={(e) => setNewMovie({ ...newMovie, title: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newMovie.platform}
                onChange={(e) => setNewMovie({ ...newMovie, platform: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
              >
                {PLATFORMS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              <select
                value={newMovie.category}
                onChange={(e) => setNewMovie({ ...newMovie, category: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Rok (np. 2026)"
                value={newMovie.releaseYear}
                onChange={(e) => setNewMovie({ ...newMovie, releaseYear: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Czas (min)"
                value={newMovie.duration}
                onChange={(e) => setNewMovie({ ...newMovie, duration: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <textarea
              placeholder="Uwagi (opcjonalnie)"
              value={newMovie.notes}
              onChange={(e) => setNewMovie({ ...newMovie, notes: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm h-20"
            />
            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl text-sm"
            >
              Zapisz film
            </button>
          </form>
        </div>
      )}
    </div>
  );
}