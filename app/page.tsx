'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Bus, Smartphone, Brain, MapPin, Clock, BarChart3,
  Shield, Zap, Users, ChevronRight, Menu, X, Star,
  ArrowRight, CheckCircle2, Globe, Bell, Route
} from 'lucide-react';
import Footer from './components/Footer';

/* ─────────────────────────────────────────────
   Animated counter hook
───────────────────────────────────────────── */
function useCounter(target: number, duration = 2000, start = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    let startTime: number | null = null;
    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      setCount(Math.floor(progress * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration, start]);
  return count;
}

/* ─────────────────────────────────────────────
   Intersection observer hook
───────────────────────────────────────────── */
function useInView(threshold = 0.2) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

/* ─────────────────────────────────────────────
   Stat card with animated counter
───────────────────────────────────────────── */
function StatCard({ value, unit, label, color }: { value: number; unit: string; label: string; color: string }) {
  const { ref, inView } = useInView();
  const count = useCounter(value, 2000, inView);
  return (
    <div ref={ref} className="text-center px-5 py-10 border-r border-white/[0.07] last:border-r-0">
      <span className="block font-[--font-display] text-[clamp(36px,5vw,56px)] font-black leading-none mb-2" style={{ color }}>
        {count}{unit}
      </span>
      <span className="text-sm text-white/45">{label}</span>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Feature card
───────────────────────────────────────────── */
function FeatureCard({
  icon: Icon, title, desc, color, delay
}: { icon: React.ElementType; title: string; desc: string; color: string; delay: number }) {
  const { ref, inView } = useInView(0.1);
  return (
    <div
      ref={ref}
      className="bg-[#13131F] rounded-[20px] border border-white/[0.07] p-7 cursor-default hover:-translate-y-1 transition-all duration-300"
      style={{
        borderColor: inView ? undefined : undefined,
        opacity: inView ? 1 : 0,
        transform: inView ? 'translateY(0)' : 'translateY(32px)',
        transition: `opacity 0.6s ${delay}ms, transform 0.6s ${delay}ms cubic-bezier(0.16,1,0.3,1), border-color 0.3s`,
      }}
    >
      <div
        className="w-12 h-12 rounded-[14px] flex items-center justify-center mb-4.5"
        style={{ background: `${color}1F`, color }}
      >
        <Icon size={22} />
      </div>
      <h3 className="font-[--font-display] text-[18px] font-extrabold mb-2.5">{title}</h3>
      <p className="text-sm leading-[1.7] text-white/45">{desc}</p>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Main component
───────────────────────────────────────────── */
export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const features = [
    { icon: MapPin,     title: 'Suivi en temps réel',   desc: 'Localisez chaque bus sur la carte à la seconde près grâce au GPS intégré.',           color: '#F97316', delay: 0   },
    { icon: Brain,      title: 'Assistant intelligent',  desc: "Un assistant conversationnel répond à vos questions sur les lignes, horaires et arrêts, à partir des données réelles du réseau.", color: '#8B5CF6', delay: 80  },
    { icon: Bell,       title: 'Alertes intelligentes',  desc: 'Notifications push instantanées pour les retards, correspondances et modifications.',   color: '#EC4899', delay: 240 },
    { icon: BarChart3,  title: 'Tableau de bord admin',  desc: 'Statistiques avancées, gestion des lignes et rapports exportables en un clic.',        color: '#10B981', delay: 320 },
    { icon: Shield,     title: 'Sécurité & fiabilité',   desc: "Mots de passe hachés, sessions sécurisées par jeton signé, et accès cloisonné selon le rôle de chaque utilisateur.", color: '#F59E0B', delay: 400 },
  ];

  const steps = [
    { n: '01', title: "Accédez à la plateforme",     desc: "Accessible depuis votre navigateur",     color: '#F97316' },
    { n: '02', title: 'Créez votre compte',    desc: 'Inscription rapide avec email ou Google. Vos préférences sauvegardées automatiquement.', color: '#8B5CF6' },
    { n: '03', title: 'Planifiez votre trajet', desc: "Entrez votre destination. L'itinéraire le plus rapide est calculé aussitôt, correspondances et marche comprises.", color: '#06B6D4' },
    { n: '04', title: 'Voyagez sereinement',   desc: 'Suivez votre bus en direct et recevez des alertes si quoi que ce soit change.',    color: '#10B981' },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cabinet+Grotesk:wght@400;500;700;800;900&family=Instrument+Sans:ital,wght@0,400;0,500;1,400&display=swap');

        :root {
          --font-display: 'Cabinet Grotesk', sans-serif;
          --font-body:    'Instrument Sans', sans-serif;
        }
        body { font-family: var(--font-body); }

        @keyframes fadeSlideDown {
          from { opacity: 0; transform: translateY(-20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes floatBadge {
          0%,100% { transform: translateY(0); }
          50%     { transform: translateY(-10px); }
        }
        @keyframes pulse-ring {
          0%   { box-shadow: 0 0 0 0 rgba(249,115,22,0.4); }
          70%  { box-shadow: 0 0 0 10px rgba(249,115,22,0); }
          100% { box-shadow: 0 0 0 0 rgba(249,115,22,0); }
        }

        .anim-fade-0  { animation: fadeSlideDown 0.7s 0s    cubic-bezier(0.16,1,0.3,1) both; }
        .anim-fade-1  { animation: fadeSlideDown 0.7s 0.1s  cubic-bezier(0.16,1,0.3,1) both; }
        .anim-fade-2  { animation: fadeSlideDown 0.7s 0.2s  cubic-bezier(0.16,1,0.3,1) both; }
        .anim-fade-3  { animation: fadeSlideDown 0.7s 0.3s  cubic-bezier(0.16,1,0.3,1) both; }
        .anim-fade-4  { animation: fadeSlideDown 0.8s 0.4s  cubic-bezier(0.16,1,0.3,1) both; }

        .float-b1 { animation: floatBadge 6s ease-in-out infinite; animation-delay: 0s; }
        .float-b2 { animation: floatBadge 6s ease-in-out infinite; animation-delay: 2s; }
        .float-b3 { animation: floatBadge 6s ease-in-out infinite; animation-delay: 4s; }

        .live-dot { animation: pulse-ring 2s infinite; }

        .steps-connector::before {
          content: '';
          position: absolute;
          top: 28px;
          left: calc(12.5% + 28px);
          right: calc(12.5% + 28px);
          height: 1px;
          background: linear-gradient(90deg, #F97316, #8B5CF6, #06B6D4, #10B981);
          opacity: 0.3;
        }
      `}</style>

      {/* ── NAV ── */}
      <nav className={`fixed top-0 left-0 right-0 z-100 px-[5%] flex items-center justify-between h-17 transition-all duration-300 border-b ${
        scrolled
          ? 'bg-[rgba(12,12,20,0.85)] backdrop-blur-xl border-white/[0.07]'
          : 'bg-transparent border-transparent'
      }`}>
        <Link href="/" className="flex items-center gap-2.5 font-[--font-display] font-black text-xl text-[#F1F0EC] no-underline">
          <Image src="/logo1.png" alt="FezMove" width={42} height={42} className="rounded-xl" />
          FezMove
        </Link>

        <ul className="hidden md:flex items-center gap-8 list-none">
          {['Fonctionnalités', 'Comment ça marche', 'Écosystème', 'Tarifs'].map(l => (
            <li key={l}>
              <a href="#" className="text-sm text-white/45 no-underline hover:text-[#F1F0EC] transition-colors duration-200 font-[--font-body]">{l}</a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden md:inline-flex px-5.5 py-2.5 rounded-full bg-[#F97316] text-white font-[--font-display] font-bold text-sm no-underline transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(249,115,22,0.4)]"
          >
            Commencer
          </Link>
          <button
            className="md:hidden bg-transparent border-none text-[#F1F0EC] cursor-pointer"
            onClick={() => setMenuOpen(true)}
            aria-label="Menu"
          >
            <Menu size={24} />
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-99 bg-[rgba(12,12,20,0.97)] backdrop-blur-xl flex flex-col items-center justify-center gap-8 transition-opacity duration-300">
          <button
            onClick={() => setMenuOpen(false)}
            className="absolute top-6 right-6 bg-transparent border-none text-[#F1F0EC] cursor-pointer"
          >
            <X size={28} />
          </button>
          {['Fonctionnalités', 'Comment ça marche', 'Écosystème', 'Tarifs'].map(l => (
            <a
              key={l}
              href="#"
              onClick={() => setMenuOpen(false)}
              className="font-[--font-display] text-[28px] font-extrabold text-[#F1F0EC] no-underline"
            >
              {l}
            </a>
          ))}
          <Link
            href="/login"
            onClick={() => setMenuOpen(false)}
            className="inline-flex items-center gap-2 px-8 py-3.75 rounded-full bg-linear-to-br from-[#F97316] to-[#FB923C] text-white font-[--font-display] font-bold text-base no-underline"
          >
            Commencer
          </Link>
        </div>
      )}

      {/* ── HERO ── */}
      <section className="min-h-screen flex flex-col items-center justify-center text-center px-[5%] pt-30 pb-20 relative overflow-hidden bg-[#0C0C14]">
        {/* Backgrounds */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: `
            radial-gradient(ellipse 70% 50% at 20% 60%, rgba(249,115,22,0.12) 0%, transparent 60%),
            radial-gradient(ellipse 60% 50% at 80% 30%, rgba(139,92,246,0.12) 0%, transparent 60%),
            radial-gradient(ellipse 50% 40% at 50% 80%, rgba(6,182,212,0.08) 0%, transparent 60%)
          `
        }} />
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.03]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
            backgroundSize: '200px',
          }}
        />

        {/* Chip */}
        <div className="anim-fade-0 inline-flex items-center gap-2 px-4 py-1.75 pr-4 pl-1.75 rounded-full border border-[rgba(249,115,22,0.3)] bg-[rgba(249,115,22,0.08)] text-[13px] text-[#F97316] font-medium mb-7">
          <span className="w-5.5 h-5.5 rounded-full bg-[#F97316] flex items-center justify-center">
            <Zap size={12} color="#fff" />
          </span>
          Suivi des bus en temps réel
        </div>

        {/* Title */}
        <h1
          className="anim-fade-1 font-[--font-display] font-black leading-none tracking-[-0.03em] text-[#F1F0EC] mb-6"
          style={{ fontSize: 'clamp(44px, 7vw, 88px)' }}
        >
          La mobilité urbaine<br />
          <span className="text-[#F97316]">suivie</span>{' '}
          <span className="text-[#8B5CF6]">en</span>{' '}
          <span className="text-[#06B6D4]">temps réel</span>
        </h1>

        {/* Subtitle */}
        <p className="anim-fade-2 max-w-140 text-[18px] leading-[1.65] text-white/45 mb-11">
          FezMove connecte usagers, conducteurs et gestionnaires en une plateforme unifiée —
          suivi des bus en temps réel, itinéraires avec correspondances, et un assistant intelligent pour répondre à vos questions sur le réseau.
        </p>

        {/* Actions */}
        <div className="anim-fade-3 flex items-center gap-4 flex-wrap justify-center">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-8 py-3.75 rounded-full bg-linear-to-br from-[#F97316] to-[#FB923C] text-white font-[--font-display] font-bold text-base no-underline border-none cursor-pointer transition-all duration-200 hover:-translate-y-0.75 hover:shadow-[0_16px_40px_rgba(249,115,22,0.4)]"
          >
            Essayer gratuitement <ArrowRight size={18} />
          </Link>
          <Link
            href="/user"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-white/[0.07] text-[#F1F0EC] font-[--font-display] font-semibold text-[15px] no-underline bg-transparent cursor-pointer transition-all duration-200 hover:border-white/20 hover:bg-white/4"
          >
            Voir la démo <ChevronRight size={16} />
          </Link>
        </div>

        {/* Mock dashboard */}
        <div className="anim-fade-4 relative w-full max-w-215 mt-18">
          {/* Floating badges */}
          <div className="float-b1 hidden md:flex absolute top-[15%] -left-10 bg-[#13131F] border border-white/[0.07] rounded-[14px] px-3.5 py-2.5 items-center gap-2.5 shadow-[0_20px_40px_rgba(0,0,0,0.4)] text-[13px] font-medium whitespace-nowrap z-10">
            <span className="live-dot w-2.5 h-2.5 rounded-full bg-[#10B981] shrink-0 inline-block" />
            <span className="text-[#F1F0EC]">Réseau en cours d&apos;intégration</span>
          </div>
          <div className="float-b2 hidden md:flex absolute bottom-[25%] -right-10 bg-[#13131F] border border-white/[0.07] rounded-[14px] px-3.5 py-2.5 items-center gap-2.5 shadow-[0_20px_40px_rgba(0,0,0,0.4)] text-[13px] font-medium whitespace-nowrap z-10">
            <Bus size={16} color="#F97316" />
            <span className="text-[#F1F0EC]">Ligne 12 — 2 min</span>
          </div>
          <div className="float-b3 hidden md:flex absolute top-[45%] -right-12 bg-[#13131F] border border-white/[0.07] rounded-[14px] px-3.5 py-2.5 items-center gap-2.5 shadow-[0_20px_40px_rgba(0,0,0,0.4)] text-[13px] font-medium whitespace-nowrap z-10">
            <Brain size={16} color="#8B5CF6" />
            <span className="text-[#F1F0EC]">Assistant : en ligne</span>
          </div>

          {/* Screen */}
          <div className="rounded-3xl bg-[#13131F] border border-white/9 overflow-hidden shadow-[0_60px_120px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.06)]">
            {/* Bar */}
            <div className="h-12 bg-white/4` border-b border-white/[0.07] flex items-center gap-2 px-4">
              <div className="w-3 h-3 rounded-full bg-[#FF5F57]" />
              <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
              <div className="w-3 h-3 rounded-full bg-[#28C840]" />
              <span className="ml-3 text-xs text-white/30">app.fezmove.vercel.app — Tableau de bord</span>
            </div>
            {/* Body */}
            <div className="p-6 grid grid-cols-3 gap-3.5 max-sm:grid-cols-2">
              {/* Card 1 */}
              <div className="rounded-[14px] p-4.5 border border-[rgba(249,115,22,0.2)] bg-[rgba(249,115,22,0.06)] flex flex-col gap-2.5">
                <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-[rgba(249,115,22,0.15)] text-[#F97316]">
                  <Bus size={18} />
                </div>
                <span className="text-[11px] font-semibold tracking-[0.04em] uppercase text-white/45">Bus actifs</span>
                <span className="font-[--font-display] text-[28px] font-extrabold text-[#F97316]">47</span>
                <span className="text-[11px] text-[#10B981]">↑ +3 vs hier</span>
              </div>
              {/* Card 2 */}
              <div className="rounded-[14px] p-4.5 border border-[rgba(139,92,246,0.2)] bg-[rgba(139,92,246,0.06)] flex flex-col gap-2.5">
                <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-[rgba(139,92,246,0.15)] text-[#8B5CF6]">
                  <Users size={18} />
                </div>
                <span className="text-[11px] font-semibold tracking-[0.04em] uppercase text-white/45">Passagers / j</span>
                <span className="font-[--font-display] text-[28px] font-extrabold text-[#8B5CF6]">12k</span>
                <span className="text-[11px] text-[#10B981]">↑ +8%</span>
              </div>
              {/* Card 3 */}
              <div className="rounded-[14px] p-4.5 border border-[rgba(6,182,212,0.2)] bg-[rgba(6,182,212,0.06)] flex flex-col gap-2.5">
                <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-[rgba(6,182,212,0.15)] text-[#06B6D4]">
                  <Clock size={18} />
                </div>
                <span className="text-[11px] font-semibold tracking-[0.04em] uppercase text-white/45">Ponctualité</span>
                <span className="font-[--font-display] text-[28px] font-extrabold text-[#06B6D4]">96%</span>
                <span className="text-[11px] text-[#10B981]">↑ +2%</span>
              </div>
              {/* Bar chart */}
              <div className="col-span-2 rounded-[14px] p-4.5 border border-white/[0.07] flex flex-col gap-2.5">
                <span className="text-[11px] font-semibold tracking-[0.04em] uppercase text-white/45">Fréquentation — 7 jours</span>
                <div className="flex gap-1 items-end h-12 mt-2">
                  {[55, 70, 45, 80, 95, 60, 75].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t-sm"
                      style={{
                        height: `${h}%`,
                        background: i === 4
                          ? 'linear-gradient(to top, #F97316, #FB923C)'
                          : 'rgba(249,115,22,0.25)',
                      }}
                    />
                  ))}
                </div>
              </div>
              {/* Map card */}
              <div className="rounded-[14px] p-4.5 border border-[rgba(16,185,129,0.2)] bg-[rgba(16,185,129,0.06)] flex flex-col gap-2.5 min-h-22.5 relative overflow-hidden">
                <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-[rgba(16,185,129,0.15)] text-[#10B981]">
                  <MapPin size={18} />
                </div>
                <span className="text-[11px] font-semibold tracking-[0.04em] uppercase text-white/45">Réseau en direct</span>
                <span className="text-[11px] text-[#10B981] font-semibold">● 12 lignes actives</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS ── */}
      <div className="py-20 px-[5%] flex justify-center border-t border-b border-white/[0.07] bg-[#0C0C14]">
        <div className="grid grid-cols-4 max-sm:grid-cols-2 gap-0.5 w-full max-w-225">
          <StatCard value={1}  unit="+"  label=" Ville couverte - Fès"     color="#F97316" />
          <StatCard value={96}   unit="%"  label="Taux de ponctualité"   color="#06B6D4" />
          <StatCard value={40}   unit="%"  label="Réduction des retards" color="#10B981" />
        </div>
      </div>

      {/* ── FEATURES ── */}
      <div className="py-25 px-[5%] max-w-300 mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.25 rounded-full text-xs font-semibold tracking-[0.06em] uppercase mb-4.5 bg-[rgba(249,115,22,0.1)] text-[#F97316] border border-[rgba(249,115,22,0.25)]">
          <Zap size={12} /> Fonctionnalités
        </div>
        <h2
          className="font-[--font-display] font-black leading-[1.08] tracking-tight mb-4"
          style={{ fontSize: 'clamp(32px, 4.5vw, 54px)' }}
        >
          Tout ce dont vous avez<br />besoin, au même endroit
        </h2>
        <p className="text-[17px] text-white/45 leading-[1.7] max-w-135">
          Une suite complète d'outils conçus pour transformer l'expérience des transports urbains,
          du premier au dernier kilomètre.
        </p>
        <div className="grid grid-cols-3 max-md:grid-cols-2 max-sm:grid-cols-1 gap-5 mt-16">
          {features.map((f) => (
            <FeatureCard key={f.title} {...f} />
          ))}
        </div>
      </div>

      {/* ── HOW IT WORKS ── */}
      <div className="py-25 px-[5%] bg-[#13131F] border-t border-b border-white/[0.07]">
        <div className="max-w-300 mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.25 rounded-full text-xs font-semibold tracking-[0.06em] uppercase mb-4.5 bg-[rgba(139,92,246,0.1)] text-[#8B5CF6] border border-[rgba(139,92,246,0.25)]">
            <Route size={12} /> Comment ça marche
          </div>
          <h2
            className="font-[--font-display] font-black leading-[1.08] tracking-tight mb-4"
            style={{ fontSize: 'clamp(32px, 4.5vw, 54px)' }}
          >
            Prêt en 4 étapes simples
          </h2>
          <p className="text-[17px] text-white/45 leading-[1.7] max-w-135">
            De l'inscription au premier trajet optimisé, comptez moins de 5 minutes.
          </p>

          <div className="steps-connector grid grid-cols-4 max-md:grid-cols-2 gap-0 mt-16 relative">
            {steps.map((s, i) => {
              const { ref, inView } = useInView(0.1);
              return (
                <div
                  key={i}
                  ref={ref}
                  className="px-6 text-center"
                  style={{
                    opacity: inView ? 1 : 0,
                    transform: inView ? 'translateY(0)' : 'translateY(24px)',
                    transition: `opacity 0.5s ${i * 100}ms, transform 0.5s ${i * 100}ms cubic-bezier(0.16,1,0.3,1)`,
                  }}
                >
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center font-[--font-display] font-black text-base mx-auto mb-5 relative z-10 border-2"
                    style={{ borderColor: s.color, color: s.color, background: `${s.color}14` }}
                  >
                    {s.n}
                  </div>
                  <h3 className="font-[--font-display] text-[17px] font-extrabold mb-2.5">{s.title}</h3>
                  <p className="text-[13px] text-white/45 leading-[1.65]">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── ECOSYSTEM ── */}
      <div className="py-25 px-[5%] max-w-300 mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.25 rounded-full text-xs font-semibold tracking-[0.06em] uppercase mb-4.5 bg-[rgba(6,182,212,0.1)] text-[#06B6D4] border border-[rgba(6,182,212,0.25)]">
          <Globe size={12} /> Écosystème
        </div>
        <h2
          className="font-[--font-display] font-black leading-[1.08] tracking-tight mb-4"
          style={{ fontSize: 'clamp(32px, 4.5vw, 54px)' }}
        >
          Une plateforme,<br />deux dimensions
        </h2>
        <p className="text-[17px] text-white/45 leading-[1.7] max-w-135">
          Web et assistant intelligent — deux couches complémentaires qui travaillent ensemble en temps réel.
        </p>

        <div className="grid grid-cols-2 max-md:grid-cols-1 gap-5 mt-16">
          {[
            {
              icon: Globe, color: '#F97316', bg: 'rgba(249,115,22,0.1)',
              title: 'Application Web',
              desc: 'Interface de gestion complète pour les administrateurs et exploitants de réseaux.',
              perks: ['Tableau de bord en temps réel', 'Gestion des lignes & horaires', 'Rapports exportables', 'Utilisateurs actifs en direct'],
            },
            {
              icon: Brain, color: '#06B6D4', bg: 'rgba(6,182,212,0.1)',
              title: 'Assistant intelligent',
              desc: "L'assistant conversationnel de FezMove répond aux questions sur les lignes, horaires et arrêts, à partir des données réelles du réseau.",
              perks: ["Disponible 24/7 pour les 3 rôles", "Réponses fondées sur la base de données", "Compréhension du langage naturel", "Réponse de secours si le service est indisponible"],
            },
          ].map((c) => {
            // eslint-disable-next-line react-hooks/rules-of-hooks
            const { ref, inView } = useInView(0.1);
            return (
              <div
                key={c.title}
                ref={ref}
                className="rounded-[20px] border border-white/[0.07] overflow-hidden relative bg-[#13131F]"
                style={{
                  opacity: inView ? 1 : 0,
                  transform: inView ? 'translateY(0)' : 'translateY(28px)',
                  transition: 'opacity 0.6s, transform 0.6s cubic-bezier(0.16,1,0.3,1)',
                }}
              >
                <div className="px-7 pt-7 pb-5">
                  <div
                    className="w-13 h-13 rounded-2xl flex items-center justify-center mb-4"
                    style={{ background: c.bg, color: c.color }}
                  >
                    <c.icon size={24} />
                  </div>
                  <h3 className="font-[--font-display] text-[22px] font-black mb-2">{c.title}</h3>
                  <p className="text-sm text-white/45 leading-[1.65]">{c.desc}</p>
                </div>
                <ul className="list-none px-7 pb-7 flex flex-col gap-2.25">
                  {c.perks.map(p => (
                    <li key={p} className="flex items-center gap-2 text-[13px]">
                      <CheckCircle2 size={14} color={c.color} />
                      <span className="text-white/45">{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
      <Footer />
    </>
  );
}