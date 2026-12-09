// These server-derived flags control navigation and UI affordances only.
// Laravel routes and policies remain the authorization boundary.
export type CatalogCapabilities = {
    canViewCatalog: boolean;
    canManageBooks: boolean;
    canManageCategories: boolean;
};

export type BookFormat = 'Physical' | 'Digital';

export type Book = {
    id: string;
    title: string;
    author: string;
    category: string;
    year: number;
    type: BookFormat;
    available: number;
    total: number;
    description: string;
    archived?: boolean;
};

export type CatalogFilters = {
    search?: string;
    category?: string;
    type?: BookFormat | 'all';
};
