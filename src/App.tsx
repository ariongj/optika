import { Suspense, useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet, RouterProvider, ScrollRestoration, useLocation, useNavigationType, type RouteObject, type RouterNavigateOptions, type To } from 'react-router';
import { BASENAME } from '@/lib/paths';
import { domAnimation, LazyMotion } from '@/lib/motion';
import { Toaster, toast } from 'sonner';
import { SiteLayout } from '@/site/layout/SiteLayout';
import { useDb } from '@/store/db';
import { useUi } from '@/store/ui';
import { applyBrand, setAdminTheme } from '@/lib/color';
import { startCrossTabSync } from '@/store/sync';
import { defineDict } from '@/i18n';
import { RequirePerm } from '@/admin/layout/RequirePerm';
import type { Action, Module } from '@/lib/permissions';

// Storefront pages: each is its own chunk, preloaded by the page that opens with it and prefetched on link intent and
// when idle (see site/pages/lazy.ts), so first load stays small on phones and navigation still feels instant.
import RouteError from '@/site/pages/RouteError';
import { setStoreZone } from '@/admin/components/appointments/dates';
import { setFallbackLang } from '@/i18n';
import type { Lang } from '@/lib/types';
import { isPageReady, lazyRetry, Pages as StorePages } from '@/site/pages/lazy';
import { arrive, depart, watchCards } from '@/lib/photoTravel';
import { movedOn, returnsToPlace, scrollKey } from '@/lib/scrollPlace';
const {
  home: Home, shop: Shop, product: ProductPage, cart: CartPage, checkout: Checkout, orderSuccess: OrderSuccess, services: Services, projects: Projects,
  about: About, contact: Contact, blog: Blog, post: PostPage, cmsPage: CmsPageView, search: SearchPage, wishlist: Wishlist,
  collection: CollectionPage, offer: OfferPage, notFound: NotFound, clinic: Clinic, lab: OpticalLab, lensGuide: LensGuide,
  frameFinder: FrameFinder, booking: BookingPage, tracking: OrderTracking, tryOn: TryOn, smart: SmartGlasses, pdMeasure: PdMeasure,
} = StorePages;

