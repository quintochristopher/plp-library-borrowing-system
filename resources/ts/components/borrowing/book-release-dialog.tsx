import { useRef, type FormEvent } from 'react';
import AlertError from '@/components/alert-error';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import type {
    BookReleaseFormData,
    BorrowingRequest,
    PhysicalBookCopySummary,
} from '@/types/borrowing';

type BookReleaseDialogProps = {
    request: BorrowingRequest | null;
    availableCopies: PhysicalBookCopySummary[];
    borrowingDays: number;
    data: BookReleaseFormData;
    errors: Partial<Record<keyof BookReleaseFormData, string>>;
    open: boolean;
    processing?: boolean;
    onOpenChange: (open: boolean) => void;
    onChange: <K extends keyof BookReleaseFormData>(
        field: K,
        value: BookReleaseFormData[K],
    ) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

const AUTO_COPY_VALUE = 'auto';

function previewDueDate(daysValue: string, defaultDays: number): string {
    const parsed = Number.parseInt(daysValue, 10);
    const days = Number.isFinite(parsed) && parsed > 0 ? parsed : defaultDays;
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

// PLBS Phase 3.4 (F20–F21): Confirm counter release of an approved request.
// The server validates the selected period and computes the authoritative due date.
export function BookReleaseDialog({
    request,
    availableCopies,
    borrowingDays,
    data,
    errors,
    open,
    processing = false,
    onOpenChange,
    onChange,
    onSubmit,
}: BookReleaseDialogProps) {
    const errorSummaryRef = useRef<HTMLDivElement>(null);
    const errorMessages = Object.values(errors).filter((msg): msg is string =>
        Boolean(msg),
    );

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        onSubmit(event);
        if (errorMessages.length > 0) {
            errorSummaryRef.current?.focus();
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Release physical book</DialogTitle>
                    <DialogDescription>
                        Release{' '}
                        <span className="font-semibold text-foreground">
                            {request?.book.title ?? 'this book'}
                        </span>{' '}
                        to{' '}
                        <span className="font-semibold text-foreground">
                            {request?.borrower.name ?? 'the borrower'}
                        </span>
                        .
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {errorMessages.length > 0 && (
                        <div
                            ref={errorSummaryRef}
                            tabIndex={-1}
                            className="outline-none"
                        >
                            <AlertError
                                title="Unable to release book."
                                errors={errorMessages}
                            />
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="release-copy">Physical copy</Label>
                        <Select
                            value={data.copy_id || AUTO_COPY_VALUE}
                            onValueChange={(value) =>
                                onChange(
                                    'copy_id',
                                    value === AUTO_COPY_VALUE ? '' : value,
                                )
                            }
                            disabled={processing}
                        >
                            <SelectTrigger
                                id="release-copy"
                                className="h-11 w-full"
                                aria-invalid={Boolean(errors.copy_id)}
                                aria-describedby={
                                    errors.copy_id
                                        ? 'release-copy-error'
                                        : undefined
                                }
                            >
                                <SelectValue placeholder="Reserved copy" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={AUTO_COPY_VALUE}>
                                    {request?.reserved_accession_number
                                        ? `Reserved copy (${request.reserved_accession_number})`
                                        : 'Reserved copy'}
                                </SelectItem>
                                {availableCopies.map((copy) => (
                                    <SelectItem
                                        key={copy.id}
                                        value={String(copy.id)}
                                    >
                                        {copy.accession_number} (
                                        {copy.condition})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError
                            id="release-copy-error"
                            message={errors.copy_id}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="release-days">Loan period (days)</Label>
                        <Input
                            id="release-days"
                            name="borrowing_days"
                            type="number"
                            min={1}
                            max={90}
                            required
                            value={data.borrowing_days}
                            onChange={(event) =>
                                onChange('borrowing_days', event.target.value)
                            }
                            className="h-11"
                            disabled={processing}
                            aria-invalid={Boolean(errors.borrowing_days)}
                            aria-describedby={
                                errors.borrowing_days
                                    ? 'release-days-error'
                                    : undefined
                            }
                        />
                        <InputError
                            id="release-days-error"
                            message={errors.borrowing_days}
                        />
                        <p className="text-xs text-muted-foreground">
                            Library default: {borrowingDays}{' '}
                            {borrowingDays === 1 ? 'day' : 'days'}. Estimated
                            due date:{' '}
                            {previewDueDate(data.borrowing_days, borrowingDays)}{' '}
                            (finalized by server on release).
                        </p>
                    </div>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button
                                type="button"
                                variant="outline"
                                className="h-11"
                                disabled={processing}
                            >
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            type="submit"
                            className="h-11"
                            disabled={processing || !request}
                        >
                            {processing && <Spinner />}
                            Confirm release
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
