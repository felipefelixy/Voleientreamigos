import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy,
  Users,
  Calendar,
  Play,
  Award,
  BarChart3,
  Plus,
  Search,
  Edit3,
  Trash2,
  Shuffle,
  Check,
  X,
  ChevronRight,
  RotateCcw,
  Shield,
  Zap,
  Target,
  MapPin,
  Clock,
  UserCheck,
  UserX,
  Flame,
  Crown,
  Medal,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ArrowLeftRight,
  History,
  User,
  TrendingUp,
  Eye,
  GitBranch,
  ListOrdered,
  Swords,
  Flag
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  writeBatch
} from 'firebase/firestore';

// ============================================================================
// CONFIGURAÇÃO DO FIREBASE (COM FALLBACK LOCAL AUTOMÁTICO)
// ============================================================================
const getFirebaseConfig = () => {
  try {
    if (typeof window !== 'undefined' && window.__firebase_config) {
      return typeof window.__firebase_config === 'string'
        ? JSON.parse(window.__firebase_config)
        : window.__firebase_config;
    }
  } catch (err) {
    console.warn('Configuração Firebase indisponível, usando armazenamento local.');
  }
  return null;
};

const firebaseConfig = getFirebaseConfig();
const hasFirebase = Boolean(firebaseConfig && firebaseConfig.apiKey);
const appId =
  typeof window !== 'undefined' && window.__app_id
    ? String(window.__app_id)
    : 'volei-club-oficial';

let firebaseApp = null;
let auth = null;
let db = null;

if (hasFirebase) {
  firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  auth = getAuth(firebaseApp);
  db = getFirestore(firebaseApp);
}

// ============================================================================
// CONSTANTES E HELPERS DO DOMÍNIO DO VÔLEI
// ============================================================================
const SKILL_LEVELS = {
  1: { label: 'Iniciante', color: 'text-zinc-300', badge: 'bg-zinc-500/20 text-zinc-200 border-zinc-400/30' },
  2: { label: 'Básico', color: 'text-sky-300', badge: 'bg-sky-500/20 text-sky-200 border-sky-400/30' },
  3: { label: 'Intermediário', color: 'text-emerald-300', badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30' },
  4: { label: 'Avançado', color: 'text-amber-300', badge: 'bg-amber-500/20 text-amber-200 border-amber-400/30' },
  5: { label: 'Experiente', color: 'text-[#FF8533]', badge: 'bg-[#FF6A00]/20 text-[#FF8533] border-[#FF6A00]/40' }
};

const POSITIONS = [
  'Levantador',
  'Ponteiro',
  'Central',
  'Oposto',
  'Líbero',
  'Sem posição definida'
];

const POINT_TYPES = [
  { id: 'Ataque', label: 'Ataque', icon: Flame, color: 'bg-[#FF6A00] text-white' },
  { id: 'Saque', label: 'Saque (Ace)', icon: Zap, color: 'bg-amber-500 text-black' },
  { id: 'Bloqueio', label: 'Bloqueio', icon: Shield, color: 'bg-emerald-500 text-black' },
  { id: 'Outros', label: 'Outros / Erro Adv.', icon: Target, color: 'bg-zinc-600 text-white' }
];

const INITIAL_PLAYERS = [
  {
    id: 'p1',
    name: 'Lucas Andrade',
    avatar: '',
    level: 5,
    position: 'Ponteiro',
    notes: 'Saque viagem potente e boa recepção.',
    createdAt: Date.now() - 86400000 * 25
  },
  {
    id: 'p2',
    name: 'Rafael Mendes',
    avatar: '',
    level: 4,
    position: 'Levantador',
    notes: 'Distribuição rápida nas pontas.',
    createdAt: Date.now() - 86400000 * 24
  },
  {
    id: 'p3',
    name: 'Matheus Costa',
    avatar: '',
    level: 4,
    position: 'Central',
    notes: 'Excelente tempo de bloqueio.',
    createdAt: Date.now() - 86400000 * 23
  },
  {
    id: 'p4',
    name: 'Gabriel Rocha',
    avatar: '',
    level: 5,
    position: 'Oposto',
    notes: 'Definição forte na saída de rede.',
    createdAt: Date.now() - 86400000 * 22
  },
  {
    id: 'p5',
    name: 'Bruno Tavares',
    avatar: '',
    level: 3,
    position: 'Líbero',
    notes: 'Muita agilidade na defesa de fundo.',
    createdAt: Date.now() - 86400000 * 20
  },
  {
    id: 'p6',
    name: 'Diego Lima',
    avatar: '',
    level: 3,
    position: 'Ponteiro',
    notes: 'Consistente no passe e largadas.',
    createdAt: Date.now() - 86400000 * 18
  },
  {
    id: 'p7',
    name: 'Thiago Nogueira',
    avatar: '',
    level: 4,
    position: 'Levantador',
    notes: 'Bom saque flutuante.',
    createdAt: Date.now() - 86400000 * 15
  },
  {
    id: 'p8',
    name: 'Felipe Cardoso',
    avatar: '',
    level: 2,
    position: 'Central',
    notes: 'Evoluindo rápido no ataque de meio.',
    createdAt: Date.now() - 86400000 * 12
  }
];

const INITIAL_MATCHES = [
  {
    id: 'm1',
    date: new Date(Date.now() - 86400000 * 3).toISOString().split('T')[0],
    time: '19:30',
    location: 'Arena Vôlei Club - Quadra 1',
    status: 'finished',
    bestOf: 3,
    pointsPerSet: 25,
    tieBreakPoints: 15,
    teamAName: 'Time Laranja',
    teamBName: 'Time Preto',
    teamA: ['p1', 'p2', 'p5', 'p8'],
    teamB: ['p4', 'p7', 'p3', 'p6'],
    sets: [
      { setNumber: 1, scoreA: 25, scoreB: 22, winner: 'A' },
      { setNumber: 2, scoreA: 21, scoreB: 25, winner: 'B' },
      { setNumber: 3, scoreA: 15, scoreB: 12, winner: 'A' }
    ],
    setsWonA: 2,
    setsWonB: 1,
    winnerTeam: 'A',
    mvpId: 'p1',
    pointEvents: [
      { id: 'pe1', set: 1, team: 'A', playerId: 'p1', type: 'Ataque', timestamp: Date.now() - 86400000 * 3 },
      { id: 'pe2', set: 1, team: 'A', playerId: 'p1', type: 'Saque', timestamp: Date.now() - 86400000 * 3 },
      { id: 'pe3', set: 1, team: 'B', playerId: 'p4', type: 'Ataque', timestamp: Date.now() - 86400000 * 3 },
      { id: 'pe4', set: 1, team: 'B', playerId: 'p3', type: 'Bloqueio', timestamp: Date.now() - 86400000 * 3 },
      { id: 'pe5', set: 2, team: 'A', playerId: 'p2', type: 'Saque', timestamp: Date.now() - 86400000 * 3 },
      { id: 'pe6', set: 2, team: 'B', playerId: 'p4', type: 'Ataque', timestamp: Date.now() - 86400000 * 3 },
      { id: 'pe7', set: 3, team: 'A', playerId: 'p1', type: 'Ataque', timestamp: Date.now() - 86400000 * 3 },
      { id: 'pe8', set: 3, team: 'A', playerId: 'p1', type: 'Bloqueio', timestamp: Date.now() - 86400000 * 3 }
    ],
    createdAt: Date.now() - 86400000 * 3
  }
];

const INITIAL_EVENTS = [
  {
    id: 'ev1',
    title: 'Rachão Semanal • Vôlei Club',
    date: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    time: '20:00',
    location: 'Ginásio Poliesportivo Central',
    confirmedIds: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'],
    declinedIds: ['p8'],
    createdAt: Date.now()
  }
];

const INITIAL_TOURNAMENTS = [
  {
    id: 'tour_demo_1',
    name: 'Copa Relâmpago Vôlei Club',
    format: 'round_robin', // 'round_robin' | 'knockout'
    homeAndAway: false,
    pointsPerSet: 10,
    tieBreakPoints: 7,
    teamSize: 2,
    status: 'active',
    teams: [
      { id: 'tt1', name: 'Fúria Laranja', playerIds: ['p1', 'p2'] },
      { id: 'tt2', name: 'Muralha Black', playerIds: ['p4', 'p3'] },
      { id: 'tt3', name: 'Saque Viagem', playerIds: ['p7', 'p6'] }
    ],
    fixtures: [
      {
        id: 'fx1',
        round: 1,
        phaseLabel: '1ª Rodada',
        teamAId: 'tt1',
        teamBId: 'tt2',
        status: 'scheduled',
        setsWonA: 0,
        setsWonB: 0,
        sets: [],
        winnerTeamId: null,
        matchId: null
      },
      {
        id: 'fx2',
        round: 2,
        phaseLabel: '2ª Rodada',
        teamAId: 'tt1',
        teamBId: 'tt3',
        status: 'scheduled',
        setsWonA: 0,
        setsWonB: 0,
        sets: [],
        winnerTeamId: null,
        matchId: null
      },
      {
        id: 'fx3',
        round: 3,
        phaseLabel: '3ª Rodada',
        teamAId: 'tt2',
        teamBId: 'tt3',
        status: 'scheduled',
        setsWonA: 0,
        setsWonB: 0,
        sets: [],
        winnerTeamId: null,
        matchId: null
      }
    ],
    createdAt: Date.now() - 3600000
  }
];

// ============================================================================
// ALGORITMO DE SORTEIO INTELIGENTE DE EQUIPES
// ============================================================================
function smartBalanceTeams(selectedPlayers, teamSize, mode = 'balanced') {
  const pool = [...selectedPlayers];
  if (pool.length < 2) return { teamA: [], teamB: [], avgA: 0, avgB: 0, diff: 0 };

  const actualSize = Math.min(teamSize, Math.floor(pool.length / 2));
  if (actualSize < 1) return { teamA: [], teamB: [], avgA: 0, avgB: 0, diff: 0 };

  const shuffleArray = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  if (mode === 'random') {
    const shuffled = shuffleArray(pool);
    const teamA = shuffled.slice(0, actualSize);
    const teamB = shuffled.slice(actualSize, actualSize * 2);
    const avgA = teamA.reduce((s, p) => s + p.level, 0) / actualSize;
    const avgB = teamB.reduce((s, p) => s + p.level, 0) / actualSize;
    return {
      teamA,
      teamB,
      avgA: Number(avgA.toFixed(2)),
      avgB: Number(avgB.toFixed(2)),
      diff: Number(Math.abs(avgA - avgB).toFixed(2))
    };
  }

  // Gera várias combinações e pontua equilíbrio técnico + diversidade de posições
  const candidates = [];
  const iterations = 180;

  for (let i = 0; i < iterations; i++) {
    const shuffled = shuffleArray(pool);
    const teamA = shuffled.slice(0, actualSize);
    const teamB = shuffled.slice(actualSize, actualSize * 2);

    const sumA = teamA.reduce((s, p) => s + p.level, 0);
    const sumB = teamB.reduce((s, p) => s + p.level, 0);
    const skillDiff = Math.abs(sumA - sumB) / actualSize;

    // Penaliza acúmulo da mesma posição no mesmo time
    const countPosPenalty = (team) => {
      const counts = {};
      let penalty = 0;
      team.forEach((p) => {
        if (p.position && p.position !== 'Sem posição definida') {
          counts[p.position] = (counts[p.position] || 0) + 1;
          if (counts[p.position] > 1) penalty += 0.25;
        }
      });
      return penalty;
    };

    const score = skillDiff * 3 + countPosPenalty(teamA) + countPosPenalty(teamB);
    candidates.push({ teamA, teamB, sumA, sumB, score });
  }

  candidates.sort((a, b) => a.score - b.score);
  // Escolhe aleatoriamente entre as 5 melhores combinações equilibradas
  const topPool = candidates.slice(0, Math.min(5, candidates.length));
  const chosen = topPool[Math.floor(Math.random() * topPool.length)];

  const avgA = chosen.sumA / actualSize;
  const avgB = chosen.sumB / actualSize;

  return {
    teamA: chosen.teamA,
    teamB: chosen.teamB,
    avgA: Number(avgA.toFixed(2)),
    avgB: Number(avgB.toFixed(2)),
    diff: Number(Math.abs(avgA - avgB).toFixed(2))
  };
}

// ============================================================================
// GERADOR DE CONFRONTOS DE TORNEIOS (PONTOS CORRIDOS E MATA-MATA)
// ============================================================================
function generateTournamentFixtures(teams, format, homeAndAway) {
  const fixtures = [];

  if (format === 'round_robin') {
    const list = [...teams];
    if (list.length % 2 !== 0) {
      list.push({ id: 'BYE', name: 'Folga' });
    }
    const n = list.length;
    const roundsCount = n - 1;
    const half = n / 2;
    const rotating = list.slice(1);

    // 1º Turno
    for (let r = 0; r < roundsCount; r++) {
      const roundMatches = [];
      const fixed = list[0];
      const opp = rotating[r % rotating.length];
      if (fixed.id !== 'BYE' && opp.id !== 'BYE') {
        roundMatches.push([fixed.id, opp.id]);
      }
      for (let i = 1; i < half; i++) {
        const t1 = rotating[(r + i) % rotating.length];
        const t2 = rotating[(r + rotating.length - i) % rotating.length];
        if (t1.id !== 'BYE' && t2.id !== 'BYE') {
          roundMatches.push([t1.id, t2.id]);
        }
      }

      roundMatches.forEach(([aId, bId], idx) => {
        fixtures.push({
          id: `fx_t1_r${r + 1}_${idx}_${Date.now()}`,
          round: r + 1,
          phaseLabel: homeAndAway ? `1º Turno • Rodada ${r + 1}` : `Rodada ${r + 1}`,
          teamAId: aId,
          teamBId: bId,
          status: 'scheduled',
          setsWonA: 0,
          setsWonB: 0,
          sets: [],
          winnerTeamId: null,
          matchId: null
        });
      });
    }

    // 2º Turno (Ida e Volta)
    if (homeAndAway) {
      const firstLeg = [...fixtures];
      firstLeg.forEach((f, idx) => {
        const secondRound = f.round + roundsCount;
        fixtures.push({
          id: `fx_t2_r${secondRound}_${idx}_${Date.now()}`,
          round: secondRound,
          phaseLabel: `2º Turno • Rodada ${secondRound}`,
          teamAId: f.teamBId,
          teamBId: f.teamAId,
          status: 'scheduled',
          setsWonA: 0,
          setsWonB: 0,
          sets: [],
          winnerTeamId: null,
          matchId: null
        });
      });
    }

    return fixtures;
  }

  // Formato Só Mata-Mata
  let bracketSize = 2;
  while (bracketSize < teams.length) {
    bracketSize *= 2;
  }
  const totalRounds = Math.log2(bracketSize);
  const phaseNameForRound = (r) => {
    const remaining = totalRounds - r + 1;
    if (remaining === 1) return 'Grande Final';
    if (remaining === 2) return 'Semifinal';
    if (remaining === 3) return 'Quartas de Final';
    return `Fase ${r}`;
  };

  const slots = [...teams.map((t) => t.id)];
  while (slots.length < bracketSize) {
    slots.push(null); // BYE
  }

  // Cria todas as chaves de todas as fases
  const roundFixturesMap = {};
  for (let r = 1; r <= totalRounds; r++) {
    const matchesInRound = bracketSize / Math.pow(2, r);
    roundFixturesMap[r] = [];
    for (let m = 0; m < matchesInRound; m++) {
      const teamAId = r === 1 ? slots[m * 2] : null;
      const teamBId = r === 1 ? slots[m * 2 + 1] : null;
      const fx = {
        id: `ko_r${r}_m${m}_${Date.now()}`,
        round: r,
        slotIndex: m,
        phaseLabel: phaseNameForRound(r),
        teamAId,
        teamBId,
        status: 'scheduled',
        setsWonA: 0,
        setsWonB: 0,
        sets: [],
        winnerTeamId: null,
        matchId: null
      };
      roundFixturesMap[r].push(fx);
      fixtures.push(fx);
    }
  }

  // Resolve avanços automáticos de BYE na 1ª fase
  if (totalRounds > 1) {
    roundFixturesMap[1].forEach((fx, idx) => {
      if (fx.teamAId && !fx.teamBId) {
        fx.status = 'finished';
        fx.winnerTeamId = fx.teamAId;
        const nextFx = roundFixturesMap[2][Math.floor(idx / 2)];
        if (nextFx) {
          if (idx % 2 === 0) nextFx.teamAId = fx.teamAId;
          else nextFx.teamBId = fx.teamAId;
        }
      } else if (!fx.teamAId && fx.teamBId) {
        fx.status = 'finished';
        fx.winnerTeamId = fx.teamBId;
        const nextFx = roundFixturesMap[2][Math.floor(idx / 2)];
        if (nextFx) {
          if (idx % 2 === 0) nextFx.teamAId = fx.teamBId;
          else nextFx.teamBId = fx.teamBId;
        }
      }
    });
  }

  return fixtures;
}

// ============================================================================
// CÁLCULO DE ESTATÍSTICAS E CONQUISTAS DOS JOGADORES
// ============================================================================
function computePlayerStats(players, matches, periodFilter = 'all') {
  const now = Date.now();
  const ms7d = 7 * 86400000;
  const ms30d = 30 * 86400000;
  const currentYear = new Date().getFullYear();

  const filteredMatches = (matches || []).filter((m) => {
    if (m.status !== 'finished') return false;
    const matchTs = m.date ? new Date(m.date + 'T12:00:00').getTime() : m.createdAt || now;
    if (periodFilter === '7d') return now - matchTs <= ms7d;
    if (periodFilter === '30d') return now - matchTs <= ms30d;
    if (periodFilter === 'season') return new Date(matchTs).getFullYear() === currentYear;
    return true;
  });

  const statsMap = {};
  players.forEach((p) => {
    statsMap[p.id] = {
      ...p,
      matchesPlayed: 0,
      wins: 0,
      losses: 0,
      winRate: 0,
      totalPoints: 0,
      avgPoints: 0,
      mvps: 0,
      breakdown: { Ataque: 0, Saque: 0, Bloqueio: 0, Outros: 0 },
      history: []
    };
  });

  filteredMatches.forEach((m) => {
    const teamA = m.teamA || [];
    const teamB = m.teamB || [];
    const allParticipants = [...new Set([...teamA, ...teamB])];

    const matchPointsByPlayer = {};
    (m.pointEvents || []).forEach((ev) => {
      if (!ev.playerId) return;
      matchPointsByPlayer[ev.playerId] = (matchPointsByPlayer[ev.playerId] || 0) + 1;
      if (statsMap[ev.playerId]) {
        statsMap[ev.playerId].totalPoints += 1;
        const t = ev.type || 'Outros';
        statsMap[ev.playerId].breakdown[t] = (statsMap[ev.playerId].breakdown[t] || 0) + 1;
      }
    });

    allParticipants.forEach((pid) => {
      if (!statsMap[pid]) return;
      const inA = teamA.includes(pid);
      const won = (inA && m.winnerTeam === 'A') || (!inA && m.winnerTeam === 'B');
      statsMap[pid].matchesPlayed += 1;
      if (won) statsMap[pid].wins += 1;
      else statsMap[pid].losses += 1;

      if (m.mvpId === pid) {
        statsMap[pid].mvps += 1;
      }

      statsMap[pid].history.push({
        matchId: m.id,
        date: m.date,
        won,
        points: matchPointsByPlayer[pid] || 0,
        scoreSummary: `${m.setsWonA}x${m.setsWonB}`
      });
    });
  });

  Object.values(statsMap).forEach((st) => {
    st.winRate = st.matchesPlayed > 0 ? Math.round((st.wins / st.matchesPlayed) * 100) : 0;
    st.avgPoints =
      st.matchesPlayed > 0 ? Number((st.totalPoints / st.matchesPlayed).toFixed(1)) : 0;
    st.history.sort((a, b) => (a.date > b.date ? 1 : -1));
  });

  // Atribui conquistas automáticas
  const allStats = Object.values(statsMap);
  const topScorer = [...allStats].sort((a, b) => b.totalPoints - a.totalPoints)[0];
  const topServer = [...allStats].sort((a, b) => b.breakdown.Saque - a.breakdown.Saque)[0];
  const topBlocker = [...allStats].sort((a, b) => b.breakdown.Bloqueio - a.breakdown.Bloqueio)[0];
  const topWins = [...allStats].sort((a, b) => b.wins - a.wins)[0];
  const topActive = [...allStats].sort((a, b) => b.matchesPlayed - a.matchesPlayed)[0];

  allStats.forEach((st) => {
    const badges = [];
    if (topScorer && topScorer.id === st.id && st.totalPoints > 0) {
      badges.push({ title: 'Artilheiro da Temporada', desc: 'Maior pontuador', icon: Flame });
    }
    if (topServer && topServer.id === st.id && st.breakdown.Saque > 0) {
      badges.push({ title: 'Melhor Sacador', desc: 'Líder em Aces', icon: Zap });
    }
    if (topBlocker && topBlocker.id === st.id && st.breakdown.Bloqueio > 0) {
      badges.push({ title: 'Muralha no Bloqueio', desc: 'Líder em bloqueios', icon: Shield });
    }
    if (st.mvps > 0) {
      badges.push({ title: `MVP (${st.mvps}x)`, desc: 'Destaque da partida', icon: Crown });
    }
    if (topWins && topWins.id === st.id && st.wins > 0) {
      badges.push({ title: 'Rei das Vitórias', desc: 'Mais jogos vencidos', icon: Trophy });
    }
    if (topActive && topActive.id === st.id && st.matchesPlayed > 0) {
      badges.push({ title: 'Mais Participativo', desc: 'Presença constante', icon: Award });
    }
    st.badges = badges;
  });

  return statsMap;
}

// ============================================================================
// COMPONENTES VISUAIS DA IDENTIDADE VÔLEI CLUB
// ============================================================================
function VoleiClubLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 64 64" className="w-10 h-10 drop-shadow-[0_0_12px_rgba(255,106,0,0.45)]">
          {/* Rastros dinâmicos laranja */}
          <path d="M4 46 C14 34, 22 24, 34 14 L26 28 L12 44 Z" fill="#FF6A00" />
          <path d="M8 56 C20 46, 30 38, 44 30 L32 44 L16 54 Z" fill="#FF6A00" opacity="0.85" />
          <path d="M16 14 C26 8, 38 8, 48 14 C36 12, 26 14, 18 22 Z" fill="#FF6A00" />
          {/* Bola de vôlei branca com gomos pretos */}
          <circle cx="38" cy="28" r="17" fill="#FFFFFF" stroke="#111111" strokeWidth="2.5" />
          <path
            d="M23 23 C31 20, 42 21, 53 26"
            fill="none"
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M25 35 C34 31, 44 33, 51 38"
            fill="none"
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M37 11 C34 20, 35 32, 41 44"
            fill="none"
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-none">
          <div className="font-sport italic font-black text-2xl tracking-tight text-white">
            VÔLEI <span className="text-[#FF6A00]">CLUB</span>
          </div>
          <div className="text-[9px] font-bold tracking-[0.22em] text-[#F2F2F2]/60 uppercase">
            Jogue • Compita • Evolua
          </div>
        </div>
      )}
    </div>
  );
}