// CMS (lazy — separate bundle)
const AdminLayout = lazyRetry(() => import('@/admin/layout/AdminLayout'));
// The server-backed build (VITE_BACKEND=1) signs staff in against the shop server; the demo build keeps its demo login.
// The checks are on the build flag itself, so each build carries only its own sign-in code.
const BACKEND_BUILD = import.meta.env.VITE_BACKEND === '1';
const Nothing = () => null;
const Login = BACKEND_BUILD ? lazyRetry(() => import('@/admin/pages/StaffLogin')) : lazyRetry(() => import('@/admin/pages/Login'));
const SetPassword = BACKEND_BUILD ? lazyRetry(() => import('@/admin/pages/SetPassword')) : Nothing;
const BackendGate = BACKEND_BUILD ? lazyRetry(() => import('@/admin/components/auth/BackendGate')) : null;
const MyAccount = BACKEND_BUILD ? lazyRetry(() => import('@/admin/pages/MyAccount')) : Nothing;
const Invoice = lazyRetry(() => import('@/admin/pages/Invoice'));
// Overview, orders
const Dashboard = lazyRetry(() => import('@/admin/pages/Dashboard'));
const Orders = lazyRetry(() => import('@/admin/pages/Orders'));
const OrderDetail = lazyRetry(() => import('@/admin/pages/OrderDetail'));
const DraftOrders = lazyRetry(() => import('@/admin/pages/DraftOrders'));
const DraftOrderEdit = lazyRetry(() => import('@/admin/pages/DraftOrderEdit'));
const Returns = lazyRetry(() => import('@/admin/pages/Returns'));
// Products
const Products = lazyRetry(() => import('@/admin/pages/Products'));
const ProductEdit = lazyRetry(() => import('@/admin/pages/ProductEdit'));
const Collections = lazyRetry(() => import('@/admin/pages/Collections'));
const CollectionEdit = lazyRetry(() => import('@/admin/pages/CollectionEdit'));
const Categories = lazyRetry(() => import('@/admin/pages/Categories'));
const Inventory = lazyRetry(() => import('@/admin/pages/Inventory'));
const PurchaseOrders = lazyRetry(() => import('@/admin/pages/PurchaseOrders'));
// Customers, growth, discounts
const Customers = lazyRetry(() => import('@/admin/pages/Customers'));
const Segments = lazyRetry(() => import('@/admin/pages/Segments'));
const Offers = lazyRetry(() => import('@/admin/pages/Offers'));
const OfferEdit = lazyRetry(() => import('@/admin/pages/OfferEdit'));
const Discounts = lazyRetry(() => import('@/admin/pages/Discounts'));
const DiscountEdit = lazyRetry(() => import('@/admin/pages/DiscountEdit'));
// Content
const Pages = lazyRetry(() => import('@/admin/pages/Pages'));
const PageEdit = lazyRetry(() => import('@/admin/pages/PageEdit'));
const Posts = lazyRetry(() => import('@/admin/pages/Posts'));
const PostEdit = lazyRetry(() => import('@/admin/pages/PostEdit'));
const ProjectsAdmin = lazyRetry(() => import('@/admin/pages/ProjectsAdmin'));
const Menus = lazyRetry(() => import('@/admin/pages/Menus'));
const ContentModels = lazyRetry(() => import('@/admin/pages/ContentModels'));
const Media = lazyRetry(() => import('@/admin/pages/Media'));
// Markets, analytics, contacts, appointments
const Markets = lazyRetry(() => import('@/admin/pages/Markets'));
const Analytics = lazyRetry(() => import('@/admin/pages/Analytics'));
const Inquiries = lazyRetry(() => import('@/admin/pages/Inquiries'));
const Quotes = lazyRetry(() => import('@/admin/pages/Quotes'));
const Appointments = lazyRetry(() => import('@/admin/pages/Appointments'));
const AppointmentServices = lazyRetry(() => import('@/admin/pages/AppointmentServices'));
// Sales channels, settings
const OnlineStore = lazyRetry(() => import('@/admin/pages/OnlineStore'));
const ContentEditor = lazyRetry(() => import('@/admin/pages/ContentEditor'));
const Slides = lazyRetry(() => import('@/admin/pages/Slides'));
const SlideEdit = lazyRetry(() => import('@/admin/pages/SlideEdit'));
const Integrations = lazyRetry(() => import('@/admin/pages/Integrations'));
const SettingsPage = lazyRetry(() => import('@/admin/pages/SettingsPage'));
const ModuleMap = lazyRetry(() => import('@/admin/pages/ModuleMap'));

function Loader() {
  return (
    <div className="late-in grid min-h-[60vh] place-items-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-ink/15 border-t-brand-600" />
    </div>
  );
}

/**
 * While a page's code is on its way the page you're on stays up (React Router navigates in a transition), so this thin
 * line is the only sign of waiting; its CSS holds it back long enough that a quick navigation never shows it.
 */
function NavProgress() {
  const shown = useLocation();
  const target = useSyncExternalStore(router.subscribe, () => router.state.location);
  return target.key === shown.key ? null : <div className="nav-progress" aria-hidden />;
}

function RequireAuth({ children }: { children: ReactNode }) {
  const authed = useUi((s) => s.adminAuthed);
  const { pathname, search } = useLocation();
  if (!authed) return <Navigate to="/admin/login" replace state={{ from: pathname + search }} />;
  // server-backed build: not before the shop's data is here (and, on the first run, the shop is set up)
  if (BackendGate) return <BackendGate>{children}</BackendGate>;
  return <>{children}</>;
}

const STORAGE_FULL = defineDict({
  me: { full: 'Prostor za demo podatke je pun — obrišite neke otpremljene slike ili resetujte demo.' },
  sq: { full: 'Hapësira për të dhënat e demos është plot — fshini disa imazhe të ngarkuara ose rivendosni demon.' },
  en: { full: 'Demo data storage is full — delete some uploaded images or reset the demo.' },
});

