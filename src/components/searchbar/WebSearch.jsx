import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Suggestion from "../suggestion/Suggestion";
import QuickSearchPanel, { saveRecentSearch } from "./QuickSearchPanel";
import useSearch from "@/src/hooks/useSearch";
import { useNavigate } from "react-router-dom";

function WebSearch() {
    const navigate = useNavigate();
    const {
        setIsSearchVisible,
        searchValue,
        setSearchValue,
        isFocused,
        setIsFocused,
        debouncedValue,
        suggestionRefs,
        addSuggestionRef,
    } = useSearch();

    const runSearch = (overrideKeyword) => {
        const q = (overrideKeyword ?? searchValue).trim();
        if (q) {
            saveRecentSearch(q);
            setSearchValue(q);
            setIsFocused(false);
            navigate(`/search?keyword=${encodeURIComponent(q)}`);
        }
    };

    return (
        <div className="relative flex items-center w-full max-w-[440px] max-[600px]:w-fit">
            {/* Desktop / tablet search field */}
            <div className="hidden custom-md:flex items-center gap-2.5 h-10 w-full rounded-full bg-white/[0.06] border border-white/10 px-4 transition-all duration-200 hover:bg-white/[0.09] focus-within:border-[#ffe0a6]/60 focus-within:bg-white/[0.08] focus-within:shadow-[0_0_0_3px_rgba(255,224,166,0.12)]">
                <button
                    type="button"
                    aria-label="Search"
                    onClick={runSearch}
                    className="text-sm text-gray-400 hover:text-[#ffe0a6] transition"
                >
                    <FontAwesomeIcon icon={faMagnifyingGlass} />
                </button>
                <input
                    type="text"
                    className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder-gray-400 focus:outline-none"
                    placeholder="Search anime..."
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => {
                        setTimeout(() => {
                            const isInsideSuggestionBox = suggestionRefs.current.some(
                                (ref) => ref && ref.contains(document.activeElement),
                            );
                            if (!isInsideSuggestionBox) {
                                setIsFocused(false);
                            }
                        }, 100);
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            runSearch();
                        }
                    }}
                />
            </div>

            {/* Mobile search toggle */}
            <button
                type="button"
                aria-label="Toggle search"
                onClick={() => setIsSearchVisible((prev) => !prev)}
                className="custom-md:hidden w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white hover:bg-white/15 hover:text-[#ffe0a6] transition"
            >
                <FontAwesomeIcon icon={faMagnifyingGlass} className="text-base" />
            </button>

            {isFocused && (
                <div
                    ref={addSuggestionRef}
                    className="absolute z-[100000] top-full mt-2 w-full overflow-hidden rounded-xl border border-white/10 max-[600px]:right-0"
                >
                    {searchValue.trim() ? (
                        <Suggestion keyword={debouncedValue} className="w-full" />
                    ) : (
                        <QuickSearchPanel onSelectKeyword={(kw) => runSearch(kw)} />
                    )}
                </div>
            )}
        </div>
    );
}

export default WebSearch;
