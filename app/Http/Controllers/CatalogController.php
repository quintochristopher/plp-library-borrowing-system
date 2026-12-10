<?php

namespace App\Http\Controllers;

use App\Enums\BookCondition;
use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\BookCategory;
use App\Models\PhysicalBookCopy;
use App\Services\InventoryService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', 'integer', 'min:1'],
            'year' => ['nullable', 'integer', 'between:1000,9999'],
            'availability' => ['nullable', Rule::in(['available', 'unavailable'])],
        ]);
        $books = Book::query()->active()->withCatalogAvailability()->search($filters['search'] ?? null)
            ->when($filters['category'] ?? null, fn (Builder $query, $category) => $query->where('category_id', $category))
            ->when($filters['year'] ?? null, fn (Builder $query, $year) => $query->where('publication_year', $year));

        match ($filters['availability'] ?? null) {
            'available' => $books->availableForRequest(),
            'unavailable' => $books->whereDoesntHave('availablePhysicalCopies'),
            default => null,
        };

        return Inertia::render('books/index', [
            'books' => $books->orderBy('title')->orderBy('id')->paginate(24)->withQueryString()->through($this->bookProps(...)),
            'categories' => BookCategory::query()->orderBy('name')->get(['id', 'name']),
            'years' => Book::query()->active()->whereNotNull('publication_year')
                ->distinct()->orderByDesc('publication_year')->pluck('publication_year'),
            'filters' => $filters,
        ]);
    }

    public function show(Request $request, Book $book): Response
    {
        $canManage = $request->user()->can('manage-books');
        abort_if($book->is_archived && ! $canManage, 404);
        $book = Book::query()->withCatalogAvailability()->findOrFail($book->id);
        $user = $request->user();
        $canRequest = $user->can('request-physical-borrowing');
        $openRequest = $canRequest
            ? $user->borrowingRequests()->whereBelongsTo($book)->open()->first()
            : null;

        return Inertia::render('books/show', [
            'book' => $this->bookProps($book),
            'permissions' => ['canEdit' => $canManage, 'canArchive' => $canManage && ! $book->is_archived],
            'borrowing' => [
                'canRequest' => $canRequest,
                'hasActiveRequest' => $openRequest !== null,
                'activeRequestStatus' => $openRequest?->status->value,
            ],
        ]);
    }

    public function download(Request $request, Book $book): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        abort_if($book->is_archived && ! $request->user()->can('manage-books'), 404);

        $digitalFile = $book->digitalFile;
        abort_if($digitalFile === null, 404);

        foreach (['local', 'public'] as $disk) {
            if (Storage::disk($disk)->exists($digitalFile->file_path)) {
                return Storage::disk($disk)->download(
                    $digitalFile->file_path,
                    $digitalFile->original_name,
                );
            }
        }

        abort(404, 'Digital file is not available on disk.');
    }

    public function manage(Request $request): Response
    {
        $archived = $request->boolean('archived');
        $query = Book::query()->withCatalogAvailability();
        $archived ? $query->archived() : $query->active();
        $books = $query->orderBy('title')->orderBy('id')->paginate(20)->withQueryString()->through($this->bookProps(...));

        return Inertia::render('librarian/books/index', [
            'books' => $books,
            'showArchived' => $archived,
            'permissions' => ['canCreate' => true, 'canEdit' => true, 'canArchive' => ! $archived],
            'copyManagementUrls' => $request->user()->can('manage-inventory')
                ? $books->getCollection()->mapWithKeys(fn (array $book) => [
                    $book['id'] => route('librarian.books.copies.index', $book['id'], absolute: false),
                ])
                : [],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('librarian/books/create', [
            'categories' => BookCategory::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $book = new Book;
        $this->saveBook($request, $book);

        return to_route('librarian.books.index');
    }

    public function edit(Book $book): Response
    {
        return Inertia::render('librarian/books/edit', [
            'book' => $this->bookProps(Book::query()->withCatalogAvailability()->findOrFail($book->id)),
            'categories' => BookCategory::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function update(Request $request, Book $book): RedirectResponse
    {
        $this->saveBook($request, $book);

        return to_route('librarian.books.index', $book->is_archived ? ['archived' => 1] : []);
    }

    public function archive(Book $book): RedirectResponse
    {
        Book::query()->whereKey($book->id)->active()->update(['archived_at' => now()]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Book archived.']);

        return to_route('librarian.books.index');
    }

    public function categories(): Response
    {
        return Inertia::render('admin/categories/index', [
            'categories' => BookCategory::query()->withCount('books')->orderBy('name')->get(),
        ]);
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        return $this->saveCategory($request, new BookCategory);
    }

    public function updateCategory(Request $request, BookCategory $category): RedirectResponse
    {
        return $this->saveCategory($request, $category);
    }

    public function copies(Book $book): Response
    {
        $copies = $book->physicalCopies()->orderBy('accession_number')->get()
            ->map(fn (PhysicalBookCopy $copy) => $this->copyProps($copy, $book, editable: true));

        return Inertia::render('librarian/books/copies', [
            'book' => ['id' => $book->id, 'title' => $book->title],
            'copies' => $copies,
            'booksUrl' => route('librarian.books.index', $book->is_archived ? ['archived' => 1] : [], absolute: false),
            'storeUrl' => route('librarian.books.copies.store', $book, absolute: false),
        ]);
    }

    public function storeCopy(Request $request, Book $book): RedirectResponse
    {
        return $this->saveCopy($request, $book, $book->physicalCopies()->make());
    }

    public function updateCopy(Request $request, Book $book, PhysicalBookCopy $physicalCopy): RedirectResponse
    {
        return $this->saveCopy($request, $book, $physicalCopy);
    }

    public function inventory(Request $request, InventoryService $inventory): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', Rule::enum(CopyStatus::class)],
            'condition' => ['nullable', Rule::enum(BookCondition::class)],
        ]);
        $search = trim($filters['search'] ?? '');
        $copies = PhysicalBookCopy::query()->with('book:id,title')
            ->when($filters['status'] ?? null, fn (Builder $query, $status) => $query->where('status', $status))
            ->when($search !== '', fn (Builder $query) => $query->where(fn (Builder $match) => $match
                ->whereLike('accession_number', "%{$search}%")
                ->orWhereHas('book', fn (Builder $book) => $book->whereLike('title', "%{$search}%"))));

        match ($filters['condition'] ?? null) {
            'good' => $copies->whereIn('status', [CopyStatus::Available, CopyStatus::Reserved, CopyStatus::Borrowed]),
            'damaged' => $copies->where('status', CopyStatus::Damaged),
            'lost' => $copies->where('status', CopyStatus::Lost),
            default => null,
        };

        return Inertia::render('librarian/inventory/index', [
            'inventoryUrl' => route('librarian.inventory.index', absolute: false),
            'summary' => $inventory->statusSummary(),
            'copies' => $copies->orderBy('accession_number')->paginate(25)->withQueryString()
                ->through(fn (PhysicalBookCopy $copy) => $this->copyProps($copy, $copy->book)),
            'filters' => $filters,
        ]);
    }

    private function saveBook(Request $request, Book $book): void
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'author' => ['required', 'string', 'max:255'],
            'isbn' => ['nullable', 'string', 'max:20', Rule::unique(Book::class)->ignore($book->id)],
            'category_id' => ['nullable', 'integer', Rule::exists(BookCategory::class, 'id')],
            'publication_year' => ['nullable', 'integer', 'between:1000,9999'],
            'description' => ['nullable', 'string'],
        ]);

        try {
            $book->fill($data)->save();
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['isbn' => 'That ISBN is already in the catalog.']);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Book saved.']);
    }

    private function saveCategory(Request $request, BookCategory $category): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique(BookCategory::class)->ignore($category->id)],
            'description' => ['nullable', 'string', 'max:255'],
        ]);
        $category->fill($data);
        if (! $category->exists) {
            $slug = Str::slug($category->name);
            $category->slug = $slug !== '' && strlen($slug) <= 120 && ! BookCategory::query()->where('slug', $slug)->exists()
                ? $slug
                : 'category-'.Str::ulid();
        }

        try {
            $category->save();
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['name' => 'This category conflicts with an existing category.']);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Category saved.']);

        return to_route('admin.categories.index');
    }

    private function saveCopy(Request $request, Book $book, PhysicalBookCopy $copy): RedirectResponse
    {
        $data = $request->validate([
            'accession_number' => ['required', 'string', 'max:50', Rule::unique(PhysicalBookCopy::class)->ignore($copy->id)],
        ]);

        try {
            $copy->fill($data)->save();
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['accession_number' => 'This accession number already exists.']);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Physical copy saved.']);

        return to_route('librarian.books.copies.index', $book);
    }

    private function bookProps(Book $book): array
    {
        $available = $book->is_archived ? 0 : (int) $book->available_copies;
        $hasDigitalCopy = ! $book->is_archived && $book->digitalFile !== null;

        return [
            ...$book->only('id', 'title', 'author', 'isbn', 'category_id', 'publication_year', 'description', 'cover_url', 'is_archived', 'archived_at'),
            'category' => $book->category?->only('id', 'name'),
            'available_copies' => $available,
            'total_copies' => (int) $book->total_copies,
            'availability_status' => $available > 0 ? 'available' : 'unavailable',
            'has_digital_copy' => $hasDigitalCopy,
            'digital_file' => $hasDigitalCopy ? [
                'original_name' => $book->digitalFile->original_name,
                'file_size' => $book->digitalFile->file_size,
                'download_url' => route('books.download', $book, absolute: false),
            ] : null,
        ];
    }

    private function copyProps(PhysicalBookCopy $copy, Book $book, bool $editable = false): array
    {
        return [
            ...$copy->only('id', 'accession_number', 'created_at'),
            'book' => ['id' => $book->id, 'title' => $book->title],
            'copy_status' => $copy->status->value,
            'condition' => $copy->condition()->value,
            'update_url' => $editable ? route('librarian.books.copies.update', [$book, $copy], absolute: false) : null,
        ];
    }
}
