export default function AppLogo() {
    return (
        <>
            <img
                src="/assets/plp-lrc-logo.png"
                alt="PLP Learning Resource Center"
                className="size-8 shrink-0 rounded-full object-contain"
            />
            <div className="ml-1.5 grid flex-1 text-left">
                <span className="line-clamp-2 text-xs leading-tight font-semibold text-sidebar-foreground">
                    PLP Library Borrowing System
                </span>
            </div>
        </>
    );
}
