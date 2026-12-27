import { lazy, Suspense, useEffect, useState } from 'react';
import { studioIds } from './lib/collection';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { LicensePage } from './pages/LicensePage';
import { SiddurStudio } from './tools/SiddurStudio';
import { BoxStudio } from './tools/BoxStudio';
import { BatchKeychainStudio } from './tools/BatchKeychainStudio';
import { HebrewStencilStudio } from './tools/HebrewStencilStudio';
import { JudaicaShapesStudio } from './tools/JudaicaShapesStudio';
import { HebrewFixerTool } from './tools/HebrewFixerTool';
import { QrVectorStudio } from './tools/QrVectorStudio';
import { WorkshopCalcPage } from './tools/WorkshopCalcPage';
import { Keychain3DStudio } from './tools/Keychain3DStudio';
import { Mezuzah3DStudio } from './tools/Mezuzah3DStudio';
import { Lithophane3DStudio } from './tools/Lithophane3DStudio';
import { Vessel3DStudio } from './tools/Vessel3DStudio';
import { Hanukkiah3DStudio } from './tools/Hanukkiah3DStudio';
import { Lathe3DStudio } from './tools/Lathe3DStudio';
import { CookieCutter3DStudio } from './tools/CookieCutter3DStudio';
import { Nameplate3DStudio } from './tools/Nameplate3DStudio';
import { Dreidel3DStudio } from './tools/Dreidel3DStudio';
import { CoasterStand3DStudio } from './tools/CoasterStand3DStudio';
import { preloadDefaultFonts } from './lib/fontEngine';
import { trackPageView } from './lib/analytics';

const CollectionStudio = lazy(() => import('./tools/CollectionStudio'));
const TopologyStudio = lazy(() => import('./tools/TopologyStudio'));
const TerrainStudio = lazy(() => import('./tools/TerrainStudio'));

function parseHashLocation(): { route: string; cfgParam: string | null } {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === '') return { route: '/', cfgParam: null };
  const [pathPart, queryPart] = raw.split('?');
  const route = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const params = new URLSearchParams(queryPart ?? '');
  return { route, cfgParam: params.get('cfg') };
}

export function App() {
  const [loc, setLoc] = useState<{ route: string; cfgParam: string | null }>(() => parseHashLocation());
  const route = loc.route;
  const [siddurSeed, setSiddurSeed] = useState<{
    presetId: string | null;
    name: string | null;
    encodedCfg: string | null;
    nonce: number;
  }>(() => ({
    presetId: null,
    name: null,
    encodedCfg: parseHashLocation().cfgParam,
    nonce: 0,
  }));

  useEffect(() => {
    preloadDefaultFonts();
    const onHashChange = () => {
      const next = parseHashLocation();
      setLoc(next);
      if (next.route === '/siddur' && next.cfgParam) {
        setSiddurSeed((prev) => ({
          presetId: null,
          name: null,
          encodedCfg: next.cfgParam,
          nonce: prev.nonce + 1,
        }));
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    trackPageView(route);
  }, [route]);

  const navigate = (nextRoute: string) => {
    const clean = nextRoute.startsWith('/') ? nextRoute : `/${nextRoute}`;
    window.location.hash = `#${clean}`;
    setLoc({ route: clean, cfgParam: null });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const launchSiddurPreset = (presetId: string, customName: string) => {
    setSiddurSeed((prev) => ({ presetId, name: customName, encodedCfg: null, nonce: prev.nonce + 1 }));
    navigate('/siddur');
  };

  const renderPage = () => {
    const studio = studioIds.find(kind => route === '/3d-' + kind);
    if (studio) return (
      <Suspense fallback={<div className="p-10 text-center" role="status">טוען את הסטודיו…</div>}>
        <CollectionStudio key={route + (loc.cfgParam ?? '')} kind={studio}
          shared={loc.cfgParam} onBack={() => navigate('/tools/3d')} />
      </Suspense>
    );
    switch (route) {
      case '/3d-terrain':
        return <Suspense fallback={<div role="status" className="p-10 text-center">טוען את מחולל המפות…</div>}>
          <TerrainStudio onBack={() => navigate('/tools/3d')} />
        </Suspense>;
      case '/3d-topology':
        return <Suspense fallback={<div className="p-10 text-center" role="status">טוען את מחולל הטופולוגיה…</div>}>
          <TopologyStudio key={loc.cfgParam} shared={loc.cfgParam} onBack={() => navigate('/tools/3d')} />
        </Suspense>;
      case '/':
        return <HomePage navigate={navigate} onLaunchSiddurPreset={launchSiddurPreset} />;
      case '/tools':
        return <CatalogPage key="all" navigate={navigate} initialCategory="הכל" />;
      case '/tools/3d':
        return <CatalogPage key="3d" navigate={navigate} initialCategory="הדפסת תלת-ממד" />;
      case '/3d-keycha':
      case '/3d-keychain':
        return <Keychain3DStudio onBack={() => navigate('/tools/3d')} />;
      case '/3d-mezuzah':
        return <Mezuzah3DStudio onBack={() => navigate('/tools/3d')} />;
      case '/3d-lithophane':
        return <Lithophane3DStudio onBack={() => navigate('/tools/3d')} />;
      case '/3d-vessel':
        return <Vessel3DStudio onBack={() => navigate('/tools/3d')} />;
      case '/3d-hanukkiah':
        return <Hanukkiah3DStudio onBack={() => navigate('/tools/3d')} />;
      case '/3d-kiddush':
        return <Lathe3DStudio onBack={() => navigate('/tools/3d')} />;
      case '/3d-cookie':
        return <CookieCutter3DStudio onBack={() => navigate('/tools/3d')} />;
      case '/3d-nameplate':
        return <Nameplate3DStudio onBack={() => navigate('/tools/3d')} />;
      case '/3d-dreidel':
        return <Dreidel3DStudio onBack={() => navigate('/tools/3d')} />;
      case '/3d-coaster':
        return <CoasterStand3DStudio onBack={() => navigate('/tools/3d')} />;
      case '/license':
        return <LicensePage />;
      case '/siddur':
        return (
          <SiddurStudio
            key={siddurSeed.nonce}
            initialPresetId={siddurSeed.presetId}
            initialName={siddurSeed.name}
            initialEncodedConfig={siddurSeed.encodedCfg}
            onBack={() => navigate('/tools')}
          />
        );
      case '/box':
        return <BoxStudio onBack={() => navigate('/tools')} />;
      case '/batch':
        return <BatchKeychainStudio onBack={() => navigate('/tools')} />;
      case '/stencil':
        return <HebrewStencilStudio onBack={() => navigate('/tools')} />;
      case '/judaica':
        return <JudaicaShapesStudio onBack={() => navigate('/tools')} />;
      case '/hebrew-fixer':
        return <HebrewFixerTool onBack={() => navigate('/tools')} />;
      case '/qr':
        return <QrVectorStudio onBack={() => navigate('/tools')} />;
      case '/workshop':
        return <WorkshopCalcPage onBack={() => navigate('/tools')} />;
      default:
        return <HomePage navigate={navigate} onLaunchSiddurPreset={launchSiddurPreset} />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#0F172A]">
      <Navbar currentRoute={route} navigate={navigate} />
      <main className="flex-1">{renderPage()}</main>
      <Footer navigate={navigate} />
    </div>
  );
}
export default App;
