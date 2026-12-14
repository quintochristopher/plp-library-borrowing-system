import type { SVGProps } from 'react';

type LogoProps = SVGProps<SVGSVGElement>;

export function ReactLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <circle cx="12" cy="12" r="2.1" fill="#087EA4" />
            <ellipse
                cx="12"
                cy="12"
                rx="9.5"
                ry="3.8"
                stroke="#087EA4"
                strokeWidth="1.5"
            />
            <ellipse
                cx="12"
                cy="12"
                rx="9.5"
                ry="3.8"
                transform="rotate(60 12 12)"
                stroke="#087EA4"
                strokeWidth="1.5"
            />
            <ellipse
                cx="12"
                cy="12"
                rx="9.5"
                ry="3.8"
                transform="rotate(120 12 12)"
                stroke="#087EA4"
                strokeWidth="1.5"
            />
        </svg>
    );
}

export function TypeScriptLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <rect width="20" height="20" x="2" y="2" rx="3.5" fill="#3178C6" />
            <path
                d="M7 10.75h5.2v1.45H10.4V18H8.75v-5.8H7v-1.45Zm6.45 5.42c.5.32 1.15.53 1.85.53.78 0 1.24-.32 1.24-.81 0-.47-.35-.73-1.26-1.06-1.25-.44-2.06-1.07-2.06-2.2 0-1.28 1.05-2.18 2.66-2.18.82 0 1.48.18 1.93.44l-.45 1.38c-.35-.2-.9-.4-1.5-.4-.72 0-1.08.33-1.08.72 0 .45.41.68 1.38 1.04 1.3.48 1.94 1.13 1.94 2.24 0 1.29-.97 2.28-2.83 2.28-.89 0-1.72-.23-2.22-.54l.4-1.44Z"
                fill="#FFFFFF"
            />
        </svg>
    );
}

export function InertiaLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <path
                d="M4.5 6.5h4.2l5.3 5.5-5.3 5.5H4.5L9.8 12 4.5 6.5Zm7.2 0h4.2l5.3 5.5-5.3 5.5h-4.2L17 12l-5.3-5.5Z"
                fill="#7C3AED"
            />
        </svg>
    );
}

export function ViteLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <path
                d="M20.6 5.2 12.5 19.7a.55.55 0 0 1-.96 0L3.4 5.2a.55.55 0 0 1 .57-.81l8.03 1.43 8.03-1.43a.55.55 0 0 1 .57.81Z"
                fill="#646CFF"
            />
            <path
                d="M15.4 3.4 9.9 4.5l-.55 5.4 2.4-.55-.65 3.35 1.85-.4-.7 3.7 4.7-7.75-2.55.55 1-5.4Z"
                fill="#FFCA28"
            />
        </svg>
    );
}

export function LaravelLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <path
                d="M4.2 6.4 7.8 4.5l3.6 1.9v5.9l4.2-2.2 3.6 1.9v4.1l-7.8 4.1-7.2-3.8V6.4Zm3.6 1.9v6.2l3.6 1.9v-4.1l-3.6-1.9V8.3Zm7.8 4-3.2 1.7 3.2 1.7 3.2-1.7-3.2-1.7Z"
                stroke="#FF2D20"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function PhpLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <ellipse cx="12" cy="12" rx="10" ry="6.2" fill="#777BB4" />
            <text
                x="12"
                y="14.5"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="7.4"
                fontWeight="700"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
                php
            </text>
        </svg>
    );
}

export function PostgresLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <path
                d="M16.9 5.3c-1.3-.9-3-.9-4.1-.3-.8-.5-2.2-.8-3.6-.3-2.4.8-3.9 3.3-3.4 6.4.4 2.6 1.8 4.6 3.5 5.1.8.2 1.6.1 2.2-.2v3.2c0 .9.7 1.6 1.6 1.6 1 0 1.7-.7 1.7-1.7v-3.5c1.8-.8 3.2-2.7 3.6-5.2.3-2.2-.3-4.2-1.5-5.1Z"
                stroke="#336791"
                strokeWidth="1.6"
                strokeLinejoin="round"
            />
            <circle cx="9.6" cy="9.7" r="1" fill="#336791" />
            <path
                d="M13.3 12.2v5.4"
                stroke="#336791"
                strokeWidth="1.5"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function SqliteLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <rect
                x="3.5"
                y="3.5"
                width="17"
                height="17"
                rx="3.5"
                fill="#0F80CC"
                fillOpacity="0.14"
                stroke="#0F80CC"
                strokeWidth="1.5"
            />
            <path
                d="M15.8 6.8c-3.8 1.5-6.1 4.9-6.6 10.4 1.2-3.4 3.2-5.7 6.6-7.2-.9 1.6-2.4 3.4-4.7 4.7"
                stroke="#0F80CC"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function TailwindLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <path
                d="M12 6.5c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.3.74 1.91 1.35C13.4 11.35 14.54 12.5 17 12.5c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.3-.74-1.91-1.35C15.6 7.65 14.46 6.5 12 6.5ZM7 12.5c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.3.74 1.91 1.35C8.4 17.35 9.54 18.5 12 18.5c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.3-.74-1.91-1.35C10.6 13.65 9.46 12.5 7 12.5Z"
                fill="#06B6D4"
            />
        </svg>
    );
}

export function RadixLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <path d="M11 3.5H5.5V9H11V3.5Z" fill="currentColor" />
            <circle cx="15.75" cy="6.25" r="2.75" fill="currentColor" />
            <path d="M11 11.5a4.5 4.5 0 1 0 0 9v-9Z" fill="currentColor" />
        </svg>
    );
}

export function ShadcnLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <path
                d="M19.5 11.5 11.5 19.5M18 4.5 4.5 18"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function DockerLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <path
                d="M6.5 9.5h2.3v2.1H6.5V9.5Zm2.8 0h2.3v2.1H9.3V9.5Zm2.8 0h2.3v2.1h-2.3V9.5Zm-2.8-2.6h2.3V9H9.3V6.9Zm2.8 0h2.3V9h-2.3V6.9Zm2.8 2.6h2.3v2.1h-2.3V9.5Z"
                fill="#2496ED"
            />
            <path
                d="M3.5 12.6h13.7c.7 0 1.4-.3 1.9-.9.3.8.2 1.8-.3 2.5-.9 1.6-2.7 3.3-6.5 3.3-4.7 0-8.4-2.1-8.8-4.9Z"
                fill="#2496ED"
            />
        </svg>
    );
}

export function PestLogo(props: LogoProps) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <rect
                x="3.5"
                y="3.5"
                width="17"
                height="17"
                rx="4"
                fill="#EC4899"
                fillOpacity="0.14"
                stroke="#EC4899"
                strokeWidth="1.5"
            />
            <path
                d="M8.5 12.2 10.9 14.6 15.8 9.4"
                stroke="#EC4899"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
