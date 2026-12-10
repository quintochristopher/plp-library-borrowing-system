import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import AlertError from '@/components/alert-error';
import Heading from '@/components/heading';
import { PhysicalBookCopyFormDialog } from '@/components/inventory/physical-book-copy-form-dialog';
import { PhysicalBookCopyTable } from '@/components/inventory/physical-book-copy-table';
import { Button } from '@/components/ui/button';
import type { InventoryCopy } from '@/types/inventory';

type Props = {
    book: { id: number; title: string };
    copies?: InventoryCopy[];
    booksUrl?: string;
    storeUrl?: string;
    loading?: boolean;
    error?: string | null;
};

type CopyOperation = {
    endpoint: string;
    accessionNumber?: string;
    repairFlagged?: boolean;
};

// F24: The parent book and permitted endpoints come from the librarian route.
// The page refreshes through Inertia after a successful server write.
export default function LibrarianBookCopies({
    book,
    copies,
    booksUrl,
    storeUrl,
    loading = false,
    error,
}: Props) {
    const [operation, setOperation] = useState<CopyOperation | null>(null);
    const dialogTrigger = useRef<HTMLButtonElement | null>(null);
    const focusFallback = useRef<HTMLDivElement>(null);
    const canEdit = !loading && !error;

    function openDialog(next: CopyOperation, trigger: HTMLButtonElement) {
        dialogTrigger.current = trigger;
        setOperation(next);
    }

    return (
        <>
            <Head title={`Physical copies · ${book.title}`} />
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                {booksUrl && (
                    <Button asChild variant="ghost" className="h-11 self-start">
                        <Link href={booksUrl}>
                            <ArrowLeft aria-hidden="true" />
                            Back to manage books
                        </Link>
                    </Button>
                )}
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div
                        ref={focusFallback}
                        tabIndex={-1}
                        className="min-w-0 wrap-anywhere"
                    >
                        <Heading
                            title="Physical copies"
                            description={book.title}
                        />
                    </div>
                    {storeUrl && (
                        <Button
                            type="button"
                            className="h-11"
                            disabled={!canEdit}
                            onClick={(event) =>
                                openDialog(
                                    { endpoint: storeUrl },
                                    event.currentTarget,
                                )
                            }
                        >
                            <Plus aria-hidden="true" />
                            Register copy
                        </Button>
                    )}
                </div>

                {loading && (
                    <p role="status" className="text-sm text-muted-foreground">
                        Loading copy records…
                    </p>
                )}
                {error ? (
                    <AlertError
                        title="Unable to load copy records"
                        errors={[error]}
                    />
                ) : (
                    <section aria-label="Registered copies" aria-busy={loading}>
                        <PhysicalBookCopyTable
                            copies={copies}
                            loading={loading}
                            onEdit={
                                canEdit
                                    ? (copy, trigger) => {
                                          if (copy.update_url) {
                                              openDialog(
                                                  {
                                                      endpoint: copy.update_url,
                                                      accessionNumber:
                                                          copy.accession_number,
                                                      repairFlagged:
                                                          copy.repair_flagged,
                                                  },
                                                  trigger,
                                              );
                                          }
                                      }
                                    : undefined
                            }
                        />
                    </section>
                )}

                {operation && (
                    <PhysicalBookCopyFormDialog
                        bookTitle={book.title}
                        accessionNumber={operation.accessionNumber}
                        repairFlagged={operation.repairFlagged}
                        endpoint={operation.endpoint}
                        onClose={() => setOperation(null)}
                        restoreFocus={() => {
                            const trigger = dialogTrigger.current;
                            if (trigger?.isConnected && !trigger.disabled) {
                                trigger.focus();
                            } else {
                                focusFallback.current?.focus();
                            }
                        }}
                    />
                )}
            </div>
        </>
    );
}
