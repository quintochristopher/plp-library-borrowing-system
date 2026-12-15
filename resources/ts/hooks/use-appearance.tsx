import { useSyncExternalStore } from 'react';

export type ResolvedAppearance = 'light' | 'dark';
export type Appearance = ResolvedAppearance | 'system';

export type UseAppearanceReturn = {
    readonly appearance: Appearance;
    readonly resolvedAppearance: ResolvedAppearance;
    readonly updateAppearance: (mode: Appearance) => void;
};

export const accentColors = [
    { value: 'plbs', label: 'PLBS Green', swatch: '#21652e' },
    { value: 'forest', label: 'Forest', swatch: '#174b32' },
    { value: 'emerald', label: 'Emerald', swatch: '#087551' },
] as const;

type AppearancePreferences = {
    accentColor: (typeof accentColors)[number]['value'];
    textSize: 'standard' | 'large';
    tableSpacing: 'comfortable' | 'compact';
};

const defaultPreferences: AppearancePreferences = {
    accentColor: 'plbs',
    textSize: 'standard',
    tableSpacing: 'comfortable',
};
const preferencesKey = 'plbs-appearance-preferences';
let preferences = defaultPreferences;

const listeners = new Set<() => void>();
let currentAppearance: Appearance = 'system';

const prefersDark = (): boolean => {
    if (typeof window === 'undefined') {
        return false;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const setCookie = (name: string, value: string, days = 365): void => {
    if (typeof document === 'undefined') {
        return;
    }

    const maxAge = days * 24 * 60 * 60;
    document.cookie = `${name}=${value};path=/;max-age=${maxAge};SameSite=Lax`;
};

const getStoredAppearance = (): Appearance => {
    if (typeof window === 'undefined') {
        return 'system';
    }

    return (localStorage.getItem('appearance') as Appearance) || 'system';
};

const isDarkMode = (appearance: Appearance): boolean => {
    return appearance === 'dark' || (appearance === 'system' && prefersDark());
};

const applyTheme = (appearance: Appearance): void => {
    if (typeof document === 'undefined') {
        return;
    }

    const isDark = isDarkMode(appearance);

    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
};

const subscribe = (callback: () => void) => {
    listeners.add(callback);

    return () => listeners.delete(callback);
};

const notify = (): void => listeners.forEach((listener) => listener());

const mediaQuery = (): MediaQueryList | null => {
    if (typeof window === 'undefined') {
        return null;
    }

    return window.matchMedia('(prefers-color-scheme: dark)');
};

const handleSystemThemeChange = (): void => applyTheme(currentAppearance);

function readPreferences(): AppearancePreferences {
    try {
        const stored = JSON.parse(
            localStorage.getItem(preferencesKey) ?? 'null',
        );
        const accent = accentColors.find(
            ({ value }) => value === stored?.accentColor,
        );

        return {
            accentColor: accent?.value ?? defaultPreferences.accentColor,
            textSize: stored?.textSize === 'large' ? 'large' : 'standard',
            tableSpacing:
                stored?.tableSpacing === 'compact' ? 'compact' : 'comfortable',
        };
    } catch {
        return defaultPreferences;
    }
}

function applyPreferences(): void {
    const { dataset } = document.documentElement;
    dataset.accentColor = preferences.accentColor;
    dataset.textSize = preferences.textSize;
    dataset.tableSpacing = preferences.tableSpacing;
}

function updatePreference<Key extends keyof AppearancePreferences>(
    key: Key,
    value: AppearancePreferences[Key],
): void {
    preferences = { ...preferences, [key]: value };
    applyPreferences();
    try {
        localStorage.setItem(preferencesKey, JSON.stringify(preferences));
    } catch {
        // The current page can still use the preferences when storage is blocked.
    }
    notify();
}

export function useAppearancePreferences() {
    const current = useSyncExternalStore(
        subscribe,
        () => preferences,
        () => defaultPreferences,
    );

    return { ...current, updatePreference };
}

export function initializeTheme(): void {
    if (typeof window === 'undefined') {
        return;
    }

    preferences = readPreferences();
    applyPreferences();

    if (!localStorage.getItem('appearance')) {
        localStorage.setItem('appearance', 'system');
        setCookie('appearance', 'system');
    }

    currentAppearance = getStoredAppearance();
    applyTheme(currentAppearance);

    // Set up system theme change listener
    mediaQuery()?.addEventListener('change', handleSystemThemeChange);
}

export function useAppearance(): UseAppearanceReturn {
    const appearance: Appearance = useSyncExternalStore(
        subscribe,
        () => currentAppearance,
        () => 'system',
    );

    const resolvedAppearance: ResolvedAppearance = isDarkMode(appearance)
        ? 'dark'
        : 'light';

    const updateAppearance = (mode: Appearance): void => {
        currentAppearance = mode;

        // Store in localStorage for client-side persistence...
        localStorage.setItem('appearance', mode);

        // Store in cookie for SSR...
        setCookie('appearance', mode);

        applyTheme(mode);
        notify();
    };

    return { appearance, resolvedAppearance, updateAppearance } as const;
}
