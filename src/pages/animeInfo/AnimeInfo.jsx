import getAnimeInfo from "@/src/utils/getAnimeInfo.utils";
import getEpisodes from "@/src/utils/getEpisodes.utils";
import { createW2GRoom } from "@/src/utils/watch2gether.utils";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlay,
  faClosedCaptioning,
  faMicrophone,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import website_name from "@/src/config/website";
import CategoryCard from "@/src/components/categorycard/CategoryCard";
import Sidecard from "@/src/components/sidecard/Sidecard";
import Genre from "@/src/components/genres/Genre";
import Loader from "@/src/components/Loader/Loader";
import Error from "@/src/components/error/Error";
import { useLanguage } from "@/src/context/LanguageContext";
import { useHomeInfo } from "@/src/context/HomeInfoContext";
import { useAuth } from "@/src/context/AuthContext";
import WatchlistButton from "@/src/components/watchlist/WatchlistButton";
import QuickRating from "@/src/components/rating/QuickRating";
import { NativeBannerAd } from "@/src/components/ads/AdsterraAds";
import Voiceactor from "@/src/components/voiceactor/Voiceactor";
import ShareBar from "@/src/components/sharebar/ShareBar";
import getNextEpisodeSchedule from "@/src/utils/getNextEpisodeSchedule.utils";
import { formatCountdown } from "@/src/utils/reminders.utils";
import { updatePageSeo } from "@/src/utils/seo.utils";