function PlayerAvatar({ player, size = 'md' }) {
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-16 h-16 text-xl'
  };
  const initials = (player?.name || 'VC')
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  if (player?.avatar) {
    return (
      <img
        src={player.avatar}
        alt={player.name}
        className={`${sizes[size]} rounded-2xl object-cover border border-[#FF6A00]/40 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizes[size]} rounded-2xl bg-gradient-to-br from-[#FF6A00] to-[#b84800] text-white font-sport italic font-black flex items-center justify-center border border-white/15 shrink-0 shadow-inner`}
    >
      {initials}
    </div>
  );
}

// ============================================================================
// APLICAÇÃO PRINCIPAL: VÔLEI CLUB
// ============================================================================
export default function App() {
  const [user, setUser] = useState(null);
  const [isOrganizer, setIsOrganizer] = useState(true);
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'players' | 'matches' | 'tournaments' | 'ranking'
  const [matchesSubTab, setMatchesSubTab] = useState('play'); // 'play' | 'agenda' | 'history'

  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [matches, setMatches] = useState(INITIAL_MATCHES);
  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [tournaments, setTournaments] = useState(INITIAL_TOURNAMENTS);

  const [selectedProfileId, setSelectedProfileId] = useState(null);
  const [selectedHistoryMatchId, setSelectedHistoryMatchId] = useState(null);
  const [preselectedMatchPlayers, setPreselectedMatchPlayers] = useState(null);
  const [preselectedMatchMeta, setPreselectedMatchMeta] = useState(null);

  const [focusedTournamentId, setFocusedTournamentId] = useState(null);
  const [recentTournamentMatchId, setRecentTournamentMatchId] = useState(null);

  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  // Autenticação anônima Firebase + Sincronização em tempo real
  useEffect(() => {
    if (!hasFirebase || !auth || !db) return;

    signInAnonymously(auth).catch((err) => {
      console.warn('Falha na autenticação anônima Firebase:', err);
    });

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });

    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!hasFirebase || !db || !user) return;

    const baseCol = (name) => collection(db, 'artifacts', appId, 'public', 'data', name);

    const unsubPlayers = onSnapshot(baseCol('players'), (snap) => {
      if (!snap.empty) {
        setPlayers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    });

    const unsubMatches = onSnapshot(baseCol('matches'), (snap) => {
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setMatches(list);
      }
    });

    const unsubEvents = onSnapshot(baseCol('events'), (snap) => {
      if (!snap.empty) {
        setEvents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    });

    const unsubTournaments = onSnapshot(baseCol('tournaments'), (snap) => {
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setTournaments(list);
      }
    });

    return () => {
      unsubPlayers();
      unsubMatches();
      unsubEvents();
      unsubTournaments();
    };
  }, [user]);

  // Estatísticas globais calculadas automaticamente
  const playerStatsMap = useMemo(() => computePlayerStats(players, matches, 'all'), [players, matches]);
  const activeLiveMatch = useMemo(
    () => matches.find((m) => m.status === 'live') || null,
    [matches]
  );
  const finishedMatches = useMemo(
    () => matches.filter((m) => m.status === 'finished'),
    [matches]
  );

  // Iniciar partida a partir de um evento da agenda
  const handleStartMatchFromEvent = (ev) => {
    setPreselectedMatchPlayers(ev.confirmedIds || []);
    setPreselectedMatchMeta({
      date: ev.date,
      time: ev.time,
      location: ev.location
    });
    setMatchesSubTab('play');
    setActiveTab('matches');
    showToast('Jogadores confirmados carregados para o sorteio!');
  };

  // Iniciar partida a partir de um confronto de torneio
  const handleStartTournamentFixture = async (tournament, fixture) => {
    if (!isOrganizer) {
      showToast('Apenas o organizador pode iniciar partidas.', 'error');
      return;
    }
    if (activeLiveMatch) {
      showToast('Finalize ou encerre a partida ao vivo atual primeiro.', 'error');
      setMatchesSubTab('play');
      setActiveTab('matches');
      return;
    }

    const teamAObj = tournament.teams.find((t) => t.id === fixture.teamAId);
    const teamBObj = tournament.teams.find((t) => t.id === fixture.teamBId);
    if (!teamAObj || !teamBObj) {
      showToast('Equipes ainda não definidas para este confronto.', 'error');
      return;
    }

    const newMatchPayload = {
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().slice(0, 5),
      location: `${tournament.name} • ${fixture.phaseLabel}`,
      status: 'live',
      bestOf: 1,
      pointsPerSet: Number(tournament.pointsPerSet) || 10,
      tieBreakPoints: Number(tournament.tieBreakPoints) || 7,
      teamAName: teamAObj.name,
      teamBName: teamBObj.name,
      teamA: teamAObj.playerIds || [],
      teamB: teamBObj.playerIds || [],
      sets: [{ setNumber: 1, scoreA: 0, scoreB: 0, winner: null }],
      setsWonA: 0,
      setsWonB: 0,
      winnerTeam: null,
      mvpId: null,
      pointEvents: [],
      tournamentId: tournament.id,
      tournamentFixtureId: fixture.id,
      tournamentTeamAId: teamAObj.id,
      tournamentTeamBId: teamBObj.id,
      createdAt: Date.now()
    };

    try {
      if (hasFirebase && db) {
        await addDoc(
          collection(db, 'artifacts', appId, 'public', 'data', 'matches'),
          newMatchPayload
        );
      } else {
        setMatches((prev) => [{ id: `m_${Date.now()}`, ...newMatchPayload }, ...prev]);
      }
      setRecentTournamentMatchId(null);
      setMatchesSubTab('play');
      setActiveTab('matches');
      showToast(`${teamAObj.name} x ${teamBObj.name} iniciado no Placar Ao Vivo!`);
    } catch (err) {
      console.error(err);
      showToast('Erro ao iniciar confronto do torneio.', 'error');
    }
  };

  // Redirecionamento ao finalizar partida de torneio
  const handleTournamentMatchFinished = (tournamentId, matchId) => {
    if (!tournamentId) return;
    setFocusedTournamentId(tournamentId);
    setRecentTournamentMatchId(matchId);
    setActiveTab('tournaments');
  };

  // Resetar Rankings / Nova Temporada
  const handleResetRankings = async () => {
    if (!isOrganizer) return;
    try {
      if (hasFirebase && db) {
        const batch = writeBatch(db);
        matches.forEach((m) => {
          batch.delete(doc(db, 'artifacts', appId, 'public', 'data', 'matches', m.id));
        });
        await batch.commit();
      }
      setMatches([]);
      showToast('Rankings e histórico zerados para a nova temporada!');
    } catch (err) {
      console.error(err);
      showToast('Erro ao resetar rankings.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#111111] text-white font-sans pb-24 md:pb-10 relative overflow-x-hidden">
      {/* Estilos Globais & Identidade Glassmorphism */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,700;0,800;0,900;1,700;1,800;1,900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        body {
          font-family: 'Plus Jakarta Sans', sans-serif;
          background-color: #111111;
        }
        .font-sport {
          font-family: 'Barlow Condensed', sans-serif;
        }
        .glass-panel {
          background: rgba(24, 24, 27, 0.72);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
        }
        .glass-panel-orange {
          background: linear-gradient(135deg, rgba(255, 106, 0, 0.18) 0%, rgba(22, 22, 24, 0.85) 100%);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          border: 1px solid rgba(255, 106, 0, 0.38);
          box-shadow: 0 12px 36px rgba(255, 106, 0, 0.14);
        }
        .btn-orange-glow {
          background: linear-gradient(135deg, #FF6A00 0%, #e05a00 100%);
          box-shadow: 0 6px 22px rgba(255, 106, 0, 0.35);
        }
        .btn-orange-glow:hover {
          background: linear-gradient(135deg, #ff7b1c 0%, #f06200 100%);
          box-shadow: 0 8px 28px rgba(255, 106, 0, 0.5);
        }
      `}</style>

      {/* Elemento Gráfico Geométrico de Fundo */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-36 -right-36 w-[520px] h-[520px] rounded-full bg-[#FF6A00]/12 blur-[120px]" />
        <div className="absolute top-1/2 -left-40 w-[440px] h-[440px] rounded-full bg-[#FF6A00]/8 blur-[130px]" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(-35deg, #FF6A00, #FF6A00 2px, transparent 2px, transparent 28px)'
          }}
        />
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm animate-bounce">
          <div
            className={`px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-bold border backdrop-blur-xl ${
              toast.type === 'error'
                ? 'bg-rose-950/90 border-rose-500/50 text-rose-100'
                : 'bg-[#18181b]/95 border-[#FF6A00]/60 text-white'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#FF6A00] shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* HEADER SUPERIOR */}
      <header className="sticky top-0 z-30 glass-panel border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <button
            onClick={() => setActiveTab('home')}
            className="text-left focus:outline-none"
          >
            <VoleiClubLogo />
          </button>

          {/* Navegação Desktop */}
          <nav className="hidden md:flex items-center gap-1.5 bg-black/40 p-1.5 rounded-2xl border border-white/10">
            {[
              { id: 'home', label: 'Início', icon: BarChart3 },
              { id: 'players', label: 'Jogadores', icon: Users },
              { id: 'matches', label: 'Partidas', icon: Play, badge: activeLiveMatch ? 'AO VIVO' : null },
              { id: 'tournaments', label: 'Torneios', icon: Swords },
              { id: 'ranking', label: 'Ranking', icon: Trophy }
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition ${
                    active
                      ? 'bg-[#FF6A00] text-white shadow-lg shadow-[#FF6A00]/30'
                      : 'text-[#F2F2F2]/70 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-black text-[9px] font-black animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Alternador de Permissão (Organizador vs Visualizador) */}
          <button
            onClick={() => {
              setIsOrganizer((v) => !v);
              showToast(
                !isOrganizer
                  ? 'Modo Organizador ativado (edição liberada).'
                  : 'Modo Visualizador ativado (somente leitura).'
              );
            }}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border flex items-center gap-1.5 transition ${
              isOrganizer
                ? 'bg-[#FF6A00]/15 border-[#FF6A00]/40 text-[#FF8533]'
                : 'bg-white/5 border-white/15 text-[#F2F2F2]/70'
            }`}
            title="Alternar permissão de acesso"
          >
            {isOrganizer ? <Shield className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{isOrganizer ? 'Organizador' : 'Visualizador'}</span>
          </button>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 pt-5 space-y-6">
        {activeTab === 'home' && (
          <DashboardView
            players={players}
            playerStatsMap={playerStatsMap}
            finishedMatches={finishedMatches}
            activeLiveMatch={activeLiveMatch}
            events={events}
            tournaments={tournaments}
            onNavigate={(tab, subTab) => {
              if (subTab) setMatchesSubTab(subTab);
              setActiveTab(tab);
            }}
            onOpenPlayerProfile={(pid) => setSelectedProfileId(pid)}
            onOpenMatchDetails={(mid) => setSelectedHistoryMatchId(mid)}
            onToggleEventRsvp={async (evId, status) => {
              const target = events.find((e) => e.id === evId);
              if (!target) return;
              const sampleUserId = players[0]?.id || 'p1';
              let confirmed = [...(target.confirmedIds || [])];
              let declined = [...(target.declinedIds || [])];
              if (status === 'yes') {
                if (!confirmed.includes(sampleUserId)) confirmed.push(sampleUserId);
                declined = declined.filter((id) => id !== sampleUserId);
              } else {
                if (!declined.includes(sampleUserId)) declined.push(sampleUserId);
                confirmed = confirmed.filter((id) => id !== sampleUserId);
              }
              if (hasFirebase && db) {
                await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'events', evId), {
                  confirmedIds: confirmed,
                  declinedIds: declined
                });
              } else {
                setEvents((prev) =>
                  prev.map((e) =>
                    e.id === evId ? { ...e, confirmedIds: confirmed, declinedIds: declined } : e
                  )
                );
              }
              showToast(status === 'yes' ? 'Presença confirmada!' : 'Ausência registrada.');
            }}
          />
        )}

        {activeTab === 'players' && (
          <PlayersView
            players={players}
            playerStatsMap={playerStatsMap}
            isOrganizer={isOrganizer}
            onOpenProfile={(pid) => setSelectedProfileId(pid)}
            db={db}
            appId={appId}
            setPlayers={setPlayers}
            showToast={showToast}
          />
        )}

        {activeTab === 'matches' && (
          <MatchesHubView
            subTab={matchesSubTab}
            setSubTab={setMatchesSubTab}
            players={players}
            activeLiveMatch={activeLiveMatch}
            finishedMatches={finishedMatches}
            events={events}
            tournaments={tournaments}
            isOrganizer={isOrganizer}
            preselectedPlayers={preselectedMatchPlayers}
            preselectedMeta={preselectedMatchMeta}
            clearPreselected={() => {
              setPreselectedMatchPlayers(null);
              setPreselectedMatchMeta(null);
            }}
            onStartMatchFromEvent={handleStartMatchFromEvent}
            onTournamentMatchFinished={handleTournamentMatchFinished}
            onOpenMatchDetails={(mid) => setSelectedHistoryMatchId(mid)}
            db={db}
            appId={appId}
            setMatches={setMatches}
            setEvents={setEvents}
            setTournaments={setTournaments}
            showToast={showToast}
          />
        )}

        {activeTab === 'tournaments' && (
          <TournamentsView
            players={players}
            tournaments={tournaments}
            isOrganizer={isOrganizer}
            focusedTournamentId={focusedTournamentId}
            recentTournamentMatchId={recentTournamentMatchId}
            onClearRecentBanner={() => setRecentTournamentMatchId(null)}
            onStartFixtureMatch={handleStartTournamentFixture}
            onOpenMatchDetails={(mid) => setSelectedHistoryMatchId(mid)}
            db={db}
            appId={appId}
            setTournaments={setTournaments}
            showToast={showToast}
          />
        )}

        {activeTab === 'ranking' && (
          <RankingView
            players={players}
            matches={matches}
            isOrganizer={isOrganizer}
            onResetRankings={handleResetRankings}
            onOpenProfile={(pid) => setSelectedProfileId(pid)}
          />
        )}
      </main>

      {/* NAVEGAÇÃO INFERIOR MOBILE */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 glass-panel border-t border-white/10 px-2 py-2">
        <div className="grid grid-cols-5 gap-1">
          {[
            { id: 'home', label: 'Início', icon: BarChart3 },
            { id: 'players', label: 'Jogadores', icon: Users },
            { id: 'matches', label: 'Partidas', icon: Play, dot: Boolean(activeLiveMatch) },
            { id: 'tournaments', label: 'Torneios', icon: Swords },
            { id: 'ranking', label: 'Ranking', icon: Trophy }
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                  active ? 'text-[#FF6A00] bg-[#FF6A00]/12' : 'text-[#F2F2F2]/60'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-extrabold mt-0.5">{item.label}</span>
                {item.dot && (
                  <span className="absolute top-1.5 right-4 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODAL DE PERFIL INDIVIDUAL DO JOGADOR */}
      {selectedProfileId && playerStatsMap[selectedProfileId] && (
        <PlayerProfileModal
          stat={playerStatsMap[selectedProfileId]}
          onClose={() => setSelectedProfileId(null)}
        />
      )}

      {/* MODAL DE SÚMULA / DETALHES DA PARTIDA */}
      {selectedHistoryMatchId && (
        <MatchDetailsModal
          match={matches.find((m) => m.id === selectedHistoryMatchId)}
          players={players}
          onClose={() => setSelectedHistoryMatchId(null)}
        />
      )}
    </div>
  );
}

// ============================================================================
// 1. DASHBOARD PRINCIPAL
// ============================================================================
function DashboardView({
  players,
  playerStatsMap,
  finishedMatches,
  activeLiveMatch,
  events,
  tournaments,
  onNavigate,
  onOpenPlayerProfile,
  onOpenMatchDetails,
  onToggleEventRsvp
}) {
  const statsList = Object.values(playerStatsMap);
  const topScorer = [...statsList].sort((a, b) => b.totalPoints - a.totalPoints)[0];
  const lastMatch = finishedMatches[0] || null;

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const matchesThisMonth = finishedMatches.filter((m) => {
    const d = new Date((m.date || '') + 'T12:00:00');
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  }).length;

  const nextEvent = [...events].sort((a, b) => (a.date > b.date ? 1 : -1))[0] || null;
  const playerMap = useMemo(() => {
    const map = {};
    players.forEach((p) => (map[p.id] = p));
    return map;
  }, [players]);

  return (
    <div className="space-y-6">
      {/* Banner Herói Esportivo */}
      <div className="glass-panel-orange rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF6A00]/20 border border-[#FF6A00]/40 text-[#FF8533] text-[11px] font-extrabold uppercase tracking-wider">
            <Flame className="w-3.5 h-3.5" /> Plataforma Oficial da Galera
          </div>
          <h1 className="font-sport italic text-3xl sm:text-5xl font-black uppercase tracking-tight text-white leading-none">
            BORA DOMINAR <span className="text-[#FF6A00]">A QUADRA?</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#F2F2F2]/75">
            Sorteio equilibrado de times, placar ao vivo com scout individual, torneios e ranking da temporada.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            onClick={() => onNavigate('matches', 'play')}
            className="px-5 py-3.5 rounded-2xl btn-orange-glow text-white text-xs sm:text-sm font-black flex items-center gap-2 transition"
          >
            <Play className="w-4 h-4 fill-current" />
            {activeLiveMatch ? 'Ir para Placar Ao Vivo' : 'Criar Partida'}
          </button>
          <button
            onClick={() => onNavigate('tournaments')}
            className="px-4 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 transition"
          >
            <Swords className="w-4 h-4 text-[#FF6A00]" />
            Torneios ({tournaments.length})
          </button>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-[#F2F2F2]/60 text-xs font-bold">
            <span>Jogadores Ativos</span>
            <Users className="w-4 h-4 text-[#FF6A00]" />
          </div>
          <div className="font-sport italic text-4xl font-black text-white mt-2">
            {players.length}
          </div>
          <div className="text-[11px] text-[#F2F2F2]/50 mt-0.5">Elenco cadastrado</div>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-[#F2F2F2]/60 text-xs font-bold">
            <span>Partidas Realizadas</span>
            <Trophy className="w-4 h-4 text-[#FF6A00]" />
          </div>
          <div className="font-sport italic text-4xl font-black text-white mt-2">
            {finishedMatches.length}
          </div>
          <div className="text-[11px] text-emerald-400 font-bold mt-0.5">
            {matchesThisMonth} neste mês
          </div>
        </div>

        <div
          onClick={() => topScorer && onOpenPlayerProfile(topScorer.id)}
          className="glass-panel hover:border-[#FF6A00]/45 rounded-2xl p-4 cursor-pointer transition"
        >
          <div className="flex items-center justify-between text-[#F2F2F2]/60 text-xs font-bold">
            <span>Maior Pontuador</span>
            <Flame className="w-4 h-4 text-[#FF6A00]" />
          </div>
          <div className="font-sport italic text-2xl sm:text-3xl font-black text-white mt-2 truncate">
            {topScorer && topScorer.totalPoints > 0 ? topScorer.name : 'Sem pontos'}
          </div>
          <div className="text-[11px] text-[#FF8533] font-extrabold mt-0.5">
            {topScorer ? `${topScorer.totalPoints} pts marcados` : 'Inicie uma partida'}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#F2F2F2]/60 text-xs font-bold">
            <span>Atalhos Rápidos</span>
            <Zap className="w-4 h-4 text-[#FF6A00]" />
          </div>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button
              onClick={() => onNavigate('players')}
              className="py-2 px-2.5 rounded-xl bg-white/5 hover:bg-[#FF6A00]/20 text-[11px] font-bold text-white border border-white/10 transition"
            >
              + Jogador
            </button>
            <button
              onClick={() => onNavigate('ranking')}
              className="py-2 px-2.5 rounded-xl bg-white/5 hover:bg-[#FF6A00]/20 text-[11px] font-bold text-white border border-white/10 transition"
            >
              Ver Ranking
            </button>
          </div>
        </div>
      </div>

      {/* Próxima Partida & Último Resultado */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Próxima Partida Agendada */}
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-sport italic text-2xl font-black uppercase text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#FF6A00]" /> Próxima Partida
            </h2>
            <button
              onClick={() => onNavigate('matches', 'agenda')}
              className="text-xs font-bold text-[#FF6A00] hover:underline"
            >
              Ver agenda
            </button>
          </div>

          {nextEvent ? (
            <div className="bg-black/35 rounded-2xl p-4 border border-white/10 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-extrabold text-white text-base">{nextEvent.title}</div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#F2F2F2]/65 mt-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#FF6A00]" /> {nextEvent.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#FF6A00]" /> {nextEvent.time}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#FF6A00]" /> {nextEvent.location}
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-extrabold">
                  {(nextEvent.confirmedIds || []).length} confirmados
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => onToggleEventRsvp(nextEvent.id, 'yes')}
                  className="flex-1 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
                >
                  <UserCheck className="w-4 h-4" /> Confirmar Presença
                </button>
                <button
                  onClick={() => onToggleEventRsvp(nextEvent.id, 'no')}
                  className="py-2 px-3 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 text-[#F2F2F2]/70 text-xs font-bold flex items-center justify-center gap-1 transition"
                >
                  <UserX className="w-4 h-4" /> Ausente
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-black/25 rounded-2xl p-6 text-center text-xs text-[#F2F2F2]/55">
              Nenhuma partida agendada no momento.
            </div>
          )}
        </div>

        {/* Última Partida Realizada */}
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-sport italic text-2xl font-black uppercase text-white flex items-center gap-2">
              <History className="w-5 h-5 text-[#FF6A00]" /> Último Resultado
            </h2>
            <button
              onClick={() => onNavigate('matches', 'history')}
              className="text-xs font-bold text-[#FF6A00] hover:underline"
            >
              Histórico completo
            </button>
          </div>

          {lastMatch ? (
            <div
              onClick={() => onOpenMatchDetails(lastMatch.id)}
              className="bg-black/35 hover:border-[#FF6A00]/45 rounded-2xl p-4 border border-white/10 space-y-3 cursor-pointer transition"
            >
              <div className="flex items-center justify-between text-[11px] text-[#F2F2F2]/60">
                <span>
                  {lastMatch.date} • {lastMatch.location}
                </span>
                {lastMatch.mvpId && playerMap[lastMatch.mvpId] && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FF6A00]/20 text-[#FF8533] font-extrabold flex items-center gap-1">
                    <Crown className="w-3 h-3" /> MVP: {playerMap[lastMatch.mvpId].name}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="font-sport italic text-2xl font-black text-white">
                  {lastMatch.teamAName || 'Time A'}
                </div>
                <div className="px-4 py-1.5 rounded-2xl bg-[#FF6A00] text-white font-sport italic text-2xl font-black">
                  {lastMatch.setsWonA} x {lastMatch.setsWonB}
                </div>
                <div className="font-sport italic text-2xl font-black text-white text-right">
                  {lastMatch.teamBName || 'Time B'}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(lastMatch.sets || []).map((s, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-0.5 rounded-lg bg-white/10 text-[11px] font-bold text-[#F2F2F2]"
                  >
                    Set {s.setNumber}: {s.scoreA}-{s.scoreB}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-black/25 rounded-2xl p-6 text-center text-xs text-[#F2F2F2]/55">
              Ainda não há partidas finalizadas.
            </div>
          )}
        </div>
      </div>

      {/* Destaques dos Jogadores */}
      <div className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-sport italic text-2xl font-black uppercase text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-[#FF6A00]" /> Destaques da Temporada
          </h2>
          <button
            onClick={() => onNavigate('ranking')}
            className="text-xs font-bold text-[#FF6A00] hover:underline"
          >
            Ver pódio completo
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[...statsList]
            .sort((a, b) => b.totalPoints - a.totalPoints || b.wins - a.wins)
            .slice(0, 4)
            .map((st, idx) => (
              <div
                key={st.id}
                onClick={() => onOpenPlayerProfile(st.id)}
                className="bg-black/35 hover:border-[#FF6A00]/50 rounded-2xl p-3.5 border border-white/10 flex items-center gap-3 cursor-pointer transition"
              >
                <div className="relative">
                  <PlayerAvatar player={st} size="md" />
                  <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-[#FF6A00] text-white text-[10px] font-black flex items-center justify-center shadow">
                    #{idx + 1}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-sm text-white truncate">{st.name}</div>
                  <div className="text-[11px] text-[#F2F2F2]/60">{st.position}</div>
                  <div className="flex items-center gap-2 mt-1 text-[11px] font-extrabold">
                    <span className="text-[#FF8533]">{st.totalPoints} pts</span>
                    <span className="text-white/25">•</span>
                    <span className="text-emerald-400">{st.wins}V</span>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. CADASTRO E GERENCIAMENTO DE JOGADORES
// ============================================================================
function PlayersView({
  players,
  playerStatsMap,
  isOrganizer,
  onOpenProfile,
  db,
  appId,
  setPlayers,
  showToast
}) {
  const [search, setSearch] = useState('');
  const [positionFilter, setPositionFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [level, setLevel] = useState(3);
  const [position, setPosition] = useState('Ponteiro');
  const [notes, setNotes] = useState('');

  const openCreateModal = () => {
    setEditingPlayer(null);
    setName('');
    setAvatar('');
    setLevel(3);
    setPosition('Ponteiro');
    setNotes('');
    setShowForm(true);
  };

  const openEditModal = (p, e) => {
    e.stopPropagation();
    setEditingPlayer(p);
    setName(p.name);
    setAvatar(p.avatar || '');
    setLevel(p.level || 3);
    setPosition(p.position || 'Sem posição definida');
    setNotes(p.notes || '');
    setShowForm(true);
  };

  const handleSavePlayer = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Informe o nome completo do jogador.', 'error');
      return;
    }

    const payload = {
      name: name.trim(),
      avatar: avatar.trim(),
      level: Number(level),
      position,
      notes: notes.trim(),
      createdAt: editingPlayer?.createdAt || Date.now()
    };

    try {
      if (editingPlayer) {
        if (hasFirebase && db) {
          await updateDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'players', editingPlayer.id),
            payload
          );
        } else {
          setPlayers((prev) =>
            prev.map((p) => (p.id === editingPlayer.id ? { ...p, ...payload } : p))
          );
        }
        showToast('Jogador atualizado com sucesso!');
      } else {
        if (hasFirebase && db) {
          await addDoc(
            collection(db, 'artifacts', appId, 'public', 'data', 'players'),
            payload
          );
        } else {
          setPlayers((prev) => [{ id: `p_${Date.now()}`, ...payload }, ...prev]);
        }
        showToast('Novo jogador cadastrado!');
      }
      setShowForm(false);
    } catch (err) {
      console.error(err);
      showToast('Erro ao salvar jogador.', 'error');
    }
  };

  const handleDeletePlayer = async (pid, e) => {
    e.stopPropagation();
    try {
      if (hasFirebase && db) {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'players', pid));
      } else {
        setPlayers((prev) => prev.filter((p) => p.id !== pid));
      }
      setConfirmDeleteId(null);
      showToast('Jogador removido do elenco.');
    } catch (err) {
      console.error(err);
      showToast('Erro ao remover jogador.', 'error');
    }
  };

  const filteredPlayers = players.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesPos = positionFilter === 'ALL' || p.position === positionFilter;
    return matchesSearch && matchesPos;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-sport italic text-3xl sm:text-4xl font-black uppercase text-white">
            ELENCO DE <span className="text-[#FF6A00]">JOGADORES</span>
          </h1>
          <p className="text-xs text-[#F2F2F2]/65">
            Toque em um atleta para abrir o perfil estatístico completo.
          </p>
        </div>

        {isOrganizer && (
          <button
            onClick={openCreateModal}
            className="px-5 py-3 rounded-2xl btn-orange-glow text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition"
          >
            <Plus className="w-4 h-4" /> Cadastrar Jogador
          </button>
        )}
      </div>

      {/* Busca e Filtro */}
      <div className="glass-panel rounded-2xl p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#F2F2F2]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar jogador pelo nome..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/45 border border-white/10 text-xs text-white focus:outline-none focus:border-[#FF6A00]"
          />
        </div>

        <select
          value={positionFilter}
          onChange={(e) => setPositionFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-black/45 border border-white/10 text-xs text-white font-bold focus:outline-none focus:border-[#FF6A00]"
        >
          <option value="ALL">Todas as posições</option>
          {POSITIONS.map((pos) => (
            <option key={pos} value={pos}>
              {pos}
            </option>
          ))}
        </select>
      </div>

      {/* Lista de Jogadores */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPlayers.map((player) => {
          const st = playerStatsMap[player.id] || {
            totalPoints: 0,
            wins: 0,
            matchesPlayed: 0
          };
          const lvl = SKILL_LEVELS[player.level] || SKILL_LEVELS[3];

          return (
            <div
              key={player.id}
              onClick={() => onOpenProfile(player.id)}
              className="glass-panel hover:border-[#FF6A00]/50 rounded-3xl p-4 flex flex-col justify-between gap-4 cursor-pointer transition group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <PlayerAvatar player={player} size="md" />
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-base text-white truncate group-hover:text-[#FF8533] transition">
                      {player.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="px-2 py-0.5 rounded-lg bg-white/10 text-[10px] font-bold text-[#F2F2F2]">
                        {player.position}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg border text-[10px] font-extrabold ${lvl.badge}`}
                      >
                        Nível {player.level} • {lvl.label}
                      </span>
                    </div>
                  </div>
                </div>

                {isOrganizer && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => openEditModal(player, e)}
                      className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-[#F2F2F2]/70 hover:text-white transition"
                      title="Editar"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === player.id ? (
                      <button
                        onClick={(e) => handleDeletePlayer(player.id, e)}
                        className="px-2 py-1.5 rounded-xl bg-rose-600 text-white text-[10px] font-black"
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteId(player.id);
                        }}
                        className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-[#F2F2F2]/70 hover:text-rose-400 transition"
                        title="Excluir"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {player.notes && (
                <p className="text-xs text-[#F2F2F2]/60 line-clamp-2">{player.notes}</p>
              )}

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
                <div>
                  <div className="font-sport italic text-xl font-black text-[#FF6A00]">
                    {st.totalPoints}
                  </div>
                  <div className="text-[10px] text-[#F2F2F2]/55 uppercase font-bold">Pontos</div>
                </div>
                <div>
                  <div className="font-sport italic text-xl font-black text-emerald-400">
                    {st.wins}
                  </div>
                  <div className="text-[10px] text-[#F2F2F2]/55 uppercase font-bold">Vitórias</div>
                </div>
                <div>
                  <div className="font-sport italic text-xl font-black text-white">
                    {st.matchesPlayed}
                  </div>
                  <div className="text-[10px] text-[#F2F2F2]/55 uppercase font-bold">Jogos</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Cadastro / Edição de Jogador */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-4 border border-[#FF6A00]/40">
            <div className="flex items-center justify-between">
              <h2 className="font-sport italic text-2xl font-black uppercase text-white">
                {editingPlayer ? 'Editar Jogador' : 'Novo Jogador'}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-2 rounded-xl bg-white/10 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePlayer} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Lucas Andrade"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#FF6A00]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-1">
                    Nível de Habilidade
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white font-bold focus:outline-none focus:border-[#FF6A00]"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} - {SKILL_LEVELS[n].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-1">
                    Posição Preferida
                  </label>
                  <select
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white font-bold focus:outline-none focus:border-[#FF6A00]"
                  >
                    {POSITIONS.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-1">
                  URL da Foto (opcional)
                </label>
                <input
                  type="url"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#FF6A00]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-1">
                  Observações
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Características em quadra..."
                  className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#FF6A00]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 text-xs font-bold text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl btn-orange-glow text-xs font-black text-white"
                >
                  Salvar Jogador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3. HUB DE PARTIDAS (SORTEIO + PLACAR AO VIVO + AGENDA + HISTÓRICO)
// ============================================================================
function MatchesHubView({
  subTab,
  setSubTab,
  players,
  activeLiveMatch,
  finishedMatches,
  events,
  tournaments,
  isOrganizer,
  preselectedPlayers,
  preselectedMeta,
  clearPreselected,
  onStartMatchFromEvent,
  onTournamentMatchFinished,
  onOpenMatchDetails,
  db,
  appId,
  setMatches,
  setEvents,
  setTournaments,
  showToast
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 bg-black/45 p-1.5 rounded-2xl border border-white/10">
          {[
            { id: 'play', label: activeLiveMatch ? 'Placar Ao Vivo' : 'Nova Partida', icon: Play },
            { id: 'agenda', label: 'Agenda & Presença', icon: Calendar },
            { id: 'history', label: 'Histórico', icon: History }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition ${
                  subTab === tab.id
                    ? 'bg-[#FF6A00] text-white shadow'
                    : 'text-[#F2F2F2]/70 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'play' &&
        (activeLiveMatch ? (
          <LiveMatchScoreboard
            match={activeLiveMatch}
            players={players}
            tournaments={tournaments}
            isOrganizer={isOrganizer}
            onTournamentMatchFinished={onTournamentMatchFinished}
            db={db}
            appId={appId}
            setMatches={setMatches}
            setTournaments={setTournaments}
            showToast={showToast}
          />
        ) : (
          <NewMatchSetupView
            players={players}
            isOrganizer={isOrganizer}
            preselectedPlayers={preselectedPlayers}
            preselectedMeta={preselectedMeta}
            clearPreselected={clearPreselected}
            db={db}
            appId={appId}
            setMatches={setMatches}
            showToast={showToast}
          />
        ))}

      {subTab === 'agenda' && (
        <AgendaView
          events={events}
          players={players}
          isOrganizer={isOrganizer}
          onStartMatchFromEvent={onStartMatchFromEvent}
          db={db}
          appId={appId}
          setEvents={setEvents}
          showToast={showToast}
        />
      )}

      {subTab === 'history' && (
        <HistoryView
          finishedMatches={finishedMatches}
          players={players}
          onOpenMatchDetails={onOpenMatchDetails}
        />
      )}
    </div>
  );
}

// ============================================================================
// 3A. CRIAÇÃO DE PARTIDA + SORTEIO INTELIGENTE DE EQUIPES
// ============================================================================
function NewMatchSetupView({
  players,
  isOrganizer,
  preselectedPlayers,
  preselectedMeta,
  clearPreselected,
  db,
  appId,
  setMatches,
  showToast
}) {
  const [date, setDate] = useState(
    preselectedMeta?.date || new Date().toISOString().split('T')[0]
  );
  const [time, setTime] = useState(preselectedMeta?.time || '19:30');
  const [location, setLocation] = useState(
    preselectedMeta?.location || 'Arena Vôlei Club - Quadra 1'
  );
  const [bestOf, setBestOf] = useState(3); // 1 | 3 | 5
  const [pointsPerSet, setPointsPerSet] = useState(25);
  const [tieBreakPoints, setTieBreakPoints] = useState(15);

  const [selectedIds, setSelectedIds] = useState(
    preselectedPlayers && preselectedPlayers.length >= 2
      ? preselectedPlayers
      : players.slice(0, 8).map((p) => p.id)
  );
  const [teamSize, setTeamSize] = useState(4);
  const [drawMode, setDrawMode] = useState('balanced'); // 'balanced' | 'random'
  const [teamAName, setTeamAName] = useState('Time Laranja');
  const [teamBName, setTeamBName] = useState('Time Preto');
  const [drawnResult, setDrawnResult] = useState(null);

  useEffect(() => {
    if (preselectedPlayers && preselectedPlayers.length >= 2) {
      setSelectedIds(preselectedPlayers);
      setTeamSize(Math.min(6, Math.max(1, Math.floor(preselectedPlayers.length / 2))));
      if (preselectedMeta?.date) setDate(preselectedMeta.date);
      if (preselectedMeta?.time) setTime(preselectedMeta.time);
      if (preselectedMeta?.location) setLocation(preselectedMeta.location);
      clearPreselected();
    }
  }, [preselectedPlayers, preselectedMeta, clearPreselected]);

  const togglePlayer = (pid) => {
    setSelectedIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  };

  const handleRunDraw = () => {
    const pool = players.filter((p) => selectedIds.includes(p.id));
    if (pool.length < 2) {
      showToast('Selecione pelo menos 2 jogadores presentes.', 'error');
      return;
    }
    const res = smartBalanceTeams(pool, teamSize, drawMode);
    setDrawnResult(res);
    showToast(
      drawMode === 'balanced'
        ? 'Equipes equilibradas sorteadas com sucesso!'
        : 'Equipes sorteadas aleatoriamente!'
    );
  };

  // Trocar manualmente um jogador entre Time A e Time B
  const handleSwapPlayer = (pid, fromTeam) => {
    if (!drawnResult) return;
    let nextA = [...drawnResult.teamA];
    let nextB = [...drawnResult.teamB];

    if (fromTeam === 'A') {
      const idxA = nextA.findIndex((p) => p.id === pid);
      if (idxA === -1 || nextB.length === 0) return;
      const movedFromA = nextA[idxA];
      const movedFromB = nextB[0];
      nextA[idxA] = movedFromB;
      nextB[0] = movedFromA;
    } else {
      const idxB = nextB.findIndex((p) => p.id === pid);
      if (idxB === -1 || nextA.length === 0) return;
      const movedFromB = nextB[idxB];
      const movedFromA = nextA[0];
      nextB[idxB] = movedFromA;
      nextA[0] = movedFromB;
    }

    const avgA = Number(
      (nextA.reduce((s, p) => s + p.level, 0) / nextA.length).toFixed(2)
    );
    const avgB = Number(
      (nextB.reduce((s, p) => s + p.level, 0) / nextB.length).toFixed(2)
    );

    setDrawnResult({
      teamA: nextA,
      teamB: nextB,
      avgA,
      avgB,
      diff: Number(Math.abs(avgA - avgB).toFixed(2))
    });
  };

  const handleStartLiveMatch = async () => {
    if (!isOrganizer) {
      showToast('Apenas o organizador pode iniciar partidas.', 'error');
      return;
    }
    if (!drawnResult || drawnResult.teamA.length === 0 || drawnResult.teamB.length === 0) {
      showToast('Realize o sorteio das equipes antes de iniciar a partida.', 'error');
      return;
    }

    const newMatch = {
      date,
      time,
      location: location.trim() || 'Quadra Principal',
      status: 'live',
      bestOf: Number(bestOf),
      pointsPerSet: Number(pointsPerSet),
      tieBreakPoints: Number(tieBreakPoints),
      teamAName: teamAName.trim() || 'Time A',
      teamBName: teamBName.trim() || 'Time B',
      teamA: drawnResult.teamA.map((p) => p.id),
      teamB: drawnResult.teamB.map((p) => p.id),
      sets: [{ setNumber: 1, scoreA: 0, scoreB: 0, winner: null }],
      setsWonA: 0,
      setsWonB: 0,
      winnerTeam: null,
      mvpId: null,
      pointEvents: [],
      createdAt: Date.now()
    };

    try {
      if (hasFirebase && db) {
        await addDoc(
          collection(db, 'artifacts', appId, 'public', 'data', 'matches'),
          newMatch
        );
      } else {
        setMatches((prev) => [{ id: `m_${Date.now()}`, ...newMatch }, ...prev]);
      }
      showToast('Partida iniciada! Placar ao vivo liberado.');
    } catch (err) {
      console.error(err);
      showToast('Erro ao iniciar partida.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Configuração da Partida */}
      <div className="glass-panel rounded-3xl p-5 space-y-4">
        <h2 className="font-sport italic text-2xl font-black uppercase text-white flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#FF6A00]" /> Configuração da Partida
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#F2F2F2]/65 mb-1">Data</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#FF6A00]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#F2F2F2]/65 mb-1">Horário</label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#FF6A00]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#F2F2F2]/65 mb-1">
              Local / Quadra
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#FF6A00]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#F2F2F2]/65 mb-1">
              Formato do Jogo
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { val: 1, label: '1 Set' },
                { val: 3, label: 'Melhor de 3' },
                { val: 5, label: 'Melhor de 5' }
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setBestOf(opt.val)}
                  className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                    bestOf === opt.val
                      ? 'bg-[#FF6A00] text-white'
                      : 'bg-black/45 border border-white/10 text-[#F2F2F2]/75'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#F2F2F2]/65 mb-1">
              Pontos por Set
            </label>
            <select
              value={pointsPerSet}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPointsPerSet(v);
                if (v <= 10) setTieBreakPoints(7);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white font-bold focus:outline-none focus:border-[#FF6A00]"
            >
              <option value={7}>7 Pontos (Set Rápido)</option>
              <option value={10}>10 Pontos (Curto)</option>
              <option value={15}>15 Pontos (Set Curto)</option>
              <option value={21}>21 Pontos</option>
              <option value={25}>25 Pontos (Oficial)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#F2F2F2]/65 mb-1">
              Tie-Break (Set Decisivo)
            </label>
            <select
              value={tieBreakPoints}
              onChange={(e) => setTieBreakPoints(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white font-bold focus:outline-none focus:border-[#FF6A00]"
            >
              <option value={7}>7 Pontos</option>
              <option value={10}>10 Pontos</option>
              <option value={15}>15 Pontos</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sorteio Inteligente de Equipes */}
      <div className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-sport italic text-2xl font-black uppercase text-white flex items-center gap-2">
              <Shuffle className="w-5 h-5 text-[#FF6A00]" /> Sorteio Inteligente de Equipes
            </h2>
            <p className="text-xs text-[#F2F2F2]/65">
              Selecione os presentes ({selectedIds.length} selecionados) e gere times equilibrados.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={teamSize}
              onChange={(e) => setTeamSize(Number(e.target.value))}
              className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white font-bold"
            >
              {[2, 3, 4, 5, 6].map((sz) => (
                <option key={sz} value={sz}>
                  {sz} vs {sz} jogadores
                </option>
              ))}
            </select>

            <div className="flex bg-black/50 p-1 rounded-xl border border-white/15">
              <button
                type="button"
                onClick={() => setDrawMode('balanced')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  drawMode === 'balanced' ? 'bg-[#FF6A00] text-white' : 'text-[#F2F2F2]/65'
                }`}
              >
                Balanceado
              </button>
              <button
                type="button"
                onClick={() => setDrawMode('random')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  drawMode === 'random' ? 'bg-[#FF6A00] text-white' : 'text-[#F2F2F2]/65'
                }`}
              >
                Aleatório
              </button>
            </div>
          </div>
        </div>

        {/* Grade de Seleção de Jogadores */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#F2F2F2]/65 font-bold">Jogadores Presentes:</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds(players.map((p) => p.id))}
              className="text-[#FF8533] font-bold hover:underline"
            >
              Selecionar todos
            </button>
            <span className="text-white/20">|</span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-[#F2F2F2]/55 font-bold hover:underline"
            >
              Limpar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {players.map((p) => {
            const active = selectedIds.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => togglePlayer(p.id)}
                className={`p-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition ${
                  active
                    ? 'bg-[#FF6A00]/18 border-[#FF6A00] text-white'
                    : 'bg-black/35 border-white/10 text-[#F2F2F2]/60 hover:border-white/25'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 ${
                    active ? 'bg-[#FF6A00] text-white' : 'bg-white/10 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold truncate">{p.name}</div>
                  <div className="text-[10px] text-[#F2F2F2]/55 truncate">
                    Nív {p.level} • {p.position}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={handleRunDraw}
            className="px-6 py-3 rounded-2xl btn-orange-glow text-white text-xs sm:text-sm font-black flex items-center gap-2 transition"
          >
            <Shuffle className="w-4 h-4" />
            {drawnResult ? 'Sortear Novamente' : 'Gerar Equipes'}
          </button>
        </div>

        {/* Resultado Visual do Sorteio */}
        {drawnResult && (
          <div className="pt-4 border-t border-white/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-black/40 p-3 rounded-2xl border border-white/10">
              <div className="text-xs font-bold text-[#F2F2F2]/75">
                Diferença de habilidade entre equipes:{' '}
                <span className="text-[#FF8533] font-black">{drawnResult.diff} pts</span>
              </div>
              <span className="text-[11px] text-[#F2F2F2]/55">
                Use o ícone <ArrowLeftRight className="w-3 h-3 inline text-[#FF6A00]" /> para trocar atletas manualmente
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Time A */}
              <div className="glass-panel-orange rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={teamAName}
                    onChange={(e) => setTeamAName(e.target.value)}
                    className="font-sport italic text-2xl font-black uppercase bg-transparent border-b border-[#FF6A00]/40 text-white focus:outline-none w-44"
                  />
                  <span className="px-2.5 py-1 rounded-xl bg-[#FF6A00] text-white text-xs font-black">
                    Média {drawnResult.avgA}
                  </span>
                </div>

                <div className="space-y-2">
                  {drawnResult.teamA.map((p) => (
                    <div
                      key={p.id}
                      className="bg-black/45 rounded-xl p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar player={p} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {p.name}
                          </div>
                          <div className="text-[10px] text-[#F2F2F2]/60">
                            {p.position} • Nível {p.level}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSwapPlayer(p.id, 'A')}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-[#FF6A00] text-white transition"
                        title="Trocar para o outro time"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Time B */}
              <div className="glass-panel rounded-2xl p-4 space-y-3 border border-white/15">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={teamBName}
                    onChange={(e) => setTeamBName(e.target.value)}
                    className="font-sport italic text-2xl font-black uppercase bg-transparent border-b border-white/25 text-white focus:outline-none w-44"
                  />
                  <span className="px-2.5 py-1 rounded-xl bg-white/15 text-white text-xs font-black">
                    Média {drawnResult.avgB}
                  </span>
                </div>

                <div className="space-y-2">
                  {drawnResult.teamB.map((p) => (
                    <div
                      key={p.id}
                      className="bg-black/45 rounded-xl p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar player={p} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {p.name}
                          </div>
                          <div className="text-[10px] text-[#F2F2F2]/60">
                            {p.position} • Nível {p.level}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSwapPlayer(p.id, 'B')}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-[#FF6A00] text-white transition"
                        title="Trocar para o outro time"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {isOrganizer && (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleStartLiveMatch}
                  className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black text-sm font-black flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 transition"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Iniciar Partida no Placar Ao Vivo
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 3B. PLACAR AO VIVO + REGISTRO INDIVIDUAL DE PONTOS + RESET + CORREÇÃO
// ============================================================================
function LiveMatchScoreboard({
  match,
  players,
  tournaments = [],
  isOrganizer,
  onTournamentMatchFinished,
  db,
  appId,
  setMatches,
  setTournaments,
  showToast
}) {
  const [scoringModalTeam, setScoringModalTeam] = useState(null); // 'A' | 'B' | null
  const [selectedScorerId, setSelectedScorerId] = useState('');
  const [editingPointEvent, setEditingPointEvent] = useState(null);
  const [showResetModal, setShowResetModal] = useState(false);

  const playerMap = useMemo(() => {
    const map = {};
    players.forEach((p) => (map[p.id] = p));
    return map;
  }, [players]);

  const sets = match.sets || [{ setNumber: 1, scoreA: 0, scoreB: 0, winner: null }];
  const currentSetIndex = sets.length - 1;
  const currentSet = sets[currentSetIndex];
  const setsToWin = Math.ceil((match.bestOf || 3) / 2);

  const isTieBreak = match.bestOf > 1 && sets.length === match.bestOf;
  const targetPoints = isTieBreak
    ? Number(match.tieBreakPoints || 15)
    : Number(match.pointsPerSet || 25);

  const persistMatchUpdate = async (updatedFields) => {
    if (hasFirebase && db) {
      await updateDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'matches', match.id),
        updatedFields
      );
    } else {
      setMatches((prev) =>
        prev.map((m) => (m.id === match.id ? { ...m, ...updatedFields } : m))
      );
    }
  };

  // Sincroniza resultado quando a partida pertence a um torneio
  const syncResultWithTournament = async (
    winnerTeam,
    finalSets,
    finalSetsWonA,
    finalSetsWonB,
    matchId
  ) => {
    if (!match.tournamentId || !match.tournamentFixtureId) return;
    const tour = tournaments.find((t) => t.id === match.tournamentId);
    if (!tour) return;

    const winnerTeamId =
      winnerTeam === 'A' ? match.tournamentTeamAId : match.tournamentTeamBId;

    const updatedFixtures = (tour.fixtures || []).map((f) => ({ ...f }));
    const targetIdx = updatedFixtures.findIndex((f) => f.id === match.tournamentFixtureId);

    if (targetIdx !== -1) {
      updatedFixtures[targetIdx] = {
        ...updatedFixtures[targetIdx],
        status: 'finished',
        setsWonA: finalSetsWonA,
        setsWonB: finalSetsWonB,
        sets: finalSets,
        winnerTeamId,
        matchId
      };

      // Se for Mata-Mata, avança o vencedor automaticamente para a próxima fase
      if (tour.format === 'knockout') {
        const finishedFx = updatedFixtures[targetIdx];
        const nextRound = (finishedFx.round || 1) + 1;
        const nextSlot = Math.floor((finishedFx.slotIndex || 0) / 2);
        const nextFxIdx = updatedFixtures.findIndex(
          (f) => f.round === nextRound && f.slotIndex === nextSlot
        );
        if (nextFxIdx !== -1) {
          if ((finishedFx.slotIndex || 0) % 2 === 0) {
            updatedFixtures[nextFxIdx].teamAId = winnerTeamId;
          } else {
            updatedFixtures[nextFxIdx].teamBId = winnerTeamId;
          }
        }
      }
    }

    if (hasFirebase && db) {
      await updateDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'tournaments', tour.id),
        { fixtures: updatedFixtures }
      );
    } else if (setTournaments) {
      setTournaments((prev) =>
        prev.map((t) => (t.id === tour.id ? { ...t, fixtures: updatedFixtures } : t))
      );
    }
  };

  const openPointModal = (team) => {
    if (!isOrganizer) {
      showToast('Apenas o organizador pode registrar pontos.', 'error');
      return;
    }
    const roster = team === 'A' ? match.teamA || [] : match.teamB || [];
    setSelectedScorerId(roster[0] || '');
    setScoringModalTeam(team);
  };

  const handleConfirmPoint = async (pointType) => {
    if (!scoringModalTeam) return;

    const newPointEvent = {
      id: `pe_${Date.now()}`,
      set: currentSet.setNumber,
      team: scoringModalTeam,
      playerId: selectedScorerId || null,
      type: pointType,
      timestamp: Date.now()
    };

    const nextScoreA = currentSet.scoreA + (scoringModalTeam === 'A' ? 1 : 0);
    const nextScoreB = currentSet.scoreB + (scoringModalTeam === 'B' ? 1 : 0);

    const setWonByA = nextScoreA >= targetPoints && nextScoreA - nextScoreB >= 2;
    const setWonByB = nextScoreB >= targetPoints && nextScoreB - nextScoreA >= 2;

    const updatedCurrentSet = {
      ...currentSet,
      scoreA: nextScoreA,
      scoreB: nextScoreB,
      winner: setWonByA ? 'A' : setWonByB ? 'B' : null
    };

    const newSets = [...sets];
    newSets[currentSetIndex] = updatedCurrentSet;

    let newSetsWonA = match.setsWonA || 0;
    let newSetsWonB = match.setsWonB || 0;
    if (setWonByA) newSetsWonA += 1;
    if (setWonByB) newSetsWonB += 1;

    const newPointEvents = [...(match.pointEvents || []), newPointEvent];

    // Verifica se o jogo acabou
    if (newSetsWonA >= setsToWin || newSetsWonB >= setsToWin) {
      const winnerTeam = newSetsWonA >= setsToWin ? 'A' : 'B';
      // Calcula MVP (maior pontuador do time vencedor ou da partida)
      const tally = {};
      newPointEvents.forEach((ev) => {
        if (ev.playerId) tally[ev.playerId] = (tally[ev.playerId] || 0) + 1;
      });
      const mvpId =
        Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

      await persistMatchUpdate({
        sets: newSets,
        setsWonA: newSetsWonA,
        setsWonB: newSetsWonB,
        pointEvents: newPointEvents,
        status: 'finished',
        winnerTeam,
        mvpId
      });

      await syncResultWithTournament(
        winnerTeam,
        newSets,
        newSetsWonA,
        newSetsWonB,
        match.id
      );

      setScoringModalTeam(null);
      const wLabel =
        winnerTeam === 'A' ? match.teamAName || 'Time A' : match.teamBName || 'Time B';
      showToast(`Fim de jogo! Vitória de ${wLabel}!`);

      if (match.tournamentId && onTournamentMatchFinished) {
        onTournamentMatchFinished(match.tournamentId, match.id);
      }
    } else if (setWonByA || setWonByB) {
      // Inicia próximo set
      newSets.push({
        setNumber: currentSet.setNumber + 1,
        scoreA: 0,
        scoreB: 0,
        winner: null
      });
      await persistMatchUpdate({
        sets: newSets,
        setsWonA: newSetsWonA,
        setsWonB: newSetsWonB,
        pointEvents: newPointEvents
      });
      setScoringModalTeam(null);
      showToast(`Set ${currentSet.setNumber} encerrado! Iniciando Set ${currentSet.setNumber + 1}.`);
    } else {
      await persistMatchUpdate({
        sets: newSets,
        pointEvents: newPointEvents
      });
      setScoringModalTeam(null);
    }
  };

  // Desfazer último ponto do set atual
  const handleUndoLastPoint = async () => {
    if (!isOrganizer) return;
    const eventsInSet = (match.pointEvents || []).filter(
      (ev) => ev.set === currentSet.setNumber
    );
    if (eventsInSet.length === 0) {
      showToast('Nenhum ponto para desfazer neste set.', 'error');
      return;
    }
    const lastEv = eventsInSet[eventsInSet.length - 1];
    const remainingEvents = (match.pointEvents || []).filter((ev) => ev.id !== lastEv.id);
    const updatedCurrentSet = {
      ...currentSet,
      scoreA: Math.max(0, currentSet.scoreA - (lastEv.team === 'A' ? 1 : 0)),
      scoreB: Math.max(0, currentSet.scoreB - (lastEv.team === 'B' ? 1 : 0))
    };
    const newSets = [...sets];
    newSets[currentSetIndex] = updatedCurrentSet;

    await persistMatchUpdate({
      sets: newSets,
      pointEvents: remainingEvents
    });
    showToast('Último ponto removido.');
  };

  // Resetar placar (set atual ou partida inteira)
  const handleResetScoreboard = async (scope) => {
    if (!isOrganizer) return;
    if (scope === 'set') {
      const remainingEvents = (match.pointEvents || []).filter(
        (ev) => ev.set !== currentSet.setNumber
      );
      const newSets = [...sets];
      newSets[currentSetIndex] = { ...currentSet, scoreA: 0, scoreB: 0, winner: null };
      await persistMatchUpdate({
        sets: newSets,
        pointEvents: remainingEvents
      });
      showToast(`Placar do Set ${currentSet.setNumber} zerado (0 x 0)!`);
    } else {
      await persistMatchUpdate({
        sets: [{ setNumber: 1, scoreA: 0, scoreB: 0, winner: null }],
        setsWonA: 0,
        setsWonB: 0,
        pointEvents: []
      });
      showToast('Placar da partida inteira resetado!');
    }
    setShowResetModal(false);
  };

  // Finalizar partida manualmente
  const handleFinishMatchManually = async () => {
    if (!isOrganizer) return;
    let wonA = match.setsWonA || 0;
    let wonB = match.setsWonB || 0;
    if (wonA === wonB) {
      if (currentSet.scoreA >= currentSet.scoreB) wonA += 1;
      else wonB += 1;
    }
    const winnerTeam = wonA >= wonB ? 'A' : 'B';
    const tally = {};
    (match.pointEvents || []).forEach((ev) => {
      if (ev.playerId) tally[ev.playerId] = (tally[ev.playerId] || 0) + 1;
    });
    const mvpId = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    await persistMatchUpdate({
      setsWonA: wonA,
      setsWonB: wonB,
      status: 'finished',
      winnerTeam,
      mvpId
    });

    await syncResultWithTournament(winnerTeam, sets, wonA, wonB, match.id);
    showToast('Partida encerrada e salva no histórico!');

    if (match.tournamentId && onTournamentMatchFinished) {
      onTournamentMatchFinished(match.tournamentId, match.id);
    }
  };

  // Salvar edição de um ponto lançado incorretamente
  const handleSaveEditedPoint = async (newPlayerId, newType) => {
    if (!editingPointEvent) return;
    const updatedEvents = (match.pointEvents || []).map((ev) =>
      ev.id === editingPointEvent.id
        ? { ...ev, playerId: newPlayerId || null, type: newType }
        : ev
    );
    await persistMatchUpdate({ pointEvents: updatedEvents });
    setEditingPointEvent(null);
    showToast('Registro de ponto corrigido!');
  };

  const activeRosterForModal =
    scoringModalTeam === 'A' ? match.teamA || [] : match.teamB || [];

  return (
    <div className="space-y-5">
      {/* Barra Superior do Jogo Ao Vivo */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-black text-[10px] font-black uppercase animate-pulse">
              Ao Vivo • Set {currentSet.setNumber}
            </span>
            <span className="text-xs text-[#F2F2F2]/65">
              Vai a {targetPoints} pts (dif. 2)
            </span>
          </div>
          <div className="text-xs text-[#F2F2F2]/55 mt-1">
            {match.location} • {match.date}
          </div>
        </div>

        {isOrganizer && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleUndoLastPoint}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white flex items-center gap-1.5 transition"
              title="Desfazer último ponto"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#FF6A00]" /> Desfazer
            </button>
            <button
              onClick={() => setShowResetModal(true)}
              className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-extrabold flex items-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Resetar Placar
            </button>
            <button
              onClick={handleFinishMatchManually}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 transition"
            >
              <Flag className="w-3.5 h-3.5" /> Finalizar Jogo
            </button>
          </div>
        )}
      </div>

      {/* Placar Gigante Central */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card Time A */}
        <div className="glass-panel-orange rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#FF8533]">
                Equipe A
              </span>
              <h2 className="font-sport italic text-3xl font-black uppercase text-white">
                {match.teamAName || 'Time A'}
              </h2>
            </div>
            <div className="px-3.5 py-1.5 rounded-2xl bg-black/50 border border-[#FF6A00]/40 text-center">
              <div className="font-sport italic text-2xl font-black text-[#FF6A00]">
                {match.setsWonA || 0}
              </div>
              <div className="text-[9px] font-bold uppercase text-[#F2F2F2]/60">Sets</div>
            </div>
          </div>

          <div className="text-center py-3">
            <div className="font-sport italic text-8xl sm:text-9xl font-black text-white leading-none drop-shadow-[0_4px_24px_rgba(255,106,0,0.35)]">
              {currentSet.scoreA}
            </div>
          </div>

          <button
            onClick={() => openPointModal('A')}
            className="w-full py-4 rounded-2xl btn-orange-glow text-white font-sport italic text-2xl font-black uppercase tracking-wide flex items-center justify-center gap-2 transition active:scale-95"
          >
            <Plus className="w-6 h-6" /> Ponto {match.teamAName || 'Time A'}
          </button>

          {/* Atletas do Time A */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(match.teamA || []).map((pid) => (
              <span
                key={pid}
                className="px-2.5 py-1 rounded-xl bg-black/45 border border-white/10 text-[11px] font-bold text-white"
              >
                {playerMap[pid]?.name || 'Atleta'}
              </span>
            ))}
          </div>
        </div>

        {/* Card Time B */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 border border-white/15">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#F2F2F2]/60">
                Equipe B
              </span>
              <h2 className="font-sport italic text-3xl font-black uppercase text-white">
                {match.teamBName || 'Time B'}
              </h2>
            </div>
            <div className="px-3.5 py-1.5 rounded-2xl bg-black/50 border border-white/15 text-center">
              <div className="font-sport italic text-2xl font-black text-white">
                {match.setsWonB || 0}
              </div>
              <div className="text-[9px] font-bold uppercase text-[#F2F2F2]/60">Sets</div>
            </div>
          </div>

          <div className="text-center py-3">
            <div className="font-sport italic text-8xl sm:text-9xl font-black text-white leading-none">
              {currentSet.scoreB}
            </div>
          </div>

          <button
            onClick={() => openPointModal('B')}
            className="w-full py-4 rounded-2xl bg-white hover:bg-[#F2F2F2] text-[#111111] font-sport italic text-2xl font-black uppercase tracking-wide flex items-center justify-center gap-2 shadow-xl transition active:scale-95"
          >
            <Plus className="w-6 h-6" /> Ponto {match.teamBName || 'Time B'}
          </button>

          {/* Atletas do Time B */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(match.teamB || []).map((pid) => (
              <span
                key={pid}
                className="px-2.5 py-1 rounded-xl bg-black/45 border border-white/10 text-[11px] font-bold text-white"
              >
                {playerMap[pid]?.name || 'Atleta'}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Histórico de Sets e Pontos Lançados */}
      <div className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-sport italic text-xl font-black uppercase text-white">
            Parciais & Scout Individual
          </h3>
          <div className="flex gap-2">
            {sets.map((s) => (
              <span
                key={s.setNumber}
                className={`px-3 py-1 rounded-xl text-xs font-extrabold border ${
                  s.setNumber === currentSet.setNumber
                    ? 'bg-[#FF6A00]/20 border-[#FF6A00] text-[#FF8533]'
                    : 'bg-black/40 border-white/10 text-white'
                }`}
              >
                Set {s.setNumber}: {s.scoreA} x {s.scoreB}
              </span>
            ))}
          </div>
        </div>

        {(match.pointEvents || []).length === 0 ? (
          <p className="text-xs text-[#F2F2F2]/55 text-center py-4">
            Nenhum ponto registrado ainda. Toque nos botões acima para marcar pontos e atribuir o atleta.
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {[...(match.pointEvents || [])].reverse().map((ev) => {
              const scorer = ev.playerId ? playerMap[ev.playerId] : null;
              return (
                <div
                  key={ev.id}
                  className="bg-black/40 rounded-xl px-3.5 py-2.5 border border-white/10 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                        ev.team === 'A'
                          ? 'bg-[#FF6A00] text-white'
                          : 'bg-white text-black'
                      }`}
                    >
                      {ev.team === 'A' ? match.teamAName : match.teamBName}
                    </span>
                    <span className="font-extrabold text-white truncate">
                      {scorer ? scorer.name : 'Ponto da Equipe'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold text-[#F2F2F2]/80">
                      {ev.type}
                    </span>
                    <span className="text-[10px] text-[#F2F2F2]/45">Set {ev.set}</span>
                  </div>

                  {isOrganizer && (
                    <button
                      onClick={() => setEditingPointEvent(ev)}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#F2F2F2]/70 hover:text-white"
                      title="Corrigir registro"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de Seleção de Autor e Fundamento do Ponto */}
      {scoringModalTeam && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-4 border border-[#FF6A00]/50">
            <div className="flex items-center justify-between">
              <h3 className="font-sport italic text-2xl font-black uppercase text-white">
                Ponto para{' '}
                <span className="text-[#FF6A00]">
                  {scoringModalTeam === 'A' ? match.teamAName : match.teamBName}
                </span>
              </h3>
              <button
                onClick={() => setScoringModalTeam(null)}
                className="p-2 rounded-xl bg-white/10 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-2">
                Quem marcou o ponto?
              </label>
              <div className="grid grid-cols-2 gap-2">
                {activeRosterForModal.map((pid) => {
                  const p = playerMap[pid];
                  const active = selectedScorerId === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => setSelectedScorerId(pid)}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition ${
                        active
                          ? 'bg-[#FF6A00]/25 border-[#FF6A00] text-white'
                          : 'bg-black/45 border-white/10 text-[#F2F2F2]/75'
                      }`}
                    >
                      <PlayerAvatar player={p} size="sm" />
                      <span className="text-xs font-extrabold truncate">
                        {p?.name || 'Atleta'}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setSelectedScorerId('')}
                  className={`p-2.5 rounded-xl border text-xs font-bold ${
                    selectedScorerId === ''
                      ? 'bg-[#FF6A00]/25 border-[#FF6A00] text-white'
                      : 'bg-black/45 border-white/10 text-[#F2F2F2]/60'
                  }`}
                >
                  Erro do Adversário
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-2">
                Fundamento / Categoria:
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {POINT_TYPES.map((pt) => {
                  const Icon = pt.icon;
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => handleConfirmPoint(pt.id)}
                      className={`p-3 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg transition hover:scale-[1.02] ${pt.color}`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{pt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Resetar Placar */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-sm w-full p-6 space-y-4 border border-amber-500/40">
            <h3 className="font-sport italic text-2xl font-black uppercase text-white">
              Resetar Placar
            </h3>
            <p className="text-xs text-[#F2F2F2]/75">
              Escolha se deseja zerar apenas o set atual ou reiniciar a partida inteira do zero.
            </p>
            <div className="space-y-2.5">
              <button
                onClick={() => handleResetScoreboard('set')}
                className="w-full py-3 rounded-2xl bg-amber-500 text-black text-xs font-black"
              >
                Zerar Set Atual (0 x 0)
              </button>
              <button
                onClick={() => handleResetScoreboard('match')}
                className="w-full py-3 rounded-2xl bg-rose-600 text-white text-xs font-black"
              >
                Resetar Partida Inteira
              </button>
              <button
                onClick={() => setShowResetModal(false)}
                className="w-full py-2.5 rounded-2xl bg-white/10 text-white text-xs font-bold"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Correção de Ponto */}
      {editingPointEvent && (
        <EditPointModal
          event={editingPointEvent}
          roster={
            editingPointEvent.team === 'A' ? match.teamA || [] : match.teamB || []
          }
          playerMap={playerMap}
          onSave={handleSaveEditedPoint}
          onClose={() => setEditingPointEvent(null)}
        />
      )}
    </div>
  );
}

function EditPointModal({ event, roster, playerMap, onSave, onClose }) {
  const [pid, setPid] = useState(event.playerId || '');
  const [ptype, setPtype] = useState(event.type || 'Ataque');

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-panel rounded-3xl max-w-sm w-full p-6 space-y-4 border border-[#FF6A00]/40">
        <h3 className="font-sport italic text-2xl font-black uppercase text-white">
          Corrigir Registro de Ponto
        </h3>

        <div>
          <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-1">Jogador</label>
          <select
            value={pid}
            onChange={(e) => setPid(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white font-bold"
          >
            <option value="">Erro do Adversário</option>
            {roster.map((id) => (
              <option key={id} value={id}>
                {playerMap[id]?.name || id}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-1">Fundamento</label>
          <select
            value={ptype}
            onChange={(e) => setPtype(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white font-bold"
          >
            {POINT_TYPES.map((pt) => (
              <option key={pt.id} value={pt.id}>
                {pt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold text-white"
          >
            Cancelar
          </button>
          <button
            onClick={() => onSave(pid, ptype)}
            className="px-4 py-2 rounded-xl btn-orange-glow text-xs font-black text-white"
          >
            Salvar Correção
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3C. AGENDA E CONFIRMAÇÃO DE PRESENÇA
// ============================================================================
function AgendaView({
  events,
  players,
  isOrganizer,
  onStartMatchFromEvent,
  db,
  appId,
  setEvents,
  showToast
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('Rachão Vôlei Club');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('20:00');
  const [location, setLocation] = useState('Quadra Poliesportiva');

  const playerMap = useMemo(() => {
    const m = {};
    players.forEach((p) => (m[p.id] = p));
    return m;
  }, [players]);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    const payload = {
      title: title.trim() || 'Jogo de Vôlei',
      date,
      time,
      location: location.trim() || 'Quadra Principal',
      confirmedIds: [],
      declinedIds: [],
      createdAt: Date.now()
    };

    if (hasFirebase && db) {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'events'), payload);
    } else {
      setEvents((prev) => [{ id: `ev_${Date.now()}`, ...payload }, ...prev]);
    }
    setShowCreate(false);
    showToast('Evento criado na agenda!');
  };

  const togglePlayerPresence = async (ev, pid) => {
    const confirmed = [...(ev.confirmedIds || [])];
    const declined = [...(ev.declinedIds || [])];
    const exists = confirmed.includes(pid);

    const nextConfirmed = exists
      ? confirmed.filter((id) => id !== pid)
      : [...confirmed, pid];
    const nextDeclined = declined.filter((id) => id !== pid);

    if (hasFirebase && db) {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'events', ev.id), {
        confirmedIds: nextConfirmed,
        declinedIds: nextDeclined
      });
    } else {
      setEvents((prev) =>
        prev.map((item) =>
          item.id === ev.id
            ? { ...item, confirmedIds: nextConfirmed, declinedIds: nextDeclined }
            : item
        )
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-sport italic text-3xl font-black uppercase text-white">
          AGENDA DE <span className="text-[#FF6A00]">JOGOS</span>
        </h2>
        {isOrganizer && (
          <button
            onClick={() => setShowCreate(true)}
            className="px-4 py-2.5 rounded-2xl btn-orange-glow text-xs font-black text-white flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Agendar Jogo
          </button>
        )}
      </div>

      <div className="space-y-4">
        {events.map((ev) => (
          <div key={ev.id} className="glass-panel rounded-3xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-lg text-white">{ev.title}</h3>
                <div className="flex flex-wrap gap-3 text-xs text-[#F2F2F2]/65 mt-1">
                  <span>
                    📅 {ev.date} às {ev.time}
                  </span>
                  <span>📍 {ev.location}</span>
                  <span className="text-emerald-400 font-extrabold">
                    • {(ev.confirmedIds || []).length} confirmados
                  </span>
                </div>
              </div>

              {isOrganizer && (
                <button
                  onClick={() => onStartMatchFromEvent(ev)}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-black flex items-center gap-1.5 self-start"
                >
                  <Shuffle className="w-4 h-4" /> Sortear Times com Confirmados
                </button>
              )}
            </div>

            <div>
              <div className="text-[11px] font-bold text-[#F2F2F2]/60 mb-2">
                Toque nos jogadores para confirmar / remover presença:
              </div>
              <div className="flex flex-wrap gap-2">
                {players.map((p) => {
                  const isConfirmed = (ev.confirmedIds || []).includes(p.id);
                  return (
                    <button
                      key={p.id}
                      onClick={() => togglePlayerPresence(ev, p.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                        isConfirmed
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                          : 'bg-black/40 border-white/10 text-[#F2F2F2]/55'
                      }`}
                    >
                      {isConfirmed ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>{playerMap[p.id]?.name || p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-4 border border-[#FF6A00]/40">
            <h3 className="font-sport italic text-2xl font-black uppercase text-white">
              Novo Evento na Agenda
            </h3>
            <form onSubmit={handleCreateEvent} className="space-y-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título do jogo"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
                />
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
                />
              </div>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Local / Quadra"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl btn-orange-glow text-xs font-black text-white"
                >
                  Criar Evento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3D. HISTÓRICO DE PARTIDAS
// ============================================================================
function HistoryView({ finishedMatches, players, onOpenMatchDetails }) {
  const playerMap = useMemo(() => {
    const m = {};
    players.forEach((p) => (m[p.id] = p));
    return m;
  }, [players]);

  return (
    <div className="space-y-4">
      <h2 className="font-sport italic text-3xl font-black uppercase text-white">
        HISTÓRICO DE <span className="text-[#FF6A00]">PARTIDAS</span>
      </h2>

      {finishedMatches.length === 0 ? (
        <div className="glass-panel rounded-3xl p-8 text-center text-xs text-[#F2F2F2]/60">
          Nenhuma partida finalizada ainda.
        </div>
      ) : (
        <div className="space-y-3">
          {finishedMatches.map((m) => (
            <div
              key={m.id}
              onClick={() => onOpenMatchDetails(m.id)}
              className="glass-panel hover:border-[#FF6A00]/45 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[11px] text-[#F2F2F2]/60">
                  <span>
                    {m.date} • {m.location}
                  </span>
                  {m.mvpId && playerMap[m.mvpId] && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FF6A00]/20 text-[#FF8533] font-extrabold">
                      MVP: {playerMap[m.mvpId].name}
                    </span>
                  )}
                </div>

                <div className="font-sport italic text-2xl font-black text-white flex items-center gap-3">
                  <span className={m.winnerTeam === 'A' ? 'text-[#FF6A00]' : ''}>
                    {m.teamAName || 'Time A'} ({m.setsWonA})
                  </span>
                  <span className="text-white/30 text-sm">VS</span>
                  <span className={m.winnerTeam === 'B' ? 'text-[#FF6A00]' : ''}>
                    ({m.setsWonB}) {m.teamBName || 'Time B'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  {(m.sets || []).map((s, i) => (
                    <span
                      key={i}
                      className="px-2 py-1 rounded-lg bg-white/10 text-[11px] font-bold text-white"
                    >
                      {s.scoreA}-{s.scoreB}
                    </span>
                  ))}
                </div>
                <ChevronRight className="w-4 h-4 text-[#FF6A00]" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. MÓDULO DE TORNEIOS (PONTOS CORRIDOS IDA/VOLTA & SÓ MATA-MATA)
// ============================================================================
function TournamentsView({
  players,
  tournaments,
  isOrganizer,
  focusedTournamentId,
  recentTournamentMatchId,
  onClearRecentBanner,
  onStartFixtureMatch,
  onOpenMatchDetails,
  db,
  appId,
  setTournaments,
  showToast
}) {
  const [selectedTournamentId, setSelectedTournamentId] = useState(
    focusedTournamentId || tournaments[0]?.id || null
  );
  const [innerTab, setInnerTab] = useState('bracket'); // 'bracket' | 'upcoming' | 'played'
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [confirmDeleteTourId, setConfirmDeleteTourId] = useState(null);

  useEffect(() => {
    if (focusedTournamentId && tournaments.some((t) => t.id === focusedTournamentId)) {
      setSelectedTournamentId(focusedTournamentId);
    }
  }, [focusedTournamentId, tournaments]);

  useEffect(() => {
    if (
      (!selectedTournamentId ||
        !tournaments.some((t) => t.id === selectedTournamentId)) &&
      tournaments.length > 0
    ) {
      setSelectedTournamentId(tournaments[0].id);
    }
  }, [tournaments, selectedTournamentId]);

  const activeTournament = useMemo(
    () => tournaments.find((t) => t.id === selectedTournamentId) || null,
    [tournaments, selectedTournamentId]
  );

  const playerMap = useMemo(() => {
    const m = {};
    players.forEach((p) => (m[p.id] = p));
    return m;
  }, [players]);

  const teamMap = useMemo(() => {
    const m = {};
    (activeTournament?.teams || []).forEach((t) => (m[t.id] = t));
    return m;
  }, [activeTournament]);

  // Tabela de Classificação para Pontos Corridos
  const standings = useMemo(() => {
    if (!activeTournament || activeTournament.format !== 'round_robin') return [];
    const table = {};
    (activeTournament.teams || []).forEach((t) => {
      table[t.id] = {
        ...t,
        pts: 0,
        played: 0,
        wins: 0,
        losses: 0,
        setsFor: 0,
        setsAgainst: 0,
        setDiff: 0
      };
    });

    (activeTournament.fixtures || []).forEach((fx) => {
      if (fx.status !== 'finished') return;
      const a = table[fx.teamAId];
      const b = table[fx.teamBId];
      if (!a || !b) return;

      a.played += 1;
      b.played += 1;
      a.setsFor += fx.setsWonA || 0;
      a.setsAgainst += fx.setsWonB || 0;
      b.setsFor += fx.setsWonB || 0;
      b.setsAgainst += fx.setsWonA || 0;

      if (fx.winnerTeamId === fx.teamAId) {
        a.wins += 1;
        a.pts += 3;
        b.losses += 1;
      } else if (fx.winnerTeamId === fx.teamBId) {
        b.wins += 1;
        b.pts += 3;
        a.losses += 1;
      }
    });

    return Object.values(table)
      .map((row) => ({ ...row, setDiff: row.setsFor - row.setsAgainst }))
      .sort((a, b) => b.pts - a.pts || b.wins - a.wins || b.setDiff - a.setDiff);
  }, [activeTournament]);

  const upcomingFixtures = useMemo(() => {
    if (!activeTournament) return [];
    return (activeTournament.fixtures || []).filter((f) => f.status !== 'finished');
  }, [activeTournament]);

  const finishedFixtures = useMemo(() => {
    if (!activeTournament) return [];
    return (activeTournament.fixtures || []).filter((f) => f.status === 'finished');
  }, [activeTournament]);

  const readyNextFixtures = useMemo(() => {
    if (!activeTournament) return [];
    return (activeTournament.fixtures || [])
      .filter((f) => f.status === 'scheduled' && f.teamAId && f.teamBId)
      .sort((a, b) => (a.round || 0) - (b.round || 0));
  }, [activeTournament]);

  const nextScheduledFixture = readyNextFixtures[0] || null;

  const justFinishedFixture = useMemo(() => {
    if (!activeTournament) return null;
    if (recentTournamentMatchId) {
      const found = (activeTournament.fixtures || []).find(
        (f) => f.matchId === recentTournamentMatchId
      );
      if (found) return found;
    }
    return finishedFixtures[finishedFixtures.length - 1] || null;
  }, [activeTournament, recentTournamentMatchId, finishedFixtures]);

  // Agrupamento de fases para o Chaveamento Mata-Mata
  const knockoutRounds = useMemo(() => {
    if (!activeTournament || activeTournament.format !== 'knockout') return [];
    const grouped = {};
    (activeTournament.fixtures || []).forEach((fx) => {
      const r = fx.round || 1;
      if (!grouped[r]) {
        grouped[r] = { round: r, phaseLabel: fx.phaseLabel, matches: [] };
      }
      grouped[r].matches.push(fx);
    });
    return Object.values(grouped).sort((a, b) => a.round - b.round);
  }, [activeTournament]);

  const handleDeleteTournament = async (tid) => {
    try {
      if (hasFirebase && db) {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'tournaments', tid));
      } else {
        setTournaments((prev) => prev.filter((t) => t.id !== tid));
      }
      setConfirmDeleteTourId(null);
      showToast('Torneio excluído.');
    } catch (err) {
      console.error(err);
      showToast('Erro ao excluir torneio.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Cabeçalho da Aba Torneios */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-sport italic text-3xl sm:text-4xl font-black uppercase text-white">
            CENTRAL DE <span className="text-[#FF6A00]">TORNEIOS</span>
          </h1>
          <p className="text-xs text-[#F2F2F2]/65">
            Campeonatos em Pontos Corridos (Ida e volta: Sim ou Não) ou Só Mata-Mata.
          </p>
        </div>

        {isOrganizer && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-5 py-3 rounded-2xl btn-orange-glow text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition"
          >
            <Plus className="w-4 h-4" /> Criar Novo Torneio
          </button>
        )}
      </div>

      {/* Seletor de Torneios Ativos */}
      {tournaments.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tournaments.map((t) => {
            const active = t.id === activeTournament?.id;
            return (
              <button
                key={t.id}
                onClick={() => setSelectedTournamentId(t.id)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold whitespace-nowrap border flex items-center gap-2 transition ${
                  active
                    ? 'bg-[#FF6A00] border-[#FF6A00] text-white shadow-lg shadow-[#FF6A00]/25'
                    : 'glass-panel text-[#F2F2F2]/75 hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{t.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {!activeTournament ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
          <Swords className="w-10 h-10 text-[#FF6A00] mx-auto" />
          <div className="font-sport italic text-2xl font-black uppercase text-white">
            Nenhum torneio criado ainda
          </div>
          <p className="text-xs text-[#F2F2F2]/60 max-w-md mx-auto">
            Crie seu primeiro campeonato em Pontos Corridos ou Mata-Mata para acompanhar tabela, chaveamentos e confrontos futuros.
          </p>
        </div>
      ) : (
        <>
          {/* Card Resumo do Torneio Selecionado */}
          <div className="glass-panel rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF6A00]/20 border border-[#FF6A00]/40 text-[#FF8533] text-[10px] font-black uppercase">
                  {activeTournament.format === 'round_robin'
                    ? `Pontos Corridos • Ida e volta: ${activeTournament.homeAndAway ? 'Sim' : 'Não'}`
                    : 'Só Mata-Mata'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white text-[10px] font-bold">
                  Sets de {activeTournament.pointsPerSet} pts
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white text-[10px] font-bold">
                  {activeTournament.teams?.length || 0} equipes
                </span>
              </div>
              <h2 className="font-sport italic text-3xl font-black uppercase text-white">
                {activeTournament.name}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {isOrganizer &&
                (confirmDeleteTourId === activeTournament.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleDeleteTournament(activeTournament.id)}
                      className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
                    >
                      Excluir
                    </button>
                    <button
                      onClick={() => setConfirmDeleteTourId(null)}
                      className="px-2.5 py-2 rounded-xl bg-white/10 text-xs text-white"
                    >
                      Não
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteTourId(activeTournament.id)}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-rose-500/20 text-[#F2F2F2]/60 hover:text-rose-400 transition"
                    title="Excluir torneio"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                ))}
            </div>
          </div>

          {/* PAINEL DE PRÓXIMA RODADA AO FINALIZAR JOGO */}
          {finishedFixtures.length > 0 && nextScheduledFixture && (
            <div className="glass-panel-orange rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FF6A00] text-white text-[10px] font-black uppercase">
                    {recentTournamentMatchId
                      ? 'Jogo Finalizado • Próxima Rodada Liberada'
                      : 'Próxima Rodada Disponível'}
                  </span>
                  <span className="text-xs font-extrabold text-[#FF8533]">
                    {nextScheduledFixture.phaseLabel}
                  </span>
                </div>

                {recentTournamentMatchId && justFinishedFixture && (
                  <div className="text-xs text-[#F2F2F2]/75">
                    Último placar:{' '}
                    <strong className="text-white">
                      {teamMap[justFinishedFixture.teamAId]?.name}{' '}
                      {justFinishedFixture.setsWonA} x {justFinishedFixture.setsWonB}{' '}
                      {teamMap[justFinishedFixture.teamBId]?.name}
                    </strong>
                  </div>
                )}

                <div className="font-sport italic text-2xl font-black text-white flex items-center gap-2.5">
                  <span className="text-[#FF6A00]">
                    {teamMap[nextScheduledFixture.teamAId]?.name}
                  </span>
                  <span className="text-white/35 text-sm">VS</span>
                  <span>{teamMap[nextScheduledFixture.teamBId]?.name}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                {isOrganizer && (
                  <button
                    onClick={() =>
                      onStartFixtureMatch(activeTournament, nextScheduledFixture)
                    }
                    className="px-5 py-3 rounded-2xl btn-orange-glow text-white text-xs sm:text-sm font-black flex items-center gap-2 shadow-lg transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Iniciar Próxima Rodada
                  </button>
                )}
                {recentTournamentMatchId && onClearRecentBanner && (
                  <button
                    onClick={onClearRecentBanner}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white/75"
                    title="Fechar aviso"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Sub-abas do Torneio */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              {
                id: 'bracket',
                label:
                  activeTournament.format === 'round_robin'
                    ? 'Tabela de Classificação'
                    : 'Chaveamento Mata-Mata',
                icon: activeTournament.format === 'round_robin' ? ListOrdered : GitBranch
              },
              {
                id: 'upcoming',
                label: `Confrontos Futuros (${upcomingFixtures.length})`,
                icon: Calendar
              },
              {
                id: 'played',
                label: `Jogos Realizados (${finishedFixtures.length})`,
                icon: History
              }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setInnerTab(tab.id)}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold flex items-center gap-2 whitespace-nowrap transition ${
                    innerTab === tab.id
                      ? 'bg-white text-black shadow'
                      : 'glass-panel text-[#F2F2F2]/75 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[#FF6A00]" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* 1) TABELA DE PONTOS CORRIDOS OU CHAVEAMENTO MATA-MATA */}
          {innerTab === 'bracket' &&
            (activeTournament.format === 'round_robin' ? (
              <div className="glass-panel rounded-3xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 bg-black/40 text-[10px] font-black uppercase text-[#F2F2F2]/60">
                        <th className="py-3.5 px-4">#</th>
                        <th className="py-3.5 px-4">Equipe</th>
                        <th className="py-3.5 px-3 text-center">P</th>
                        <th className="py-3.5 px-3 text-center">J</th>
                        <th className="py-3.5 px-3 text-center">V</th>
                        <th className="py-3.5 px-3 text-center">D</th>
                        <th className="py-3.5 px-3 text-center">SP</th>
                        <th className="py-3.5 px-3 text-center">SC</th>
                        <th className="py-3.5 px-3 text-center">SS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 text-xs">
                      {standings.map((row, idx) => (
                        <tr key={row.id} className="hover:bg-white/5 transition">
                          <td className="py-3.5 px-4 font-sport italic text-lg font-black text-[#FF6A00]">
                            {idx + 1}º
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-extrabold text-white">{row.name}</div>
                            <div className="text-[10px] text-[#F2F2F2]/55">
                              {(row.playerIds || [])
                                .map((pid) => playerMap[pid]?.name)
                                .filter(Boolean)
                                .join(', ')}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-center font-black text-[#FF8533]">
                            {row.pts}
                          </td>
                          <td className="py-3.5 px-3 text-center text-[#F2F2F2]/80">
                            {row.played}
                          </td>
                          <td className="py-3.5 px-3 text-center text-emerald-400 font-bold">
                            {row.wins}
                          </td>
                          <td className="py-3.5 px-3 text-center text-rose-400">
                            {row.losses}
                          </td>
                          <td className="py-3.5 px-3 text-center">{row.setsFor}</td>
                          <td className="py-3.5 px-3 text-center">{row.setsAgainst}</td>
                          <td className="py-3.5 px-3 text-center font-bold">
                            {row.setDiff > 0 ? `+${row.setDiff}` : row.setDiff}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* Árvore de Chaveamento Mata-Mata */
              <div className="overflow-x-auto pb-2">
                <div className="flex gap-5 min-w-max">
                  {knockoutRounds.map((col) => (
                    <div key={col.round} className="w-72 space-y-3">
                      <div className="px-3.5 py-2 rounded-xl bg-[#FF6A00]/20 border border-[#FF6A00]/40 text-center font-sport italic text-lg font-black uppercase text-[#FF8533]">
                        {col.phaseLabel}
                      </div>

                      <div className="space-y-3">
                        {col.matches.map((fx) => {
                          const tA = fx.teamAId ? teamMap[fx.teamAId] : null;
                          const tB = fx.teamBId ? teamMap[fx.teamBId] : null;
                          const canPlay = fx.status === 'scheduled' && tA && tB;

                          return (
                            <div
                              key={fx.id}
                              className="glass-panel rounded-2xl p-3.5 space-y-2.5 border border-white/15"
                            >
                              <div
                                className={`flex items-center justify-between p-2 rounded-xl ${
                                  fx.winnerTeamId && fx.winnerTeamId === fx.teamAId
                                    ? 'bg-[#FF6A00]/25 border border-[#FF6A00]/50 font-black text-white'
                                    : 'bg-black/40 text-[#F2F2F2]/85 font-bold'
                                } text-xs`}
                              >
                                <span className="truncate">
                                  {tA ? tA.name : 'A definir'}
                                </span>
                                <span className="font-sport italic text-base">
                                  {fx.status === 'finished' ? fx.setsWonA : '-'}
                                </span>
                              </div>

                              <div
                                className={`flex items-center justify-between p-2 rounded-xl ${
                                  fx.winnerTeamId && fx.winnerTeamId === fx.teamBId
                                    ? 'bg-[#FF6A00]/25 border border-[#FF6A00]/50 font-black text-white'
                                    : 'bg-black/40 text-[#F2F2F2]/85 font-bold'
                                } text-xs`}
                              >
                                <span className="truncate">
                                  {tB ? tB.name : 'A definir'}
                                </span>
                                <span className="font-sport italic text-base">
                                  {fx.status === 'finished' ? fx.setsWonB : '-'}
                                </span>
                              </div>

                              {canPlay && isOrganizer && (
                                <button
                                  onClick={() =>
                                    onStartFixtureMatch(activeTournament, fx)
                                  }
                                  className="w-full py-2 rounded-xl btn-orange-glow text-white text-[11px] font-black flex items-center justify-center gap-1.5"
                                >
                                  <Play className="w-3.5 h-3.5 fill-current" /> Jogar Confronto
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

          {/* 2) CONFRONTOS FUTUROS */}
          {innerTab === 'upcoming' && (
            <div className="space-y-3">
              {upcomingFixtures.length === 0 ? (
                <div className="glass-panel rounded-2xl p-8 text-center text-xs text-[#F2F2F2]/60">
                  Todos os confrontos deste torneio já foram concluídos!
                </div>
              ) : (
                upcomingFixtures.map((fx) => {
                  const tA = fx.teamAId ? teamMap[fx.teamAId] : null;
                  const tB = fx.teamBId ? teamMap[fx.teamBId] : null;
                  const ready = Boolean(tA && tB);

                  return (
                    <div
                      key={fx.id}
                      className="glass-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase text-[#FF8533]">
                          {fx.phaseLabel}
                        </span>
                        <div className="font-sport italic text-2xl font-black text-white flex items-center gap-3">
                          <span>{tA ? tA.name : 'Vencedor Chave Anterior'}</span>
                          <span className="text-white/30 text-sm">VS</span>
                          <span>{tB ? tB.name : 'Vencedor Chave Anterior'}</span>
                        </div>
                      </div>

                      {ready && isOrganizer ? (
                        <button
                          onClick={() => onStartFixtureMatch(activeTournament, fx)}
                          className="px-4 py-2.5 rounded-xl btn-orange-glow text-white text-xs font-black flex items-center gap-1.5 self-start sm:self-center"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" /> Iniciar Partida no Placar
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#F2F2F2]/50 font-bold">
                          Aguardando definição das chaves
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 3) JOGOS REALIZADOS */}
          {innerTab === 'played' && (
            <div className="space-y-3">
              {finishedFixtures.length === 0 ? (
                <div className="glass-panel rounded-2xl p-8 text-center text-xs text-[#F2F2F2]/60">
                  Nenhum confronto finalizado neste torneio ainda.
                </div>
              ) : (
                <>
                  {finishedFixtures.map((fix) => {
                    const tA = teamMap[fix.teamAId];
                    const tB = teamMap[fix.teamBId];
                    return (
                      <div
                        key={fix.id}
                        onClick={() => fix.matchId && onOpenMatchDetails(fix.matchId)}
                        className="glass-panel hover:border-[#FF6A00]/45 rounded-2xl p-4 flex items-center justify-between gap-4 cursor-pointer transition"
                      >
                        <div>
                          <span className="text-[10px] font-black uppercase text-[#FF8533]">
                            {fix.phaseLabel}
                          </span>
                          <div className="font-sport italic text-2xl font-black text-white flex items-center gap-3 mt-0.5">
                            <span
                              className={
                                fix.winnerTeamId === fix.teamAId ? 'text-[#FF6A00]' : ''
                              }
                            >
                              {tA?.name || 'Time A'} ({fix.setsWonA})
                            </span>
                            <span className="text-white/30 text-sm">X</span>
                            <span
                              className={
                                fix.winnerTeamId === fix.teamBId ? 'text-[#FF6A00]' : ''
                              }
                            >
                              ({fix.setsWonB}) {tB?.name || 'Time B'}
                            </span>
                          </div>
                          <div className="flex gap-1.5 mt-1.5">
                            {(fix.sets || []).map((s, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold text-white"
                              >
                                {s.scoreA}-{s.scoreB}
                              </span>
                            ))}
                          </div>
                        </div>

                        {fix.matchId && (
                          <span className="text-xs font-bold text-[#FF6A00] flex items-center gap-1">
                            Súmula <ChevronRight className="w-4 h-4" />
                          </span>
                        )}
                      </div>
                    );
                  })}

                  {isOrganizer && nextScheduledFixture && (
                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() =>
                          onStartFixtureMatch(activeTournament, nextScheduledFixture)
                        }
                        className="px-5 py-3 rounded-2xl btn-orange-glow text-white text-xs font-black flex items-center gap-2"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Iniciar Próxima Rodada ({nextScheduledFixture.phaseLabel})
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Modal Criar Torneio */}
      {showCreateModal && (
        <CreateTournamentModal
          players={players}
          onClose={() => setShowCreateModal(false)}
          onCreate={async (tourPayload) => {
            if (hasFirebase && db) {
              const ref = await addDoc(
                collection(db, 'artifacts', appId, 'public', 'data', 'tournaments'),
                tourPayload
              );
              setSelectedTournamentId(ref.id);
            } else {
              const newId = `tour_${Date.now()}`;
              setTournaments((prev) => [{ id: newId, ...tourPayload }, ...prev]);
              setSelectedTournamentId(newId);
            }
            setShowCreateModal(false);
            showToast('Torneio criado e tabela gerada!');
          }}
          showToast={showToast}
        />
      )}
    </div>
  );
}

function CreateTournamentModal({ players, onClose, onCreate, showToast }) {
  const [name, setName] = useState('Copa Vôlei Club');
  const [format, setFormat] = useState('round_robin'); // 'round_robin' | 'knockout'
  const [homeAndAway, setHomeAndAway] = useState(false);
  const [pointsPerSet, setPointsPerSet] = useState(10);
  const [teams, setTeams] = useState([
    { id: 'nt1', name: 'Equipe Laranja', playerIds: players.slice(0, 2).map((p) => p.id) },
    { id: 'nt2', name: 'Equipe Black', playerIds: players.slice(2, 4).map((p) => p.id) },
    { id: 'nt3', name: 'Equipe Trovão', playerIds: players.slice(4, 6).map((p) => p.id) }
  ]);

  const addTeam = () => {
    setTeams((prev) => [
      ...prev,
      { id: `nt_${Date.now()}`, name: `Equipe ${prev.length + 1}`, playerIds: [] }
    ]);
  };

  const removeTeam = (id) => {
    if (teams.length <= 2) {
      showToast('O torneio precisa de pelo menos 2 equipes.', 'error');
      return;
    }
    setTeams((prev) => prev.filter((t) => t.id !== id));
  };

  const togglePlayerInTeam = (teamId, pid) => {
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        const exists = t.playerIds.includes(pid);
        return {
          ...t,
          playerIds: exists
            ? t.playerIds.filter((id) => id !== pid)
            : [...t.playerIds, pid]
        };
      })
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Informe o nome do torneio.', 'error');
      return;
    }
    if (teams.length < 2) {
      showToast('Cadastre pelo menos 2 equipes.', 'error');
      return;
    }
    const cleanTeams = teams.map((t, i) => ({
      ...t,
      name: t.name.trim() || `Equipe ${i + 1}`
    }));

    const fixtures = generateTournamentFixtures(
      cleanTeams,
      format,
      format === 'round_robin' ? homeAndAway : false
    );

    onCreate({
      name: name.trim(),
      format,
      homeAndAway: format === 'round_robin' ? homeAndAway : false,
      pointsPerSet: Number(pointsPerSet),
      tieBreakPoints: Number(pointsPerSet) <= 10 ? 7 : 15,
      status: 'active',
      teams: cleanTeams,
      fixtures,
      createdAt: Date.now()
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-panel rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 border border-[#FF6A00]/45">
        <div className="flex items-center justify-between">
          <h3 className="font-sport italic text-2xl font-black uppercase text-white">
            Criar Novo <span className="text-[#FF6A00]">Torneio</span>
          </h3>
          <button onClick={onClose} className="p-2 rounded-xl bg-white/10 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-1">
                Nome do Torneio
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-1">
                Pontos por Set
              </label>
              <select
                value={pointsPerSet}
                onChange={(e) => setPointsPerSet(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white font-bold"
              >
                <option value={7}>7 Pontos</option>
                <option value={10}>10 Pontos</option>
                <option value={15}>15 Pontos</option>
                <option value={21}>21 Pontos</option>
                <option value={25}>25 Pontos</option>
              </select>
            </div>
          </div>

          {/* Formato do Campeonato */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-1">
                Formato da Disputa
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormat('round_robin')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition ${
                    format === 'round_robin'
                      ? 'bg-[#FF6A00] text-white'
                      : 'bg-black/45 border border-white/10 text-[#F2F2F2]/70'
                  }`}
                >
                  Pontos Corridos
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('knockout')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition ${
                    format === 'knockout'
                      ? 'bg-[#FF6A00] text-white'
                      : 'bg-black/45 border border-white/10 text-[#F2F2F2]/70'
                  }`}
                >
                  Só Mata-Mata
                </button>
              </div>
            </div>

            {format === 'round_robin' && (
              <div>
                <label className="block text-xs font-bold text-[#F2F2F2]/75 mb-1">
                  Turnos da Tabela
                </label>
                <button
                  type="button"
                  onClick={() => setHomeAndAway((v) => !v)}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-black border transition ${
                    homeAndAway
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-black/45 border-white/15 text-white'
                  }`}
                >
                  Ida e volta: {homeAndAway ? 'Sim' : 'Não'}
                </button>
              </div>
            )}
          </div>

          {/* Equipes Participantes */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white">
                Equipes Participantes ({teams.length})
              </span>
              <button
                type="button"
                onClick={addTeam}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#FF6A00] text-xs font-bold text-white transition"
              >
                + Adicionar Equipe
              </button>
            </div>

            <div className="space-y-3">
              {teams.map((t, idx) => (
                <div
                  key={t.id}
                  className="bg-black/40 rounded-2xl p-3.5 border border-white/10 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={t.name}
                      onChange={(e) =>
                        setTeams((prev) =>
                          prev.map((item) =>
                            item.id === t.id ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                      placeholder={`Nome da Equipe ${idx + 1}`}
                      className="font-bold text-xs text-white bg-black/50 px-3 py-1.5 rounded-lg border border-white/10 flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => removeTeam(t.id)}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {players.map((p) => {
                      const inTeam = t.playerIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePlayerInTeam(t.id, p.id)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                            inTeam
                              ? 'bg-[#FF6A00] text-white'
                              : 'bg-white/5 text-[#F2F2F2]/60 hover:bg-white/10'
                          }`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white/10 text-xs font-bold text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl btn-orange-glow text-xs font-black text-white"
            >
              Gerar Torneio
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 5. RANKING GERAL + PÓDIO TOP 3 + RESETAR RANKINGS
// ============================================================================
function RankingView({ players, matches, isOrganizer, onResetRankings, onOpenProfile }) {
  const [period, setPeriod] = useState('all'); // 'all' | 'season' | '30d' | '7d'
  const [metric, setMetric] = useState('points'); // 'points' | 'wins' | 'matches' | 'winRate' | 'mvps'
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const periodStats = useMemo(
    () => computePlayerStats(players, matches, period),
    [players, matches, period]
  );

  const sortedPlayers = useMemo(() => {
    const arr = Object.values(periodStats);
    return arr.sort((a, b) => {
      if (metric === 'points') return b.totalPoints - a.totalPoints || b.wins - a.wins;
      if (metric === 'wins') return b.wins - a.wins || b.winRate - a.winRate;
      if (metric === 'matches') return b.matchesPlayed - a.matchesPlayed;
      if (metric === 'winRate') return b.winRate - a.winRate || b.wins - a.wins;
      if (metric === 'mvps') return b.mvps - a.mvps || b.totalPoints - a.totalPoints;
      return 0;
    });
  }, [periodStats, metric]);

  const getMetricValue = (st) => {
    if (metric === 'points') return `${st.totalPoints} pts`;
    if (metric === 'wins') return `${st.wins} vitórias`;
    if (metric === 'matches') return `${st.matchesPlayed} jogos`;
    if (metric === 'winRate') return `${st.winRate}%`;
    if (metric === 'mvps') return `${st.mvps} MVPs`;
    return '';
  };

  const top3 = sortedPlayers.slice(0, 3);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-sport italic text-3xl sm:text-4xl font-black uppercase text-white">
            RANKING <span className="text-[#FF6A00]">GERAL</span>
          </h1>
          <p className="text-xs text-[#F2F2F2]/65">
            Classificação oficial dos atletas por desempenho em quadra.
          </p>
        </div>

        {isOrganizer && (
          <button
            onClick={() => setShowResetConfirm(true)}
            className="px-4 py-2.5 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-extrabold flex items-center gap-2 self-start transition"
          >
            <RotateCcw className="w-4 h-4" /> Resetar Rankings
          </button>
        )}
      </div>

      {/* Filtros de Período e Critério */}
      <div className="glass-panel rounded-2xl p-3.5 flex flex-col md:flex-row justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Todos os tempos' },
            { id: 'season', label: 'Temporada atual' },
            { id: '30d', label: 'Últimos 30 dias' },
            { id: '7d', label: 'Últimos 7 dias' }
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                period === p.id
                  ? 'bg-[#FF6A00] text-white'
                  : 'bg-black/40 text-[#F2F2F2]/70 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'points', label: 'Pontuadores' },
            { id: 'wins', label: 'Vitórias' },
            { id: 'winRate', label: 'Aproveitamento %' },
            { id: 'matches', label: 'Partidas' },
            { id: 'mvps', label: 'MVPs' }
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setMetric(m.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                metric === m.id
                  ? 'bg-white text-black'
                  : 'bg-black/40 text-[#F2F2F2]/70 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Pódio Top 3 */}
      {top3.length > 0 && (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 items-end pt-4">
          {/* 2º Lugar */}
          {top3[1] && (
            <div
              onClick={() => onOpenProfile(top3[1].id)}
              className="glass-panel rounded-3xl p-3 sm:p-5 text-center space-y-2 cursor-pointer hover:border-white/30 transition"
            >
              <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-zinc-300 text-black font-black text-xs">
                2º
              </div>
              <div className="flex justify-center">
                <PlayerAvatar player={top3[1]} size="md" />
              </div>
              <div className="font-extrabold text-xs sm:text-sm text-white truncate">
                {top3[1].name}
              </div>
              <div className="font-sport italic text-lg sm:text-xl font-black text-zinc-300">
                {getMetricValue(top3[1])}
              </div>
            </div>
          )}

          {/* 1º Lugar */}
          {top3[0] && (
            <div
              onClick={() => onOpenProfile(top3[0].id)}
              className="glass-panel-orange rounded-3xl p-4 sm:p-6 text-center space-y-2.5 cursor-pointer transform -translate-y-2"
            >
              <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FF6A00] text-white font-black text-xs shadow-lg">
                <Crown className="w-4 h-4" />
              </div>
              <div className="flex justify-center">
                <PlayerAvatar player={top3[0]} size="lg" />
              </div>
              <div className="font-extrabold text-sm sm:text-base text-white truncate">
                {top3[0].name}
              </div>
              <div className="font-sport italic text-2xl sm:text-3xl font-black text-[#FF6A00]">
                {getMetricValue(top3[0])}
              </div>
            </div>
          )}

          {/* 3º Lugar */}
          {top3[2] && (
            <div
              onClick={() => onOpenProfile(top3[2].id)}
              className="glass-panel rounded-3xl p-3 sm:p-5 text-center space-y-2 cursor-pointer hover:border-white/30 transition"
            >
              <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-700 text-white font-black text-xs">
                3º
              </div>
              <div className="flex justify-center">
                <PlayerAvatar player={top3[2]} size="md" />
              </div>
              <div className="font-extrabold text-xs sm:text-sm text-white truncate">
                {top3[2].name}
              </div>
              <div className="font-sport italic text-lg sm:text-xl font-black text-amber-400">
                {getMetricValue(top3[2])}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lista Completa do Ranking */}
      <div className="glass-panel rounded-3xl divide-y divide-white/10 overflow-hidden">
        {sortedPlayers.map((st, idx) => (
          <div
            key={st.id}
            onClick={() => onOpenProfile(st.id)}
            className="p-4 flex items-center justify-between gap-3 hover:bg-white/5 cursor-pointer transition"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-8 text-center font-sport italic text-xl font-black ${
                  idx === 0
                    ? 'text-[#FF6A00]'
                    : idx === 1
                    ? 'text-zinc-300'
                    : idx === 2
                    ? 'text-amber-500'
                    : 'text-[#F2F2F2]/45'
                }`}
              >
                #{idx + 1}
              </div>
              <PlayerAvatar player={st} size="sm" />
              <div className="min-w-0">
                <div className="font-extrabold text-sm text-white truncate">{st.name}</div>
                <div className="text-[11px] text-[#F2F2F2]/55">
                  {st.position} • {st.wins}V / {st.losses}D ({st.winRate}%)
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="font-sport italic text-xl font-black text-[#FF8533]">
                {getMetricValue(st)}
              </div>
              <div className="text-[10px] text-[#F2F2F2]/50">
                Média {st.avgPoints} pts/jogo
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal de Confirmação para Resetar Rankings */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-sm w-full p-6 space-y-4 border border-rose-500/40">
            <h3 className="font-sport italic text-2xl font-black uppercase text-white">
              Resetar Rankings?
            </h3>
            <p className="text-xs text-[#F2F2F2]/75">
              Isso irá zerar todos os pontos, vitórias, MVPs e histórico de partidas para iniciar uma nova temporada. Os jogadores cadastrados serão mantidos.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold text-white"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  onResetRankings();
                  setShowResetConfirm(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-xs font-black text-white"
              >
                Sim, Resetar Tudo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 6. PERFIL INDIVIDUAL DO JOGADOR (MODAL DETALHADO)
// ============================================================================
function PlayerProfileModal({ stat, onClose }) {
  const lvl = SKILL_LEVELS[stat.level] || SKILL_LEVELS[3];
  const maxHistoryPts = Math.max(1, ...(stat.history || []).map((h) => h.points));

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-panel rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 border border-[#FF6A00]/45">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-4">
            <PlayerAvatar player={stat} size="lg" />
            <div>
              <h2 className="font-sport italic text-3xl font-black uppercase text-white">
                {stat.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="px-2.5 py-0.5 rounded-lg bg-white/10 text-xs font-bold text-white">
                  {stat.position}
                </span>
                <span className={`px-2.5 py-0.5 rounded-lg border text-xs font-extrabold ${lvl.badge}`}>
                  Nível {stat.level} • {lvl.label}
                </span>
              </div>
            </div>
          </div>

          <button onClick={onClose} className="p-2 rounded-xl bg-white/10 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Estatísticas Principais */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 text-center">
          {[
            { label: 'Pontos', value: stat.totalPoints, accent: 'text-[#FF6A00]' },
            { label: 'Partidas', value: stat.matchesPlayed, accent: 'text-white' },
            { label: 'Vitórias', value: stat.wins, accent: 'text-emerald-400' },
            { label: 'Derrotas', value: stat.losses, accent: 'text-rose-400' },
            { label: 'Aproveit.', value: `${stat.winRate}%`, accent: 'text-white' },
            { label: 'MVPs', value: stat.mvps, accent: 'text-amber-400' }
          ].map((box) => (
            <div key={box.label} className="bg-black/45 rounded-2xl p-3 border border-white/10">
              <div className={`font-sport italic text-2xl font-black ${box.accent}`}>
                {box.value}
              </div>
              <div className="text-[10px] font-bold uppercase text-[#F2F2F2]/55">
                {box.label}
              </div>
            </div>
          ))}
        </div>

        {/* Pontos por Fundamento */}
        <div className="bg-black/40 rounded-2xl p-4 border border-white/10 space-y-3">
          <div className="text-xs font-extrabold uppercase text-[#F2F2F2]/75">
            Distribuição de Pontos (Média {stat.avgPoints} pts/jogo)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {POINT_TYPES.map((pt) => (
              <div key={pt.id} className="bg-white/5 rounded-xl p-2.5 text-center">
                <div className="font-sport italic text-xl font-black text-white">
                  {stat.breakdown?.[pt.id] || 0}
                </div>
                <div className="text-[10px] font-bold text-[#F2F2F2]/60">{pt.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Conquistas Automáticas */}
        {stat.badges && stat.badges.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-extrabold uppercase text-[#F2F2F2]/75">
              Conquistas Desbloqueadas
            </div>
            <div className="flex flex-wrap gap-2">
              {stat.badges.map((b, i) => {
                const Icon = b.icon;
                return (
                  <div
                    key={i}
                    className="px-3 py-2 rounded-xl bg-[#FF6A00]/18 border border-[#FF6A00]/45 flex items-center gap-2 text-xs font-extrabold text-white"
                  >
                    <Icon className="w-4 h-4 text-[#FF6A00]" />
                    <span>{b.title}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Gráfico de Evolução de Pontos */}
        <div className="bg-black/40 rounded-2xl p-4 border border-white/10 space-y-3">
          <div className="text-xs font-extrabold uppercase text-[#F2F2F2]/75 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#FF6A00]" /> Evolução de Pontos por Partida
          </div>
          {(stat.history || []).length === 0 ? (
            <p className="text-xs text-[#F2F2F2]/50">Sem histórico de jogos ainda.</p>
          ) : (
            <div className="flex items-end gap-2 h-28 pt-4">
              {stat.history.map((h, idx) => {
                const heightPct = Math.max(15, Math.round((h.points / maxHistoryPts) * 100));
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] font-black text-[#FF8533]">{h.points}</span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[34px] rounded-t-lg ${
                        h.won ? 'bg-[#FF6A00]' : 'bg-white/25'
                      }`}
                    />
                    <span className="text-[9px] text-[#F2F2F2]/50">J{idx + 1}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. MODAL DE DETALHES / SÚMULA DE PARTIDA ANTIGA
// ============================================================================
function MatchDetailsModal({ match, players, onClose }) {
  if (!match) return null;

  const playerMap = useMemo(() => {
    const m = {};
    players.forEach((p) => (m[p.id] = p));
    return m;
  }, [players]);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-panel rounded-3xl max-w-xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4 border border-[#FF6A00]/45">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#FF8533]">
              {match.date} • {match.location}
            </span>
            <h3 className="font-sport italic text-2xl font-black uppercase text-white">
              Súmula da Partida
            </h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-white/10 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="glass-panel-orange rounded-2xl p-4 flex items-center justify-between">
          <div className="font-sport italic text-2xl font-black text-white">
            {match.teamAName || 'Time A'}
          </div>
          <div className="px-4 py-1 rounded-xl bg-[#FF6A00] text-white font-sport italic text-3xl font-black">
            {match.setsWonA} x {match.setsWonB}
          </div>
          <div className="font-sport italic text-2xl font-black text-white">
            {match.teamBName || 'Time B'}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(match.sets || []).map((s, i) => (
            <span
              key={i}
              className="px-3 py-1 rounded-xl bg-white/10 text-xs font-extrabold text-white"
            >
              Set {s.setNumber}: {s.scoreA} x {s.scoreB}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="bg-black/40 rounded-2xl p-3 border border-white/10">
            <div className="font-black text-[#FF8533] mb-1">
              {match.teamAName || 'Time A'}
            </div>
            {(match.teamA || []).map((id) => (
              <div key={id} className="text-[#F2F2F2]/80">
                • {playerMap[id]?.name || id}
              </div>
            ))}
          </div>
          <div className="bg-black/40 rounded-2xl p-3 border border-white/10">
            <div className="font-black text-white mb-1">
              {match.teamBName || 'Time B'}
            </div>
            {(match.teamB || []).map((id) => (
              <div key={id} className="text-[#F2F2F2]/80">
                • {playerMap[id]?.name || id}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-extrabold uppercase text-[#F2F2F2]/75">
            Pontos Registrados ({(match.pointEvents || []).length})
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {(match.pointEvents || []).map((ev) => (
              <div
                key={ev.id}
                className="bg-black/35 rounded-xl px-3 py-2 text-xs flex items-center justify-between"
              >
                <span className="font-bold text-white">
                  {ev.playerId ? playerMap[ev.playerId]?.name : 'Erro Adversário'}
                </span>
                <span className="text-[#FF8533] font-extrabold">
                  {ev.type} (Set {ev.set})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}