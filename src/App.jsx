import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { HomeInfoProvider } from "./context/HomeInfoContext";
import { AuthProvider } from "./context/AuthContext";
import AuthModal from "./components/auth/AuthModal";
import Home from "./pages/Home/Home";
import AnimeInfo from "./pages/animeInfo/AnimeInfo";
import Navbar from "./components/navbar/Navbar";
import Footer from "./components/footer/Footer";
import Error from "./components/error/Error";
import Category from "./pages/category/Category";
import AtoZ from "./pages/a2z/AtoZ";
import { azRoute, categoryRoutes } from "./utils/category.utils";
import "./App.css";
import Search from "./pages/search/Search";
import Watch from "./pages/watch/Watch";
import Watch2Gether from "./pages/watch2gether/Watch2Gether";
import Watch2GetherRoom from "./pages/watch2gether/Watch2GetherRoom";
import Watchlist from "./pages/watchlist/Watchlist";
import Filter from "./pages/filter/Filter";
import SchedulePage from "./pages/schedule/SchedulePage";
import Profile from "./pages/profile/Profile";
import TvCast from "./pages/tv/TvCast";
import TvGuide from "./pages/tv/TvGuide";
import MoodFinder from "./pages/mood/MoodFinder";
import Producer from "./components/producer/Producer";
import SplashScreen from "./components/splashscreen/SplashScreen";
import { GlobalAdScripts } from "./components/ads/AdsterraAds";
import { trackDailyVisit } from "./utils/analyticsTracker";
import FeedbackWidget from "./components/feedback/FeedbackWidget";
import MobileInstallBanner from "./components/pwa/MobileInstallBanner";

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
