// PLBS Phase 3.2 (F6–F11): Shared catalog types aligned with the UI base-file contract.
// Exact enum values and optional fields should be confirmed against the server schema once migrations exist.

export type BookAvailabilityStatus = 'available' | 'unavailable';

export type BookCategory = {
    id: number;
    name: string;
    slug?: string;
    description?: string | null;
    books_count?: number;
};

export type Book = {
    id: number;
    title: string;
    author: string;
    isbn?: string | null;
    category: BookCategory | null;
    category_id: number | null;
    publication_year: number | null;
    description?: string | null;
    cover_url?: string | null;
    availability_status: BookAvailabilityStatus;
    available_copies?: number | null;
    total_copies?: number | null;
    has_digital_copy?: boolean;
    digital_file?: {
        original_name: string;
        file_size?: number | null;
        preview_url?: string | null;
    } | null;
    is_archived: boolean;
    archived_at?: string | null;
    created_at?: string;
    updated_at?: string;
};

export type BookFilters = {
    search?: string;
    category?: string;
    year?: string;
    availability?: string;
    archived?: string;
};

export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type PaginatedBooks = {
    data: Book[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
    links?: PaginationLink[];
};

// Note: Derived copy availability counts are intentionally omitted from BookFormData
// so title forms cannot overwrite server-computed inventory state.
export type BookFormData = {
    title: string;
    author: string;
    isbn: string;
    category_id: string;
    publication_year: string;
    description: string;
    cover_image?: File | null;
    digital_pdf?: File | null;
    remove_cover?: boolean;
    remove_pdf?: boolean;
};

export type BookCategoryFormData = {
    name: string;
    description: string;
};

export type BookPermissions = {
    canCreate?: boolean;
    canEdit?: boolean;
    canArchive?: boolean;
    canDeletePermanently?: boolean;
    canViewDeleted?: boolean;
    canRestore?: boolean;
};
