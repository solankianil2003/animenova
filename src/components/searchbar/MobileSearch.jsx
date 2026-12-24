import Suggestion from '../suggestion/Suggestion';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import useSearch from '@/src/hooks/useSearch';
import { useNavigate } from 'react-router-dom';

function MobileSearch() {
    const navigate = useNavigate();
    const {
        isSearchVisible,
        searchValue,
        setSearchValue,
        isFocused,
        setIsFocused,
        debouncedValue,
        suggestionRefs,
        addSuggestionRef,
    } = useSearch();
    const handleSearchClick = () => {
        if (searchValue.trim()) {
            navigate(`/search?keyword=${encodeURIComponent(searchValue)}`);
        }
    };
    return (
        <>
            {isSearchVisible && (
                <div className="flex w-full mt-2 relative custom-md:hidden">
                    <div className="flex items-center gap-2.5 h-10 w-full rounded-full bg-white/[0.06] border border-white/10 px-4 transition-all duration-200 focus-within:border-[#ffe0a6]/60 focus-within:bg-white/[0.08]">
                        <button
                            type="button"
                            aria-label="Search"
                            onClick={handleSearchClick}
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
                                    handleSearchClick();
                                }
                            }}
                        />
                    </div>
                    {searchValue.trim() && isFocused && (
                        <div
                            ref={addSuggestionRef}
                            className="absolute z-[100000] top-full mt-2 w-full overflow-hidden rounded-xl border border-white/10"
                        >
                            <Suggestion keyword={debouncedValue} className="w-full" />
                        </div>
                    )}
                </div>
            )}
        </>
    );
}

export default MobileSearch;
