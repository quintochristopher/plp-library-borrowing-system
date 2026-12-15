import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const searchDebounceMs = 300;

export function useDebouncedPageSearch(
    url: string,
    appliedSearch: string,
    filters: Record<string, string>,
) {
    const [draft, setDraft] = useState({ value: appliedSearch, appliedSearch });
    const search =
        draft.appliedSearch === appliedSearch ? draft.value : appliedSearch;
    if (draft.appliedSearch !== appliedSearch) {
        setDraft({
            value:
                draft.value.trim() === appliedSearch
                    ? draft.value
                    : appliedSearch,
            appliedSearch,
        });
    }
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const cancelVisit = useRef<(() => void) | undefined>(undefined);

    useEffect(() => {
        const stopListening = router.on('before', ({ detail: { visit } }) => {
            if (!visit.prefetch) clearTimeout(timer.current);
        });
        const cancelPendingSearch = () => clearTimeout(timer.current);
        window.addEventListener('popstate', cancelPendingSearch);

        return () => {
            stopListening();
            window.removeEventListener('popstate', cancelPendingSearch);
            clearTimeout(timer.current);
            cancelVisit.current?.();
        };
    }, []);

    function changeSearch(value: string) {
        setDraft({ value, appliedSearch });
        clearTimeout(timer.current);
        cancelVisit.current?.();

        const term = value.trim();
        timer.current = setTimeout(
            () => {
                router.get(
                    url,
                    { ...filters, ...(term ? { search: term } : {}) },
                    {
                        preserveScroll: true,
                        preserveState: true,
                        replace: true,
                        onCancelToken: (token) => {
                            cancelVisit.current = token.cancel;
                        },
                        onFinish: () => {
                            cancelVisit.current = undefined;
                        },
                    },
                );
            },
            term ? searchDebounceMs : 0,
        );
    }

    return { search, changeSearch };
}
