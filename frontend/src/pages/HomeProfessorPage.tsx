import React, { useEffect } from 'react';
import { AccessOptions } from '../components/home/sections/AccessOptions';
import { FAQ } from '../components/home/sections/FAQ';
import { HomeFooter } from '../components/home/sections/HomeFooter';
import { HomeHeader } from '../components/home/sections/HomeHeader';
import { HomeHero } from '../components/home/sections/HomeHero';
import { HowItWorks } from '../components/home/sections/HowItWorks';
import { RewardsStore } from '../components/home/sections/RewardsStore';
import { TeacherFeatures } from '../components/home/sections/TeacherFeatures';

export function HomeProfessorPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] flex flex-col">
      <a
        href="#conteudo-home-professor"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[var(--radius-md)] focus:bg-[var(--color-secondary)] focus:text-[var(--color-on-secondary)] focus:text-sm focus:font-semibold"
      >
        Pular para o conteúdo
      </a>

      <HomeHeader modo="professor" />

      <main id="conteudo-home-professor" className="flex-1">
        <HomeHero modo="professor" />
        <AccessOptions modo="professor" />
        <TeacherFeatures />
        <HowItWorks modo="professor" />
        <RewardsStore modo="professor" />
        <FAQ modo="professor" />
      </main>

      <HomeFooter modo="professor" />
    </div>
  );
}
