type FormErrorSummaryProps = {
    errors: Record<string, string | undefined>;
    labels?: Record<string, string>;
    title?: string;
};

export default function FormErrorSummary({
    errors,
    labels = {},
    title = 'Please correct the following errors.',
}: FormErrorSummaryProps) {
    const entries = Object.entries(errors).filter(
        (entry): entry is [string, string] => Boolean(entry[1]),
    );

    if (entries.length === 0) {
        return null;
    }

    return (
        <div
            tabIndex={-1}
            role="alert"
            aria-labelledby="form-error-summary-title"
            className="rounded-md border border-destructive/50 bg-destructive/5 p-4 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
            <h2 id="form-error-summary-title" className="font-semibold">
                {title}
            </h2>
            <ul className="mt-2 list-inside list-disc space-y-1">
                {/* FormField uses the field key as its control ID. */}
                {entries.map(([field, message]) => (
                    <li key={field}>
                        <a
                            href={`#${field}`}
                            className="underline underline-offset-4 focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                            {labels[field] ?? field}: {message}
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
}
