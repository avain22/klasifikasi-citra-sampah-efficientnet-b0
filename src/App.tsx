import { ArchitectureSection } from './components/ArchitectureSection';
import { ClassifierWorkbench } from './components/ClassifierWorkbench';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { ResearchDashboard } from './components/ResearchDashboard';
import { TeamAndCitationSection } from './components/TeamAndCitationSection';

export default function App() {
  return (
    <div className="min-h-screen bg-[#F6F5F0] text-[#141E19]">
      <Navbar />
      <main>
        <HeroSection />
        <ClassifierWorkbench />
        <ResearchDashboard />
        <ArchitectureSection />
        <TeamAndCitationSection />
      </main>
      <footer className="border-t border-[#141E19]/10 bg-[#F6F5F0] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-[#526058] sm:flex-row sm:px-6">
          <div>
            <strong>PilahSampah AI</strong> · Kelompok 14 DSIS · Juara 1 (TOP 1 Mini Paper) FORTRAN 2026
          </div>
          <div className="font-mono text-[11px]">
            EfficientNet-B0 · Kaggle + RealWaste (CC BY 4.0) · ONNX Runtime Web
          </div>
        </div>
      </footer>
    </div>
  );
}
