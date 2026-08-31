import React from 'react'
import Image from 'next/image';
import { ArrowRight, Star } from 'lucide-react';
import Link from 'next/link';

export default function Footer() {
  return (
    <div>
        <section className="py-30 px-[5%] text-center relative overflow-hidden bg-[#0C0C14]">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 60% 80% at 50% 50%, rgba(249,115,22,0.08) 0%, transparent 70%)' }}
        />
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.25 rounded-full bg-[rgba(249,115,22,0.08)] border border-[rgba(249,115,22,0.25)] text-xs font-semibold tracking-[0.06em] uppercase text-[#F97316] mb-5 relative">
          <Star size={12} fill="#F97316" /> Rejoignez les pionniers
        </div>
        <h2
          className="font-[--font-display] font-black leading-[1.05] tracking-[-0.03em] mb-5 relative"
          style={{ fontSize: 'clamp(36px, 6vw, 72px)' }}
        >
          Modernisez votre réseau<br />
          <span className="text-[#F97316]">dès aujourd&apos;hui</span>
        </h2>
       
        <div className="flex items-center justify-center gap-4 flex-wrap relative">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-8 py-3.75 rounded-full bg-linear-to-br from-[#F97316] to-[#FB923C] text-white font-[--font-display] font-bold text-base no-underline border-none cursor-pointer transition-all duration-200 hover:-translate-y-0.75 hover:shadow-[0_16px_40px_rgba(249,115,22,0.4)]"
          >
            Démarrer gratuitement <ArrowRight size={18} />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-white/[0.07] text-[#F1F0EC] font-[--font-display] font-semibold text-[15px] no-underline bg-transparent cursor-pointer transition-all duration-200 hover:border-white/20 hover:bg-white/4"
          >
            Contacter l'équipe
          </Link>
        </div>
      </section>
        <footer className="px-[5%] py-12 border-t border-white/[0.07] flex items-center justify-between flex-wrap gap-4 bg-[#0C0C14]">
        <div className="flex items-center gap-2">
          <Image src="/logo1.png" alt="FezMove" width={24} height={24} />
          <span className="font-[--font-display] font-black text-base text-[#F1F0EC]">FezMove</span>
        </div>
        <p className="text-[13px] text-white/45">© 2026 FezMove. Tous droits réservés.</p>
        <div className="flex gap-6">
          {['Confidentialité', 'CGU', 'Contact'].map(l => (
            <a key={l} href="#" className="text-[13px] text-white/45 no-underline hover:text-[#F1F0EC] transition-colors duration-200">{l}</a>
          ))}
        </div>
      </footer></div>
  )
}