function InfoItem({ label, value, isProducer = true }) {
  if (!value || (Array.isArray(value) && value.length === 0) || value === "N/A") {
    return null;
  }
  return (
      <div className="text-[14px] font-bold">
        {`${label}: `}
        <span className="font-light">
          {Array.isArray(value) ? (
            value.map((item, index) =>
              isProducer ? (
                <Link
                  to={`/producer/${item
                    .replace(/[&'"^%$#@!()+=<>:;,.?/\\|{}[\]`~*_]/g, "")
                    .split(" ")
                    .join("-")
                    .replace(/-+/g, "-")}`}
                  key={index}
                  className="cursor-pointer hover:text-[#ffe0a6]"
                >
                  {item}
                  {index < value.length - 1 && ", "}
                </Link>
              ) : (
                <span key={index} className="cursor-pointer">
                  {item}
                </span>
              ),
            )
          ) : isProducer ? (
            <Link
              to={`/producer/${value
                .replace(/[&'"^%$#@!()+=<>:;,.?/\\|{}[\]`~*_]/g, "")
                .split(" ")
                .join("-")
                .replace(/-+/g, "-")}`}
              className="cursor-pointer hover:text-[#ffe0a6]"
            >
              {value}
            </Link>
          ) : (
            <span className="cursor-pointer">{value}</span>
          )}
        </span>
      </div>
  );
}

function Tag({ bgColor, index, icon, text }) {
  return (
    <div
      className={`flex space-x-1 justify-center items-center px-[4px] py-[1px] text-black font-bold text-[13px] ${
        index === 0 ? "rounded-l-[4px]" : "rounded-none"
      }`}
      style={{ backgroundColor: bgColor }}
    >
      {icon && <FontAwesomeIcon icon={icon} className="text-[12px]" />}
      <p className="text-[12px]">{text}</p>
    </div>
  );
}

function AnimeInfo({ random = false }) {
  const { language } = useLanguage();
  const { id: paramId } = useParams();
  const id = random ? null : paramId;
  const [isFull, setIsFull] = useState(false);
  const [animeInfo, setAnimeInfo] = useState(null);
  const [seasons, setSeasons] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [epRangeIdx, setEpRangeIdx] = useState(0);
  const [creatingW2G, setCreatingW2G] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { homeInfo } = useHomeInfo();
  const { user, openAuthModal } = useAuth();
  const { id: currentId } = useParams();
  const navigate = useNavigate();
  useEffect(() => {
    if (id === "404-not-found-page") {
      console.log("404 got!");
      return null;
    } else {
      const fetchAnimeInfo = async () => {
        setLoading(true);
        setEpisodes([]);
        setEpRangeIdx(0);
        try {
          const data = await getAnimeInfo(id, random);
          setSeasons(data?.seasons);
          setAnimeInfo(data?.data || null);
          if (data?.data?.data_id) {
            const epRes = await getEpisodes(data.data.data_id).catch(() => null);
            setEpisodes(epRes?.episodes || []);
          }
        } catch (err) {
          console.error("Error fetching anime info:", err);
          setError(err);
        } finally {
          setLoading(false);
        }
      };
      fetchAnimeInfo();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [id, random]);
  useEffect(() => {
    if (animeInfo) {
      const origin = window.location.origin;
      const synopsis =
        animeInfo?.animeInfo?.Overview ||
        `Watch ${animeInfo.title} English Sub and Dub online in HD on ${website_name}.`;
      const genres = Array.isArray(animeInfo?.animeInfo?.Genres)
        ? animeInfo.animeInfo.Genres
        : [];
      updatePageSeo({
        title: `Watch ${animeInfo.title} English Sub/Dub Online Free | ${website_name}`,
        description: synopsis,
        keywords: `${animeInfo.title}, ${
          animeInfo.japanese_title || ""
        }, watch ${animeInfo.title} online, ${genres.join(", ")}, ${website_name}`,
        image: animeInfo.poster,
        type: "video.tv_show",
        canonicalPath: `/detail/${animeInfo.id || id}`,
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "TVSeries",
          name: animeInfo.title,
          alternateName: animeInfo.japanese_title || undefined,
          description: synopsis,
          image: animeInfo.poster,
          genre: genres,
          url: `${origin}/detail/${animeInfo.id || id}`,
          aggregateRating: animeInfo?.animeInfo?.["MAL Score"]
            ? {
                "@type": "AggregateRating",
                ratingValue: animeInfo.animeInfo["MAL Score"],
                bestRating: "10",
                ratingCount: 100,
              }
            : undefined,
        },
      });
    }
  }, [animeInfo, id]);
  const [nextAirIso, setNextAirIso] = useState(null);
  const [countdownText, setCountdownText] = useState(null);

  useEffect(() => {
    let active = true;
    setNextAirIso(null);
    if (!id) return undefined;
    getNextEpisodeSchedule(id).then((res) => {
      if (active && res?.nextEpisodeSchedule) {
        setNextAirIso(res.nextEpisodeSchedule);
      }
    });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!nextAirIso) {
      setCountdownText(null);
      return undefined;
    }
    const targetMs = new Date(nextAirIso).getTime();
    const tick = () => setCountdownText(formatCountdown(targetMs));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [nextAirIso]);

  if (loading) return <Loader type="animeInfo" />;
  if (error) {
    return <Error />;
  }
  if (!animeInfo) {
    navigate("/404-not-found-page");
    return undefined;
  }
  const { title, japanese_title, poster, animeInfo: info } = animeInfo;
  const tags = [
    {
      condition: info.tvInfo?.rating,
      bgColor: "#ffffff",
      text: info.tvInfo.rating,
    },
    {
      condition: info.tvInfo?.quality,
      bgColor: "#ffe0a6",
      text: info.tvInfo.quality,
    },
    {
      condition: info.tvInfo?.sub,
      icon: faClosedCaptioning,
      bgColor: "#B0E3AF",
      text: info.tvInfo.sub,
    },
    {
      condition: info.tvInfo?.dub,
      icon: faMicrophone,
      bgColor: "#B9E7FF",
      text: info.tvInfo.dub,
    },
  ];

  return (
    <>
      <div className="relative grid grid-cols-[minmax(0,75%),minmax(0,25%)] h-fit w-full overflow-hidden text-white mt-[64px] max-[1200px]:flex max-[1200px]:flex-col max-md:mt-[50px]">
        <img
          src={poster || "/404.png"}
          alt={`${title} Poster`}
          className="absolute inset-0 object-cover w-full h-full filter grayscale blur-lg z-[-900]"
        />
        <div className="flex items-start z-10 px-14 py-[70px] bg-[#141622]/85 backdrop-blur-md gap-x-8 max-[1024px]:px-6 max-[1024px]:py-10 max-[1024px]:gap-x-4 max-[575px]:flex-col max-[575px]:items-center max-[575px]:justify-center">
          <div className="relative w-[195px] h-[285px] max-[575px]:w-[150px] max-[575px]:h-[220px] flex-shrink-0 rounded-xl overflow-hidden shadow-2xl border border-white/10">
            <img
              src={poster || "/404.png"}
              alt={`${title} Poster`}
              className="w-full h-full object-cover object-center flex-shrink-0"
            />
            {animeInfo.adultContent && (
              <div className="text-white px-2 rounded-md bg-[#FF5700] absolute top-2 left-2 flex items-center justify-center text-[14px] font-bold">
                18+
              </div>
            )}
          </div>
          <div className="flex flex-col ml-4 gap-y-5 max-[575px]:items-center max-[575px]:justify-center max-[575px]:mt-6 max-[1200px]:ml-0">
            <ul className="flex gap-x-2 items-center w-fit max-[1200px]:hidden">
              {[
                ["Home", "home"],
                [info.tvInfo?.showType, info.tvInfo?.showType],
              ].map(([text, link], index) => (
                <li key={index} className="flex gap-x-3 items-center">
                  <Link
                    to={`/${link}`}
                    className="text-white hover:text-[#ffe0a6] text-[15px] font-semibold"
                  >
                    {text}
                  </Link>
                  <div className="dot mt-[1px] bg-white"></div>
                </li>
              ))}
              <li className="font-light text-[15px] text-gray-300 line-clamp-1 max-[575px]:leading-5">
                {language === "EN" ? title : japanese_title}
              </li>
            </ul>
            <h1 className="text-4xl font-semibold max-[1200px]:text-3xl max-[575px]:text-2xl max-[575px]:text-center  max-[575px]:leading-7">
              {language === "EN" ? title : japanese_title}
            </h1>
            <div className="flex flex-wrap w-fit gap-x-[2px] mt-3 max-[575px]:mx-auto max-[575px]:mt-0 gap-y-[3px] max-[320px]:justify-center">
              {tags.map(
                ({ condition, icon, bgColor, text }, index) =>
                  condition && (
                    <Tag
                      key={index}
                      index={index}
                      bgColor={bgColor}
                      icon={icon}
                      text={text}
                    />
                  ),
              )}
              <div className="flex w-fit items-center ml-1">
                {[info.tvInfo?.showType, info.tvInfo?.duration].map(
                  (item, index) =>
                    item && (
                      <div
                        key={index}
                        className="px-1 h-fit flex items-center gap-x-2 w-fit"
                      >
                        <div className="dot mt-[2px]"></div>
                        <p className="text-[14px]">{item}</p>
                      </div>
                    ),
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-5">
              {animeInfo?.animeInfo?.Status?.toLowerCase() !== "not-yet-aired" ? (
                <Link
                  to={`/watch/${animeInfo.id}`}
                  className="flex gap-x-2 px-6 py-2 bg-[#ffe0a6] w-fit text-black items-center rounded-3xl"
                >
                  <FontAwesomeIcon
                    icon={faPlay}
                    className="text-[14px] mt-[1px]"
                  />
                  <p className="text-lg font-medium">Watch Now</p>
                </Link>
              ) : (
                <div className="flex gap-x-2 px-6 py-2 bg-[#ffe0a6] w-fit text-black items-center rounded-3xl">
                  <p className="text-lg font-medium">Not released</p>
                </div>
              )}
              <WatchlistButton anime={animeInfo} />
              {episodes.length > 0 && (
                <button
                  type="button"
                  disabled={creatingW2G}
                  onClick={async () => {
                    if (!user) {
                      openAuthModal("login");
                      return;
                    }
                    setCreatingW2G(true);
                    try {
                      const firstEp = episodes[0];
                      const epId =
                        firstEp.episode_embed_id ||
                        firstEp.id?.match(/ep=(\d+)/)?.[1] ||
                        "";
                      const room = await createW2GRoom({
                        animeId: animeInfo.data_id,
                        slugId: animeInfo.id,
                        title: animeInfo.title,
                        japanese_title: animeInfo.japanese_title,
                        poster: animeInfo.poster,
                        score: info?.["MAL Score"] || "",
                        showType: info?.tvInfo?.showType || "TV",
                        duration: info?.Duration || "24 min",
                        totalEpisodes: episodes.length,
                        episodeId: epId,
                        episodeNum: firstEp.episode_no || 1,
                        serverType: info?.tvInfo?.sub ? "sub" : "dub",
                        hostName: user.username,
                      });
                      if (room?.roomId) {
                        navigate(`/watch2gether/${room.roomId}`);
                      }
                    } finally {
                      setCreatingW2G(false);
                    }
                  }}
                  className="flex items-center gap-x-2 px-5 py-2.5 rounded-3xl font-semibold text-sm bg-white/10 hover:bg-white/20 border border-white/10 text-white transition"
                >
                  <FontAwesomeIcon icon={faUsers} className="text-[#ffe0a6]" />
                  <span>{creatingW2G ? "Starting..." : "Watch Together"}</span>
                </button>
              )}
            </div>
            {countdownText && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ffdd95]/15 border border-[#ffdd95]/35 text-xs font-semibold text-[#ffdd95] w-fit">
                <span>⏳ Next Episode in</span>
                <span className="font-bold tabular-nums">{countdownText}</span>
              </div>
            )}
            <QuickRating animeId={animeInfo.data_id} />
            {info?.Overview && (
              <div className="text-[14px] mt-2 max-[575px]:hidden">
                {info.Overview.length > 270 ? (
                  <>
                    {isFull
                      ? info.Overview
                      : `${info.Overview.slice(0, 270)}...`}
                    <span
                      className="text-[13px] font-bold hover:cursor-pointer"
                      onClick={() => setIsFull(!isFull)}
                    >
                      {isFull ? "- Less" : "+ More"}
                    </span>
                  </>
                ) : (
                  info.Overview
                )}
              </div>
            )}
            <ShareBar
              title={animeInfo.title}
              useCurrentUrl
              className="!mt-2 !mx-0"
            />
            <p className="text-[14px] max-[575px]:hidden">
              {`${website_name} is the best site to watch `}
              <span className="font-bold">{title}</span>
              {` SUB online, or you can even watch `}
              <span className="font-bold">{title}</span>
              {` DUB in HD quality.`}
            </p>
            <div className="flex gap-x-4 items-center mt-4 max-[575px]:w-full max-[575px]:justify-center max-[320px]:hidden">
              <img
                src="https://res.cloudinary.com/dvsposgjc/image/upload/v1772963324/luffy-gear-5_bq6nee.gif"
                alt="Share Anime"
                className="w-[60px] h-[60px] object-contain rounded-full bg-[#252434] max-[1024px]:w-[40px] max-[1024px]:h-[40px]"
              />
              <div className="flex flex-col w-fit">
                <p className="text-[15px] font-bold text-[#ffe0a6]">
                  Share Anime
                </p>
                <p className="text-[16px] text-white">to your friends</p>
              </div>
            </div>
          </div>
        </div>
        <div className="bg-[#4c4b57c3] flex items-center px-8 max-[1200px]:py-10 max-[1200px]:bg-[#363544e0] max-[575px]:p-4">
          <div className="w-full flex flex-col h-fit gap-y-3">
            {info?.Overview && (
              <div className="custom-xl:hidden max-h-[150px] overflow-hidden">
                <p className="text-[13px] font-bold">Overview:</p>
                <div className="max-h-[110px] mt-2 overflow-y-scroll">
                  <p className="text-[14px] font-light">{info.Overview}</p>
                </div>
              </div>
            )}
            {[
              { label: "Japanese", value: info?.Japanese },
              { label: "Synonyms", value: info?.Synonyms },
              { label: "Aired", value: info?.Aired },
              { label: "Premiered", value: info?.Premiered },
              { label: "Duration", value: info?.Duration },
              { label: "Status", value: info?.Status },
              { label: "MAL Score", value: info?.["MAL Score"] },
            ].map(({ label, value }, index) => (
              <InfoItem
                key={index}
                label={label}
                value={value}
                isProducer={false}
              />
            ))}
            {info?.Genres && (
              <div className="flex gap-x-2 py-2 custom-xl:border-t custom-xl:border-b custom-xl:border-white/20 max-[1200px]:border-none">
                <p>Genres:</p>
                <div className="flex flex-wrap gap-2">
                  {info.Genres.map((genre, index) => (
                    <Link
                      to={`/genre/${genre.split(" ").join("-")}`}
                      key={index}
                      className="text-[14px] font-semibold px-2 py-[1px] border border-gray-400 rounded-2xl hover:text-[#ffe0a6]"
                    >
                      {genre}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {[
              { label: "Studios", value: info?.Studios },
              { label: "Producers", value: info?.Producers },
            ].map(({ label, value }, index) => (
              <InfoItem key={index} label={label} value={value} />
            ))}
            <p className="text-[14px] mt-4 custom-xl:hidden">
              {`${website_name} is the best site to watch `}
              <span className="font-bold">{title}</span>
              {` SUB online, or you can even watch `}
              <span className="font-bold">{title}</span>
              {` DUB in HD quality.`}
            </p>
          </div>
        </div>
      </div>
      <div className="w-full px-4 grid grid-cols-[minmax(0,75%),minmax(0,25%)] gap-x-6 max-[1200px]:flex flex-col">
        <div>
          {seasons?.length > 0 && (
            <div className="flex flex-col gap-y-7 mt-8">
              <h1 className="w-fit text-2xl text-[#ffe0a6] max-[478px]:text-[18px] font-bold">
                More Seasons
              </h1>
              <div className="flex flex-wrap gap-4 max-[575px]:grid max-[575px]:grid-cols-3 max-[575px]:gap-3 max-[480px]:grid-cols-2">
                {seasons.map((season, index) => (
                  <Link
                    to={`/detail/${season.id}`}
                    key={index}
                    className={`relative w-[20%] h-[60px] rounded-lg overflow-hidden cursor-pointer group ${
                      currentId === String(season.id)
                        ? "border border-[#ffe0a6]"
                        : ""
                    } max-[1200px]:w-[140px] max-[575px]:w-full`}
                  >
                    <p
                      className={`text-[13px] text-center font-bold absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full px-2 z-30 line-clamp-2 group-hover:text-[#ffe0a6] ${
                        currentId === String(season.id)
                          ? "text-[#ffe0a6]"
                          : "text-white"
                      }`}
                    >
                      {season.season}
                    </p>
                    <div className="absolute inset-0 z-10 bg-[url('https://i.postimg.cc/pVGY6RXd/thumb.png')] bg-repeat"></div>
                    <img
                      src={season.season_poster}
                      alt=""
                      className="w-full h-full object-cover blur-[3px] opacity-50"
                    />
                  </Link>
                ))}
              </div>
            </div>
          )}
          {episodes.length > 0 && (
            <div className="mt-8 bg-[#141622] border border-white/10 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-xl font-bold text-[#ffe0a6]">
                  Episodes ({episodes.length})
                </h2>
                {episodes.length > 50 && (
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(
                      { length: Math.ceil(episodes.length / 50) },
                      (_, rIdx) => {
                        const start = rIdx * 50 + 1;
                        const end = Math.min((rIdx + 1) * 50, episodes.length);
                        return (
                          <button
                            key={rIdx}
                            type="button"
                            onClick={() => setEpRangeIdx(rIdx)}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                              epRangeIdx === rIdx
                                ? "bg-[#ffe0a6] text-black"
                                : "bg-[#2B2A3C] text-gray-300 hover:bg-[#373646]"
                            }`}
                          >
                            {start}–{end}
                          </button>
                        );
                      }
                    )}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-10 gap-2 max-[1024px]:grid-cols-6 max-[600px]:grid-cols-4">
                {episodes
                  .slice(epRangeIdx * 50, (epRangeIdx + 1) * 50)
                  .map((ep) => {
                    const epEmbedId =
                      ep.episode_embed_id ||
                      ep.id?.match(/ep=(\d+)/)?.[1] ||
                      "";
                    return (
                      <Link
                        key={ep.id}
                        to={`/watch/${animeInfo.id}?ep=${epEmbedId}`}
                        title={ep.title}
                        className="bg-[#2B2A3C] hover:bg-[#ffe0a6] hover:text-black text-white text-xs font-bold py-2 rounded-lg text-center transition"
                      >
                        EP {ep.episode_no}
                      </Link>
                    );
                  })}
              </div>
            </div>
          )}
          {animeInfo?.charactersVoiceActors.length > 0 && (
            <Voiceactor animeInfo={animeInfo} />
          )}
          <NativeBannerAd className="mt-6" />
          {animeInfo.recommended_data.length > 0 && (
            <CategoryCard
              label="Recommended for you"
              data={animeInfo.recommended_data}
              limit={animeInfo.recommended_data.length}
              showViewMore={false}
              className={"mt-8"}
            />
          )}
          {homeInfo?.trending?.length > 0 && (
            <CategoryCard
              label="Trending Right Now"
              data={homeInfo.trending}
              path="most-popular"
              limit={12}
              className={"mt-10"}
            />
          )}
        </div>
        <div>
          {animeInfo.related_data.length > 0 && (
            <Sidecard
              label="Related Anime"
              data={animeInfo.related_data}
              className="mt-8"
            />
          )}
          {homeInfo && homeInfo.most_popular && (
            <Sidecard
              label="Most Popular"
              data={homeInfo.most_popular.slice(0, 10)}
              className="mt-[40px]"
              limit={10}
            />
          )}
          {homeInfo?.genres?.length > 0 && (
            <div className="mt-10">
              <Genre data={homeInfo.genres} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default AnimeInfo;
