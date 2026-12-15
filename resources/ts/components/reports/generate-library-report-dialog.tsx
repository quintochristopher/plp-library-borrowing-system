import { Download, ExternalLink, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

export function GenerateLibraryReportDialog({
    title,
    url,
    filters,
    disabled,
}: {
    title: string;
    url: string;
    filters: { label: string; value: string }[];
    disabled?: boolean;
}) {
    const previewUrl = `${url}${url.includes('?') ? '&' : '?'}disposition=inline`;

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button type="button" className="h-11" disabled={disabled}>
                    <FileText aria-hidden="true" />
                    Generate Report
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[88vh] overflow-y-auto">
                <DialogHeader className="pr-6">
                    <DialogTitle>Generate PDF Report</DialogTitle>
                    <DialogDescription>
                        The {title} includes all rows that match the applied
                        filters.
                    </DialogDescription>
                </DialogHeader>
                <dl className="space-y-2 rounded-md border bg-muted/30 p-4 text-sm">
                    {filters.map(({ label, value }) => (
                        <div
                            key={label}
                            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-3"
                        >
                            <dt className="text-muted-foreground">{label}</dt>
                            <dd className="text-right font-medium wrap-anywhere">
                                {value}
                            </dd>
                        </div>
                    ))}
                </dl>
                <DialogFooter>
                    <Button variant="outline" asChild>
                        <a
                            href={previewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <ExternalLink aria-hidden="true" />
                            Preview PDF
                            <span className="sr-only">
                                {' '}
                                (opens in a new tab)
                            </span>
                        </a>
                    </Button>
                    <Button asChild>
                        <a href={url} download>
                            <Download aria-hidden="true" />
                            Download PDF
                        </a>
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
