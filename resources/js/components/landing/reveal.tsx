import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type RevealProps = {
    children: ReactNode;
    className?: string;
    delay?: number;
};

export function Reveal({ children, className, delay = 0 }: RevealProps) {
    const ref = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(() => {
        if (typeof window === 'undefined') {
            return true;
        }

        return (
            window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
            typeof IntersectionObserver === 'undefined'
        );
    });

    useEffect(() => {
        if (visible) {
            return;
        }

        const node = ref.current;
        if (!node) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.08, rootMargin: '0px 0px -32px 0px' },
        );

        observer.observe(node);

        return () => observer.disconnect();
    }, [visible]);

    return (
        <div
            ref={ref}
            style={
                delay > 0 && visible
                    ? { transitionDelay: `${delay}ms` }
                    : undefined
            }
            className={cn(
                'transition-all duration-500 ease-out motion-reduce:transform-none motion-reduce:opacity-100 motion-reduce:transition-none',
                visible
                    ? 'translate-y-0 opacity-100'
                    : 'translate-y-4 opacity-0',
                className,
            )}
        >
            {children}
        </div>
    );
}
