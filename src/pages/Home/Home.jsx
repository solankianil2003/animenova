import { useEffect } from "react";
import website_name from "@/src/config/website.js";
import { updatePageSeo } from "@/src/utils/seo.utils";
import Spotlight from "@/src/components/spotlight/Spotlight.jsx";
import Trending from "@/src/components/trending/Trending.jsx";
import Cart from "@/src/components/cart/Cart.jsx";
import CategoryCard from "@/src/components/categorycard/CategoryCard.jsx";
import Genre from "@/src/components/genres/Genre.jsx";
import Topten from "@/src/components/topten/Topten.jsx";
import Loader from "@/src/components/Loader/Loader.jsx";
import Error from "@/src/components/error/Error.jsx";
import { useHomeInfo } from "@/src/context/HomeInfoContext.jsx";
import Schedule from "@/src/components/schedule/Schedule";
import ContinueWatching from "@/src/components/continue/ContinueWatching";
import ResumePill from "@/src/components/continue/ResumePill";
import ShareBar from "@/src/components/sharebar/ShareBar";
import { NativeBannerAd } from "@/src/components/ads/AdsterraAds";

function Home() {
  const { homeInfo, homeInfoLoading, error } = useHomeInfo();

  useEffect(() => {
    const origin = window.location.origin;
    updatePageSeo({
      title: `${website_name} | Watch Anime Online Free in HD Sub & Dub`,
      description: `Stream English Subbed and Dubbed anime series and movies in HD on ${website_name}. Discover trending anime, weekly schedule, Watch2Gether, and Smart TV Cast.`,
      canonicalPath: "/home",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: website_name,
        url: origin,
        potentialAction: {
          "@type": "SearchAction",
          target: `${origin}/search?keyword={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    });
  }, []);

  if (homeInfoLoading) return <Loader type="home" />;
  if (error) return <Error />;
  if (!homeInfo) return <Error error="404" />;
  return (
    <>
      <div className="px-4 w-full max-[1200px]:px-0">
        <Spotlight spotlights={homeInfo.spotlights} />
        <ShareBar />
        <ContinueWatching />
        <Trending trending={homeInfo.trending} />
        <div className="mt-10 flex gap-6 max-[1200px]:px-4 max-[1200px]:grid max-[1200px]:grid-cols-2 max-[1200px]:mt-12 max-[1200px]:gap-y-10 max-[680px]:grid-cols-1">
          <Cart
            label="Top Airing"
            data={homeInfo.top_airing}
            path="top-airing"
          />
          <Cart
            label="Most Popular"
            data={homeInfo.most_popular}
            path="most-popular"
          />
          <Cart
            label="Most Favorite"
            data={homeInfo.most_favorite}
            path="most-favorite"
          />
          <Cart
            label="Latest Completed"
            data={homeInfo.latest_completed}
            path="completed"
          />
        </div>
        <div className="w-full grid grid-cols-[minmax(0,75%),minmax(0,25%)] gap-x-6 max-[1200px]:flex flex-col max-[1200px]:px-4">
          <div>
            <CategoryCard
              label="Latest Episode"
              data={homeInfo.latest_episode}
              className={"mt-[60px]"}
              path="recently-updated"
              limit={12}
            />
            <CategoryCard
              label={`New On ${website_name}`}
              data={homeInfo.recently_added}
              className={"mt-[60px]"}
              path="recently-added"
              limit={12}
            />
            <NativeBannerAd className="mt-8" />
            <Schedule />
            <CategoryCard
              label="Top Upcoming"
              data={homeInfo.top_upcoming}
              className={"mt-[30px]"}
              path="top-upcoming"
              limit={12}
            />
          </div>
          <div className="w-full mt-[60px]">
            <Genre data={homeInfo.genres} />
            <Topten data={homeInfo.topten} className={"mt-12"} />
          </div>
        </div>
      </div>
      <ResumePill />
    </>
  );
}

export default Home;
