import { lazy, Suspense, useEffect, useState } from 'react';
import { studioIds } from './lib/collection';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { LicensePage } from './pages/LicensePage';
import { trackPageView } from './lib/analytics';

const SiddurStudio = lazy(() => import('./tools/SiddurStudio').then(m=>({default:m.SiddurStudio})));
const BoxStudio = lazy(() => import('./tools/BoxStudio').then(m=>({default:m.BoxStudio})));
const BatchKeychainStudio = lazy(() => import('./tools/BatchKeychainStudio').then(m=>({default:m.BatchKeychainStudio})));
const HebrewStencilStudio = lazy(() => import('./tools/HebrewStencilStudio').then(m=>({default:m.HebrewStencilStudio})));
const JudaicaShapesStudio = lazy(() => import('./tools/JudaicaShapesStudio').then(m=>({default:m.JudaicaShapesStudio})));
const HebrewFixerTool = lazy(() => import('./tools/HebrewFixerTool').then(m=>({default:m.HebrewFixerTool})));
const QrVectorStudio = lazy(() => import('./tools/QrVectorStudio').then(m=>({default:m.QrVectorStudio})));
const WorkshopCalcPage = lazy(() => import('./tools/WorkshopCalcPage').then(m=>({default:m.WorkshopCalcPage})));
const Keychain3DStudio = lazy(() => import('./tools/Keychain3DStudio').then(m=>({default:m.Keychain3DStudio})));
const Mezuzah3DStudio = lazy(() => import('./tools/Mezuzah3DStudio').then(m=>({default:m.Mezuzah3DStudio})));
const Lithophane3DStudio = lazy(() => import('./tools/Lithophane3DStudio').then(m=>({default:m.Lithophane3DStudio})));
const Vessel3DStudio = lazy(() => import('./tools/Vessel3DStudio').then(m=>({default:m.Vessel3DStudio})));
const Hanukkiah3DStudio = lazy(() => import('./tools/Hanukkiah3DStudio').then(m=>({default:m.Hanukkiah3DStudio})));
const DiceStudio = lazy(()=>import('./tools/DiceStudio'));
const Lathe3DStudio = lazy(() => import('./tools/Lathe3DStudio').then(m=>({default:m.Lathe3DStudio})));
const CookieCutter3DStudio = lazy(() => import('./tools/CookieCutter3DStudio').then(m=>({default:m.CookieCutter3DStudio})));
const Nameplate3DStudio = lazy(() => import('./tools/Nameplate3DStudio').then(m=>({default:m.Nameplate3DStudio})));
const Dreidel3DStudio = lazy(() => import('./tools/Dreidel3DStudio').then(m=>({default:m.Dreidel3DStudio})));
const CoasterStand3DStudio = lazy(() => import('./tools/CoasterStand3DStudio').then(m=>({default:m.CoasterStand3DStudio})));
const PrintPricing = lazy(()=>import('./tools/PrintPricing'));
const CollectionStudio = lazy(() => import('./tools/CollectionStudio'));
const TopologyStudio = lazy(() => import('./tools/TopologyStudio'));
const KeycapStudio = lazy(() => import('./tools/KeycapStudio'));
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
    nonce: number;
  }>(() => ({
    presetId: null,
    name: null,
    nonce: 0,
  }));

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashLocation();
      setLoc(next);
      if (next.route === '/siddur' && next.cfgParam!==null) {
        setSiddurSeed((prev) => ({
          presetId: null,
          name: null,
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
    setSiddurSeed((prev) => ({ presetId, name: customName, nonce: prev.nonce + 1 }));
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
      case '/3d-keycaps':
        return <Suspense fallback={<div role="status" className="p-10 text-center">טוען את מחולל המקשים…</div>}>
          <KeycapStudio onBack={() => navigate('/tools/3d')} />
        </Suspense>;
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
      case '/3d-dice':
        return <DiceStudio onBack={()=>navigate('/tools/3d')}/>;
      case '/3d-candles':
        return <Lathe3DStudio key="candles" candles onBack={()=>navigate('/tools/3d')}/>;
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
            key={siddurSeed.nonce + ':' + (loc.cfgParam ?? '')}
            initialPresetId={siddurSeed.presetId}
            initialName={siddurSeed.name}
            initialEncodedConfig={loc.cfgParam}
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
      case '/contributors':
        return <div className="mx-auto max-w-3xl px-6 py-12">
          <h1 className="text-3xl font-black">קהילת המפתחים והתורמים</h1>
          <p className="my-4">CraftOpen נבנה בקוד פתוח. תודה למי שמפתחים, בודקים ומשתפים רעיונות.</p>
          <article className="my-6 rounded-2xl border border-teal-200 bg-teal-50 p-6">
            <a href="https://github.com/AlexRudyak" className="text-xl font-bold underline">Alexander Rudyak · @AlexRudyak</a>
            <p className="my-3">עיצוב דף הבית, קטלוג הכלים, הניווט וממשקי המחוללים. <a className="underline" href="https://github.com/tazhis/craftopen-il/commit/16a8240d4cd6c08b8c09b225ec4cfa3f3cdea343">לשינויי העיצוב</a></p>
            <p className="my-3">פיתוח חישובי עלויות ההדפסה וכדאיות המכירה, השוואת מחירי השוק, כושר הייצור והרווח החודשי, כולל בדיקות אוטומטיות.</p>
            <a className="underline" href="https://github.com/tazhis/craftopen-il/pull/1">לתרומה ב־GitHub</a> · <a className="underline" href="#/print-pricing">למחשבון המאוחד</a>
          </article>
          <a className="underline" href="https://github.com/tazhis/craftopen-il/graphs/contributors">כל התורמים ב־GitHub</a>
        </div>;
      case '/print-calculator':
      case '/print-pricing':
        return <PrintPricing key={loc.cfgParam} shared={loc.cfgParam} onBack={() => navigate('/tools/3d')} />;
      case '/workshop':
        return <WorkshopCalcPage onBack={() => navigate('/tools')} />;
      default:
        return <HomePage navigate={navigate} onLaunchSiddurPreset={launchSiddurPreset} />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-slate-900">
      <Navbar currentRoute={route} navigate={navigate} />
      <main className="flex-1"><Suspense fallback={<div className="p-10 text-center" role="status">טוען את הכלי…</div>}>{renderPage()}</Suspense></main>
      <Footer navigate={navigate} />
    </div>
  );
}
export default App;
