import { Suspense, lazy, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { HomeInfoProvider } from "./context/HomeInfoContext";
import { AuthProvider } from "./context/AuthContext";
import AuthModal from "./components/auth/AuthModal";
import Navbar from "./components/navbar/Navbar";
import Footer from "./components/footer/Footer";
import Loader from "./components/Loader/Loader";
import { azRoute, categoryRoutes } from "./utils/category.utils";
import "./App.css";
import SplashScreen from "./components/splashscreen/SplashScreen";
import { GlobalAdScripts } from "./components/ads/AdsterraAds";
import { trackDailyVisit } from "./utils/analyticsTracker";
import FeedbackWidget from "./components/feedback/FeedbackWidget";
import MobileInstallBanner from "./components/pwa/MobileInstallBanner";

const Home = lazy(() => import("./pages/Home/Home"));
const AnimeInfo = lazy(() => import("./pages/animeInfo/AnimeInfo"));
const Error = lazy(() => import("./components/error/Error"));
const Category = lazy(() => import("./pages/category/Category"));
const AtoZ = lazy(() => import("./pages/a2z/AtoZ"));
const Search = lazy(() => import("./pages/search/Search"));
const Watch = lazy(() => import("./pages/watch/Watch"));
const Watch2Gether = lazy(() => import("./pages/watch2gether/Watch2Gether"));
const Watch2GetherRoom = lazy(() =>
  import("./pages/watch2gether/Watch2GetherRoom")
);
const Watchlist = lazy(() => import("./pages/watchlist/Watchlist"));
const Filter = lazy(() => import("./pages/filter/Filter"));
const SchedulePage = lazy(() => import("./pages/schedule/SchedulePage"));
const Profile = lazy(() => import("./pages/profile/Profile"));
const TvCast = lazy(() => import("./pages/tv/TvCast"));
const TvGuide = lazy(() => import("./pages/tv/TvGuide"));
const MoodFinder = lazy(() => import("./pages/mood/MoodFinder"));
const Producer = lazy(() => import("./components/producer/Producer"));

function App() {
  const location = useLocation();

  // Scroll to top and track SPA page views in GA4 + daily Telegram analytics
  useEffect(() => {
    window.scrollTo(0, 0);
    trackDailyVisit(location.pathname);
    const timer = setTimeout(() => {
      if (typeof window.gtag === "function") {
        window.gtag("event", "page_view", {
          page_path: `${location.pathname}${location.search}`,
          page_location: window.location.href,
          page_title: document.title,
        });
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [location]);

  // Check if the current route is for the splash screen or fullscreen TV receiver
  const isSplashScreen = location.pathname === "/";
  const isTvScreen =
    location.pathname === "/tv" || location.pathname.startsWith("/tv/");
  const hideChrome = isSplashScreen || isTvScreen;

  return (
    <AuthProvider>
      <HomeInfoProvider>
        <div className="app-container">
          <main className="content">
            {!hideChrome && <Navbar />}
            <AuthModal />
          <Suspense fallback={<Loader type="categoryCard" />}>
          <Routes>
            <Route path="/" element={<SplashScreen />} />
            <Route path="/home" element={<Home />} />
            <Route path="/detail/:id" element={<AnimeInfo />} />
            <Route path="/:id" element={<AnimeInfo />} />
            <Route path="/watch/:id" element={<Watch />} />
            <Route path="/playing/:id" element={<Watch />} />
            <Route path="/watch2gether" element={<Watch2Gether />} />
            <Route path="/watch2gether/:roomId" element={<Watch2GetherRoom />} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/filter" element={<Filter />} />
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/tv" element={<TvCast />} />
            <Route path="/tv/:code" element={<TvCast />} />
            <Route path="/tv-guide" element={<TvGuide />} />
            <Route path="/mood" element={<MoodFinder />} />
            <Route
              path="/tv-series"
              element={<Category path="tv" label="tv" />}
            />
            <Route path="/random" element={<AnimeInfo random={true} />} />
            <Route path="/404-not-found-page" element={<Error error="404" />} />
            <Route path="/error-page" element={<Error />} />
            {/* Render category routes */}
            <Route path="/genre/:genreName" element={<Category />} />
            {categoryRoutes.map((path) => (
              <Route
                key={path}
                path={`/${path}`}
                element={
                  <Category path={path} label={path.split("-").join(" ")} />
                }
              />
            ))}
            {/* Render A to Z routes */}
            {azRoute.map((path) => (
              <Route
                key={path}
                path={`/${path}`}
                element={<AtoZ path={path} />}
              />
            ))}
            <Route path="/producer/:id" element={<Producer />} />
            <Route path="/search" element={<Search />} />
            {/* Catch-all route for 404 */}
            <Route path="*" element={<Error error="404" />} />
          </Routes>
          </Suspense>
          {!hideChrome && <Footer />}
          {!hideChrome && <MobileInstallBanner />}
          {!hideChrome && <FeedbackWidget />}
          <GlobalAdScripts disabled={hideChrome} />
        </main>
      </div>
    </HomeInfoProvider>
    </AuthProvider>
  );
}

export default App;
