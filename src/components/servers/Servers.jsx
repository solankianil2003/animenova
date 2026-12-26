/* eslint-disable react/prop-types */
import {
  faClosedCaptioning,
  faFile,
  faLanguage,
  faMicrophone,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import BouncingLoader from "../ui/bouncingloader/Bouncingloader";
import website_name from "@/src/config/website";
import { useAuth } from "@/src/context/AuthContext";
import "./Servers.css";
import { useEffect } from "react";

function formatServerLabel(serverName = "") {
  const clean = String(serverName).trim().replace(/-/g, " ");
  if (!clean) return website_name;
  return `${website_name} ${clean}`;
}

function Servers({
  servers,
  activeEpisodeNum,
  activeServerId,
  setActiveServerId,
  serverLoading,
  setActiveServerType,
  setActiveServerName,
}) {
  const { user } = useAuth();
  const subServers =
    servers?.filter((server) => server.type === "sub") || [];
  const dubServers =
    servers?.filter((server) => server.type === "dub") || [];
  const hindiServers =
    servers?.filter((server) => server.type === "hindi") || [];
  const rawServers =
    servers?.filter((server) => server.type === "raw") || [];

  useEffect(() => {
    if (!servers || servers.length === 0) return;
    const autoPref = user?.settings?.autoSelectLang;
    const preferredType =
      autoPref === "Only Dub"
        ? "dub"
        : autoPref === "Only Sub"
        ? "sub"
        : null;

    if (preferredType) {
      const prefMatch = servers.find((s) => s.type === preferredType);
      if (prefMatch) {
        setActiveServerId(prefMatch.data_id);
        setActiveServerType(prefMatch.type);
        setActiveServerName(prefMatch.serverName);
        return;
      }
    }

    const savedServerName = localStorage.getItem("server_name");
    if (savedServerName) {
      const matchingServer = servers.find(
        (server) => server.serverName === savedServerName
      );

      if (matchingServer) {
        setActiveServerId(matchingServer.data_id);
        setActiveServerType(matchingServer.type);
      } else {
        setActiveServerId(servers[0].data_id);
        setActiveServerType(servers[0].type);
      }
    } else {
      setActiveServerId(servers[0].data_id);
      setActiveServerType(servers[0].type);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servers, user?.settings?.autoSelectLang]);

  const handleServerSelect = (server) => {
    setActiveServerId(server.data_id);
    setActiveServerType(server.type);
    setActiveServerName(server.serverName);
    localStorage.setItem("server_name", server.serverName);
    localStorage.setItem("server_type", server.type);
  };

  const renderServerRow = (label, icon, list) => {
    if (!list.length) return null;
    return (
      <div className="flex items-center flex-wrap gap-3 py-2.5 px-4 border-b border-white/5 last:border-b-0">
        <div className="flex items-center gap-x-2 min-w-[72px]">
          <FontAwesomeIcon icon={icon} className="text-[#ffe0a6] text-[13px]" />
          <p className="font-bold text-[12px] uppercase tracking-wider text-gray-300">
            {label}:
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {list.map((item, index) => {
            const isActive = activeServerId === item?.data_id;
            return (
              <button
                type="button"
                key={index}
                onClick={() => handleServerSelect(item)}
                className={`px-4 py-1.5 rounded-lg text-[12px] font-semibold transition border ${
                  isActive
                    ? "bg-[#ffe0a6] text-black border-[#ffe0a6]"
                    : "bg-white/5 text-gray-200 border-white/10 hover:bg-white/10 hover:text-white"
                }`}
              >
                {formatServerLabel(item.serverName)}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full">
      {serverLoading ? (
        <div className="w-full min-h-[96px] rounded-xl bg-[#14141f] border border-white/10 flex justify-center items-center">
          <BouncingLoader />
        </div>
      ) : servers ? (
        <div className="w-full rounded-xl bg-[#14141f] border border-white/10 grid grid-cols-[minmax(0,30%),minmax(0,70%)] overflow-hidden max-[768px]:grid-cols-1">
          <div className="bg-[#1b1b29] px-5 py-4 flex flex-col justify-center items-center text-center gap-y-1 border-r border-white/10 max-[768px]:border-r-0 max-[768px]:border-b">
            <p className="text-[13px] text-gray-300 font-medium">
              You are watching{" "}
              <span className="font-bold text-[#ffe0a6]">
                Episode {activeEpisodeNum}
              </span>
            </p>
            <p className="text-[12px] text-gray-400 leading-relaxed">
              If the current server doesn&apos;t work, please try other servers
              beside.
            </p>
          </div>
          <div className="flex flex-col justify-center">
            {renderServerRow("RAW", faFile, rawServers)}
            {renderServerRow("SUB", faClosedCaptioning, subServers)}
            {renderServerRow("DUB", faMicrophone, dubServers)}
            {renderServerRow("HINDI", faLanguage, hindiServers)}
          </div>
        </div>
      ) : (
        <div className="w-full min-h-[84px] rounded-xl bg-[#14141f] border border-white/10 flex justify-center items-center">
          <p className="text-center font-semibold text-gray-400 text-[13px]">
            Could not load servers. Try reloading or select another episode.
          </p>
        </div>
      )}
    </div>
  );
}

export default Servers;
