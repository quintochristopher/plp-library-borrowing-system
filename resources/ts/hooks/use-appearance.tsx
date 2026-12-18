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

export const borrowerAccentColors = {
    light: [
        accentColors[0],
        accentColors[1],
        { value: 'teal', label: 'Teal', swatch: '#0f6864' },
        { value: 'ocean-blue', label: 'Ocean Blue', swatch: '#1957a6' },
        { value: 'indigo', label: 'Indigo', swatch: '#4436a4' },
        { value: 'plum', label: 'Plum', swatch: '#742d7c' },
        { value: 'rose', label: 'Rose', swatch: '#a42358' },
        { value: 'amber', label: 'Amber', swatch: '#83530b' },
    ],
    dark: [
        { ...accentColors[0], swatch: '#65b878' },
        { ...accentColors[2], swatch: '#52d4a5' },
        { value: 'cyan', label: 'Cyan', swatch: '#67e8f9' },
        { value: 'sky-blue', label: 'Sky Blue', swatch: '#7dd3fc' },
        { value: 'lavender', label: 'Lavender', swatch: '#c4b5fd' },
        { value: 'coral', label: 'Coral', swatch: '#ff9b87' },
        { value: 'gold', label: 'Gold', swatch: '#fcd34d' },
    ],
} as const;

type BorrowerAccent =
    (typeof borrowerAccentColors)[ResolvedAppearance][number]['value'];

type AppearancePreferences = {
    accentColor: (typeof accentColors)[number]['value'];
    borrowerAccents: Record<ResolvedAppearance, BorrowerAccent>;
    textSize: 'standard' | 'large';
    tableSpacing: 'comfortable' | 'compact';
};

const defaultPreferences: AppearancePreferences = {
    accentColor: 'plbs',
    borrowerAccents: { light: 'plbs', dark: 'plbs' },
    textSize: 'standard',
    tableSpacing: 'comfortable',
};
const preferencesKey = 'plbs-appearance-preferences';
let preferences = defaultPreferences;

const listeners = new Set<() => void>();
let currentAppearance: Appearance = 'system';
let useBorrowerAccents = false;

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

const getResolvedAppearance = (): ResolvedAppearance =>
    isDarkMode(currentAppearance) ? 'dark' : 'light';

const applyTheme = (appearance: Appearance): void => {
    if (typeof document === 'undefined') {
        return;
    }

    const isDark = isDarkMode(appearance);

    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    applyPreferences();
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

const handleSystemThemeChange = (): void => {
    applyTheme(currentAppearance);
    notify();
};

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
            borrowerAccents: {
                light: readBorrowerAccent(
                    'light',
                    stored?.borrowerAccents?.light ?? accent?.value,
                ),
                dark: readBorrowerAccent(
                    'dark',
                    stored?.borrowerAccents?.dark ?? accent?.value,
                ),
            },
            textSize: stored?.textSize === 'large' ? 'large' : 'standard',
            tableSpacing:
                stored?.tableSpacing === 'compact' ? 'compact' : 'comfortable',
        };
    } catch {
        return defaultPreferences;
    }
}

function readBorrowerAccent(
    mode: ResolvedAppearance,
    value: unknown,
): BorrowerAccent {
    return (
        borrowerAccentColors[mode].find((accent) => accent.value === value)
            ?.value ?? 'plbs'
    );
}

function applyPreferences(): void {
    const { dataset } = document.documentElement;
    dataset.accentColor = useBorrowerAccents
        ? preferences.borrowerAccents[getResolvedAppearance()]
        : preferences.accentColor;
    dataset.textSize = preferences.textSize;
    dataset.tableSpacing = preferences.tableSpacing;
}

export function setBorrowerAccentScope(enabled: boolean): void {
    useBorrowerAccents = enabled;
    applyPreferences();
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

    const updateBorrowerAccent = (
        mode: ResolvedAppearance,
        value: BorrowerAccent,
    ) => {
        updatePreference('borrowerAccents', {
            ...preferences.borrowerAccents,
            [mode]: readBorrowerAccent(mode, value),
        });
    };

    return { ...current, updatePreference, updateBorrowerAccent };
}

export function initializeTheme(): void {
    if (typeof window === 'undefined') {
        return;
    }

    preferences = readPreferences();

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

    const resolvedAppearance = useSyncExternalStore(
        subscribe,
        getResolvedAppearance,
        () => 'light' as const,
    );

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
