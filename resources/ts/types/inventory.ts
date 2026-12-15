import type { PaginatedBooks } from '@/types/book';
import type { BookCondition, PhysicalBookCopySummary } from '@/types/borrowing';

// F24–F27: Inertia contracts for physical copies. Status mirrors CopyStatus.php,
// while condition shares the vocabulary used by circulation.
export const copyStatuses = [
    'available',
    'reserved',
    'borrowed',
    'damaged',
    'lost',
] as const;
export type CopyStatus = (typeof copyStatuses)[number];

export const copyConditionLabels: Record<BookCondition, string> = {
    good: 'Good',
    damaged: 'Damaged',
    lost: 'Lost',
};

export type InventoryCopy = Pick<
    PhysicalBookCopySummary,
    'id' | 'accession_number' | 'condition'
> & {
    book: { id: number; title: string };
    copy_status: CopyStatus;
    created_at: string;
    repair_flagged: boolean;
    // Supply an endpoint only for copies the librarian is allowed to edit.
    update_url?: string | null;
};

export type InventoryFilters = {
    search?: string;
    status?: CopyStatus;
    condition?: BookCondition;
};

export type InventorySummary = Record<CopyStatus | 'total', number>;

export type PaginatedInventoryCopies = Pick<
    PaginatedBooks,
    'current_page' | 'last_page' | 'total'
> & {
    data: InventoryCopy[];
    prev_page_url: string | null;
    next_page_url: string | null;
};

// Circulation still derives condition and copy status.
export type PhysicalBookCopyFormData = {
    accession_number: string;
    repair_flagged: boolean;
};