/** Old v1 CMS URLs → v2 screens, keeping ?query (e.g. /admin/upiti?id=inq_120 → /admin/kontakti?id=inq_120). */
function Redirect({ to }: { to: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search}${hash}`} replace />;
}

/**
 * Back, forward or a reload returns to a position measured with the page drawn, but sections further down (`.below-fold`) only
 * have an estimated height until they are, so the same number would land somewhere else. Rendered before ScrollRestoration, so
 * that this runs first.
 */
function DrawPageOnReturn() {
  const location = useLocation();
  const type = useNavigationType();
  const firstLoad = useRef(true);
  useLayoutEffect(() => {
    const first = firstLoad.current;
    firstLoad.current = false;
    if (!first) movedOn();
    if (!returnsToPlace(type, location)) return;
    for (const s of document.querySelectorAll<HTMLElement>('.below-fold')) s.style.contentVisibility = 'visible';
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per entry in the history
  }, [location.key]);
  return null;
}

/** The end of a product photo's way from its card to the product page or back (lib/photoTravel.ts). Rendered after ScrollRestoration: the new page must be at its scroll position. */
function PhotoArrives() {
  const { pathname, key } = useLocation();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once per entry in the history
  useLayoutEffect(() => arrive(pathname), [key]);
  return null;
}

const SMALL = '(max-width: 1023.98px)';
const onSmall = (changed: () => void) => {
  const mq = window.matchMedia(SMALL);
  mq.addEventListener('change', changed);
  return () => mq.removeEventListener('change', changed);
};
const onScroll = (changed: () => void) => {
  window.addEventListener('scroll', changed, { passive: true });
  return () => window.removeEventListener('scroll', changed);
};
/** 8px under the header (76px), which stands 36px lower while the strip of announcements above it is in view */
const underHeader = () => 84 + Math.round(Math.min(36, Math.max(0, 36 - window.scrollY)));

/**
 * Messages stay clear of buttons. CMS: top centre, off the foot of drawers and dialogs (phones: also of their close button).
 * Shop: bottom right, and at the top, under the header, on phones and tablets, where the buy bar and the buttons of a form
 * are at the foot, in the checkout, whose sum and button are at the right, and while the bag is open, whose buttons are at the
 * bottom right. In the shop only the sign of a message is coloured (app.css), in the CMS the whole message.
 */
function Messages({ admin, checkout }: { admin: boolean; checkout: boolean }) {
  const bagOpen = useUi((s) => s.cartOpen);
  const small = useSyncExternalStore(onSmall, () => window.matchMedia(SMALL).matches);
  const under = useSyncExternalStore(onScroll, underHeader);
  // (16px under the header in the checkout on a computer, where nothing else marks the message off)
  const top = bagOpen ? 84 : checkout && !small ? under + 8 : under;
  return (
    <Toaster
      position={admin || bagOpen || small || checkout ? 'top-center' : 'bottom-right'}
      offset={admin ? { top: 10 } : small || checkout ? { top } : undefined}
      mobileOffset={{ top: admin ? 72 : top }}
      richColors={admin}
      closeButton
      toastOptions={{ className: 'font-sans' }}
    />
  );
}

function Root() {
  const brand = useDb((s) => s.settings.brandColor);
  // opening hours and booking times are on the shop's clock, whatever the visitor's time zone
  setStoreZone(useDb((s) => s.settings.timezone));
  setFallbackLang(useDb((s) => (s.settings as { ext?: { langFallback?: Lang } }).ext?.langFallback));
  const { pathname } = useLocation();
  const admin = pathname === '/admin' || pathname.startsWith('/admin/');
  // Neutral CMS theme under /admin (PDF p.07); the storefront (and the builder's preview iframe) keeps the Miftari Vision gold.
  useLayoutEffect(() => setAdminTheme(admin), [admin]);
  // the static first screen and its styles are gone with the first commit (unlayered, the rules would beat the sheet's base styles)
  useLayoutEffect(() => document.getElementById('shell-css')?.remove(), []);
  useEffect(() => applyBrand(brand), [brand]);
  useEffect(() => startCrossTabSync(), []);
  useEffect(() => {
    const fn = () => {
      const ui = useUi.getState();
      const lang = document.documentElement.hasAttribute('data-admin') ? ui.adminLang : ui.lang;
      toast.error(STORAGE_FULL[lang].full);
    };
    window.addEventListener('optika:storage-full', fn);
    return () => window.removeEventListener('optika:storage-full', fn);
  }, []);
  return (
    <>
      <DrawPageOnReturn />
      <ScrollRestoration getKey={scrollKey} />
      <PhotoArrives />
      <NavProgress />
      <Suspense fallback={<Loader />}>
        <Outlet />
      </Suspense>
      <Messages admin={admin} checkout={/^\/pagesa\/?$/.test(pathname)} />
    </>
  );
}

/** CMS screen guarded by roles & permissions (PDF p.42): `module` + optional `action` (default view). */
const screen = (path: string, module: Module | null, element: ReactNode, action?: Action): RouteObject => ({
  path,
  element: module ? (
    <RequirePerm module={module} action={action}>
      {element}
    </RequirePerm>
  ) : (
    element
  ),
});

// Route map — keep in sync with src/admin/layout/nav.ts (sidebar) and AGENT_BRIEF.md ("CMS v2 route map").
const adminRoutes: RouteObject[] = [
  { index: true, element: <RequirePerm module="overview"><Dashboard /></RequirePerm> },
  // Porositë
  screen('narudzbe', 'orders', <Orders />),
  screen('narudzbe/:id', 'orders', <OrderDetail />),
  screen('nacrti', 'drafts', <DraftOrders />),
  screen('nacrti/:id', 'drafts', <DraftOrderEdit />), // 'novi' = new draft
  screen('povrati', 'returns', <Returns />),
  // Produktet
  screen('proizvodi', 'products', <Products />),
  screen('proizvodi/novi', 'products', <ProductEdit />),
  screen('proizvodi/:id', 'products', <ProductEdit />),
  screen('kolekcije', 'collections', <Collections />),
  screen('kolekcije/:id', 'collections', <CollectionEdit />),
  screen('kategorije', 'products', <Categories />),
  screen('inventar', 'inventory', <Inventory />),
  screen('nabavke', 'purchasing', <PurchaseOrders />),
  // Klientët
  screen('kupci', 'customers', <Customers />),
  screen('segmenti', 'segments', <Segments />),
  // Rritja · Zbritjet
  screen('ponude', 'offers', <Offers />),
  screen('ponude/:id', 'offers', <OfferEdit />),
  screen('popusti', 'discounts', <Discounts />),
  screen('popusti/:id', 'discounts', <DiscountEdit />),
  // Përmbajtja
  screen('stranice', 'content', <Pages />),
  screen('stranice/:id', 'content', <PageEdit />),
  screen('savjeti', 'content', <Posts />),
  screen('savjeti/:id', 'content', <PostEdit />),
  screen('projekti', 'content', <ProjectsAdmin />),
  screen('meniji', 'content', <Menus />),
  screen('modeli', 'content', <ContentModels />),
  screen('mediji', 'content', <Media />),
  // Tregjet · Analitika
  screen('trzista', 'markets', <Markets />),
  screen('analitika', 'analytics', <Analytics />),
  // Kontaktet · Terminet
  screen('kontakti', 'contacts', <Inquiries />),
  screen('kontakti/ponude', 'quotes', <Quotes />),
  screen('termini', 'appointments', <Appointments />),
  screen('termini/usluge', 'appointments', <AppointmentServices />),
  // Kanale shitjeje
  screen('prodavnica', 'onlineStore', <OnlineStore />),
  screen('prodavnica/editor', 'onlineStore', <ContentEditor />),
  screen('prodavnica/slajdovi', 'onlineStore', <Slides />),
  screen('prodavnica/slajdovi/:id', 'onlineStore', <SlideEdit />),
  screen('integracije', 'integrations', <Integrations />),
  // Konfigurimet · Harta e moduleve
  screen('konfiguracija', 'settings', <SettingsPage />),
  screen('konfiguracija/:section', 'settings', <SettingsPage />),
  screen('moduli', null, <ModuleMap />),
  // own password, 2-step sign-in and devices: every signed-in account (server-backed build)
  ...(BACKEND_BUILD ? [screen('llogaria', null, <MyAccount />)] : []),
  // v1 URLs
  { path: 'upiti', element: <Redirect to="/admin/kontakti" /> },
  { path: 'sadrzaj', element: <Redirect to="/admin/prodavnica/editor" /> },
  { path: 'kuponi', element: <Redirect to="/admin/popusti" /> },
  { path: 'postavke', element: <Redirect to="/admin/konfiguracija" /> },
  { path: '*', element: <Navigate to="/admin" replace /> },
];

const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <RouteError />,
    children: [
      {
        element: <SiteLayout />,
        children: [
          { index: true, element: <Home /> },
          { path: 'produktet', element: <Shop /> },
          { path: 'produktet/:category', element: <Shop /> },
          { path: 'produkt/:slug', element: <ProductPage /> },
          { path: 'koleksioni/:slug', element: <CollectionPage /> },
          { path: 'oferta/:slug', element: <OfferPage /> },
          { path: 'shporta', element: <CartPage /> },
          { path: 'pagesa', element: <Checkout /> },
          { path: 'porosia/:id', element: <OrderSuccess /> },
          { path: 'sherbimet', element: <Services /> },
          { path: 'lookbook', element: <Projects /> },
          { path: 'rreth-nesh', element: <About /> },
          { path: 'kontakt', element: <Contact /> },
          { path: 'keshilla', element: <Blog /> },
          { path: 'keshilla/:slug', element: <PostPage /> },
          { path: 'faqe/:slug', element: <CmsPageView /> },
          { path: 'kerko', element: <SearchPage /> },
          { path: 'te-preferuarat', element: <Wishlist /> },
          { path: 'klinika', element: <Clinic /> },
          { path: 'optical-lab', element: <OpticalLab /> },
          { path: 'lentet', element: <LensGuide /> },
          { path: 'gjej-kornizen', element: <FrameFinder /> },
          { path: 'rezervo', element: <BookingPage /> },
          { path: 'gjurmo-porosine', element: <OrderTracking /> },
          { path: 'provo-virtualisht', element: <TryOn /> },
          { path: 'syze-inteligjente', element: <SmartGlasses /> },
          { path: 'matja-pd', element: <PdMeasure /> },
          { path: '*', element: <NotFound /> },
        ],
      },
      { path: 'admin/login', element: <Login /> },
      // invitation / new-password links (server-backed build)
      ...(BACKEND_BUILD ? [{ path: 'admin/lozinka', element: <SetPassword /> }] : []),
      {
        // Printable invoice — outside the CMS shell
        path: 'admin/faktura/:id',
        element: (
          <RequireAuth>
            <Invoice />
          </RequireAuth>
        ),
      },
      {
        path: 'admin',
        element: (
          <RequireAuth>
            <AdminLayout />
          </RequireAuth>
        ),
        children: adminRoutes,
      },
    ],
  },
], { basename: BASENAME });

/**
 * A soft cross-fade between storefront pages, where it can be had without risk: only Chromium, the engine it has been
 * tried on (iOS Safari gets the plain swap); only to a page whose code is here, because the browser holds the screen still
 * while the next page renders; and not within a page or in the CMS. See ::view-transition in app.css. A product opened
 * from its card takes its photo along (lib/photoTravel.ts).
 */
function fadesTo(to: To | null) {
  const path = (typeof to === 'string' ? to : to?.pathname ?? '').split(/[?#]/)[0].replace(/(.)\/$/, '$1');
  if (!path.startsWith('/') || path.startsWith('/admin')) return false;
  return path !== router.state.location.pathname.replace(/(.)\/$/, '$1') && isPageReady(path);
}
if ('startViewTransition' in document && 'userAgentData' in navigator && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const navigate = router.navigate;
  router.navigate = ((to: To | number | null, opts?: RouterNavigateOptions) =>
    typeof to === 'number' ? navigate(to) : navigate(to, fadesTo(to) ? { ...opts, viewTransition: true } : opts)) as typeof router.navigate;
  watchCards();
  // told just before the page changes, and with it the cross-fade starts. Going back cross-fades like going there did; the
  // router then names the two places the other way round, hence `here`. Around the page's own subscription and not as one
  // beside it: the router keeps what happens before the first subscription (a reload's return to its scroll position) for
  // whoever comes first, and that has to be the page.
  let here = router.state.location.pathname;
  const subscribe = router.subscribe;
  router.subscribe = (fn) =>
    subscribe((state, opts) => {
      const from = here;
      here = state.location.pathname;
      if (opts.viewTransitionOpts && from !== here) depart(from, here);
      fn(state, opts);
    });
}

export default function App() {
  return (
    <LazyMotion features={domAnimation}>
      <RouterProvider router={router} />
    </LazyMotion>
  );
}
