import { useForm } from '@inertiajs/react';
import { useId, useRef } from 'react';
import type { FormEvent } from 'react';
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
import { Spinner } from '@/components/ui/spinner';
import type { PhysicalBookCopyFormData } from '@/types/inventory';

type Props = {
    bookTitle: string;
    accessionNumber?: string;
    repairFlagged?: boolean;
    endpoint: string;
    onClose: () => void;
    restoreFocus: () => void;
};

// F24: Mount a fresh dialog per operation. Laravel must revalidate global
// uniqueness and authorization. The payload never includes status or condition.
export function PhysicalBookCopyFormDialog({
    bookTitle,
    accessionNumber,
    repairFlagged = false,
    endpoint,
    onClose,
    restoreFocus,
}: Props) {
    const inputId = useId();
    const input = useRef<HTMLInputElement>(null);
    const editing = accessionNumber !== undefined;
    const form = useForm<PhysicalBookCopyFormData>({
        accession_number: accessionNumber ?? '',
        repair_flagged: repairFlagged,
    });
    const accession = form.data.accession_number.trim();

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!accession || form.processing) return;

        form.transform((data) => ({ ...data, accession_number: accession }));
        form.submit(editing ? 'patch' : 'post', endpoint, {
            preserveScroll: true,
            onError: () => input.current?.focus(),
            onSuccess: onClose,
        });
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => !open && !form.processing && onClose()}
        >
            <DialogContent
                className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    restoreFocus();
                }}
            >
                <DialogHeader>
                    <DialogTitle>
                        {editing ? 'Edit physical copy' : 'Register copy'}
                    </DialogTitle>
                    <DialogDescription className="wrap-break-word">
                        {bookTitle}
                    </DialogDescription>
                </DialogHeader>
                <form className="space-y-4" onSubmit={submit}>
                    <div className="space-y-2">
                        <Label htmlFor={inputId}>Accession number</Label>
                        <Input
                            ref={input}
                            id={inputId}
                            className="h-11"
                            name="accession_number"
                            required
                            maxLength={50}
                            readOnly={form.processing}
                            autoComplete="off"
                            aria-invalid={Boolean(form.errors.accession_number)}
                            aria-describedby={
                                form.errors.accession_number
                                    ? `${inputId}-hint ${inputId}-error`
                                    : `${inputId}-hint`
                            }
                            value={form.data.accession_number}
                            onChange={(event) => {
                                form.setData(
                                    'accession_number',
                                    event.target.value,
                                );
                                form.clearErrors('accession_number');
                            }}
                        />
                        <p
                            id={`${inputId}-hint`}
                            className="text-sm text-muted-foreground"
                        >
                            Use a number that identifies this copy across the
                            library.
                        </p>
                        <InputError
                            id={`${inputId}-error`}
                            message={form.errors.accession_number}
                        />
                    </div>
                    <label className="flex min-h-8 items-center gap-2 text-sm font-medium">
                        <input
                            type="checkbox"
                            name="repair_flagged"
                            className="size-4 accent-primary"
                            checked={form.data.repair_flagged}
                            disabled={form.processing}
                            onChange={(event) =>
                                form.setData(
                                    'repair_flagged',
                                    event.target.checked,
                                )
                            }
                        />
                        Flag for repair
                    </label>
                    <InputError message={form.errors.repair_flagged} />
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button
                                type="button"
                                variant="outline"
                                className="h-11"
                                disabled={form.processing}
                            >
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            type="submit"
                            className="h-11"
                            disabled={!accession || form.processing}
                        >
                            {form.processing && <Spinner />}
                            {form.processing
                                ? 'Saving…'
                                : editing
                                  ? 'Save copy'
                                  : 'Register copy'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
