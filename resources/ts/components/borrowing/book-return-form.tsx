import { useRef, type FormEvent } from 'react';
import AlertError from '@/components/alert-error';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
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
    BookCondition,
    BookReturnFormData,
    BorrowingTransaction,
} from '@/types/borrowing';

type BookReturnFormProps = {
    transaction: BorrowingTransaction;
    data: BookReturnFormData;
    errors: Partial<Record<keyof BookReturnFormData, string>>;
    processing?: boolean;
    onChange: <K extends keyof BookReturnFormData>(
        field: K,
        value: BookReturnFormData[K],
    ) => void;
    onCancel?: () => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

// PLBS Phase 3.4 (F22): Record a physical book return with inspected condition
// (`good`, `damaged`, `lost`) and optional remarks.
// Damaged or lost copies are marked unavailable by the server on return.
export function BookReturnForm({
    transaction,
    data,
    errors,
    processing = false,
    onChange,
    onCancel,
    onSubmit,
}: BookReturnFormProps) {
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
        <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessages.length > 0 && (
                <div
                    ref={errorSummaryRef}
                    tabIndex={-1}
                    className="outline-none"
                >
                    <AlertError
                        title="Unable to record return."
                        errors={errorMessages}
                    />
                </div>
            )}

            <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
                <p className="font-medium">{transaction.book.title}</p>
                <p className="text-xs text-muted-foreground">
                    Borrower: {transaction.borrower.name} • Copy:{' '}
                    {transaction.copy.accession_number} • Due:{' '}
                    {transaction.due_date}
                </p>
            </div>

            <div className="space-y-2">
                <Label htmlFor="return-condition">Book condition</Label>
                <Select
                    value={data.book_condition}
                    onValueChange={(value) =>
                        onChange('book_condition', value as BookCondition)
                    }
                    disabled={processing}
                >
                    <SelectTrigger
                        id="return-condition"
                        className="h-11 w-full"
                        aria-invalid={Boolean(errors.book_condition)}
                        aria-describedby={
                            errors.book_condition
                                ? 'return-condition-error'
                                : undefined
                        }
                    >
                        <SelectValue placeholder="Select condition" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="good">
                            Good (return copy to available inventory)
                        </SelectItem>
                        <SelectItem value="damaged">
                            Damaged (mark copy unavailable)
                        </SelectItem>
                        <SelectItem value="lost">
                            Lost (mark copy unavailable)
                        </SelectItem>
                    </SelectContent>
                </Select>
                <InputError
                    id="return-condition-error"
                    message={errors.book_condition}
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="return-remarks">Remarks (optional)</Label>
                <textarea
                    id="return-remarks"
                    name="remarks"
                    rows={3}
                    value={data.remarks}
                    onChange={(e) => onChange('remarks', e.target.value)}
                    disabled={processing}
                    placeholder="Optional notes on copy condition or return details"
                    aria-invalid={Boolean(errors.remarks)}
                    aria-describedby={
                        errors.remarks ? 'return-remarks-error' : undefined
                    }
                    className="flex min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:ring-destructive/40"
                />
                <InputError
                    id="return-remarks-error"
                    message={errors.remarks}
                />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
                {onCancel && (
                    <Button
                        type="button"
                        variant="outline"
                        className="h-11"
                        disabled={processing}
                        onClick={onCancel}
                    >
                        Cancel
                    </Button>
                )}
                <Button type="submit" className="h-11" disabled={processing}>
                    {processing && <Spinner />}
                    Record return
                </Button>
            </div>
        </form>
    );
}
