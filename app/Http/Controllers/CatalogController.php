<?php

namespace App\Http\Controllers;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\DigitalActivityType;
use App\Models\Book;
use App\Models\BookCategory;
use App\Services\AuditLogger;
use App\Services\BookAccessService;
use App\Services\CatalogBookMedia;
use App\Services\DigitalActivityLogger;
use App\Services\DigitalBorrowingService;
use App\Services\DigitalUsageAnalyticsService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CatalogController extends Controller
{
    public function index(Request $request, BookAccessService $bookAccess): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', 'integer', 'min:1'],
            'year' => ['nullable', 'integer', 'between:1000,9999'],
            'availability' => ['nullable', Rule::in(['available', 'unavailable'])],
        ]);
        $user = $request->user();
        $books = $bookAccess->scopeVisibleTo(Book::query()->active(), $user)
            ->withCatalogAvailability()
            ->search($filters['search'] ?? null)
            ->when($filters['category'] ?? null, fn (Builder $query, $category) => $query->where('category_id', $category))
            ->when($filters['year'] ?? null, fn (Builder $query, $year) => $query->where('publication_year', $year));

        match ($filters['availability'] ?? null) {
            'available' => $books->availableForRequest(),
            'unavailable' => $books->whereDoesntHave('availablePhysicalCopies'),
            default => null,
        };

        return Inertia::render('books/index', [
            'books' => $books->orderBy('title')->orderBy('id')->paginate(24)->withQueryString()->through($this->bookProps(...)),
            'categories' => BookCategory::query()
                ->whereHas('books', fn (Builder $query) => $bookAccess->scopeVisibleTo($query->active(), $user))
                ->orderBy('name')
                ->get(['id', 'name']),
            'years' => $bookAccess->scopeVisibleTo(Book::query()->active(), $user)
                ->whereNotNull('publication_year')
                ->distinct()->orderByDesc('publication_year')->pluck('publication_year'),
            'filters' => $filters,
        ]);
    }

    public function show(
        Request $request,
        Book $book,
        DigitalBorrowingService $digitalBorrowing,
        BookAccessService $bookAccess,
    ): Response {
        $user = $request->user();
        abort_unless($bookAccess->canView($user, $book), 404);
        $book = Book::query()->withCatalogAvailability()->findOrFail($book->id);
        $canRequest = $user->can('request-physical-borrowing');
        $openRequest = $canRequest
            ? $user->borrowingRequests()->whereBelongsTo($book)->open()->first()
            : null;

        $canRequestDigital = $user->can('request-digital-borrowing');
        $latestDigitalRequest = $canRequestDigital
            ? $digitalBorrowing->latestForUserAndBook($user, $book)
            : null;
        $hasDigitalCopy = ! $book->is_archived
            && $book->digitalFile !== null
            && $book->digitalFile->existsOnDisk();

        return Inertia::render('books/show', [
            'book' => $this->bookProps($book),
            'permissions' => [
                'canEdit' => $user->can('write-books'),
                'canArchive' => $user->can('archive-books') && ! $book->is_archived,
            ],
            'borrowing' => [
                'canRequest' => $canRequest,
                'hasActiveRequest' => $openRequest !== null,
                'activeRequestStatus' => $openRequest?->status->value,
            ],
            'digitalBorrowing' => [
                'canRequest' => $canRequestDigital,
                'canViewDirectly' => $user->isStaff(),
                'hasActiveAccess' => $hasDigitalCopy && $digitalBorrowing->hasActiveAccess($user, $book),
                'requestUrl' => route('books.digital-requests.store', $book, absolute: false),
                'latestRequest' => $latestDigitalRequest !== null ? [
                    'id' => $latestDigitalRequest->id,
                    'status' => $latestDigitalRequest->effectiveStatus(),
                    'requested_at' => $latestDigitalRequest->requested_at->toIso8601String(),
                    'expires_at' => $latestDigitalRequest->expires_at?->toIso8601String(),
                    'expires_at_formatted' => $latestDigitalRequest->expires_at
                        ? $latestDigitalRequest->expires_at->toImmutable()->setTimezone(DigitalUsageAnalyticsService::TIMEZONE)->format('M j, Y · g:i A').' PHT'
                        : null,
                    'access_duration_days' => $latestDigitalRequest->access_duration_days,
                    'rejection_reason' => $latestDigitalRequest->rejection_reason,
                    'cancel_url' => $latestDigitalRequest->status->value === 'pending'
                        ? route('borrower.digital-requests.cancel', $latestDigitalRequest, absolute: false)
                        : null,
                ] : null,
            ],
        ]);
    }

    public function preview(
        Request $request,
        Book $book,
        DigitalActivityLogger $activityLogger,
        DigitalBorrowingService $digitalBorrowing,
        BookAccessService $bookAccess,
    ): StreamedResponse {
        $user = $request->user();
        abort_if($book->is_archived && ! $user->can('manage-books'), 404);
        abort_unless($bookAccess->canView($user, $book), 403, $bookAccess->denialReason($user, $book));

        $digitalFile = $book->digitalFile;
        abort_if($digitalFile === null || ! $digitalFile->existsOnDisk(), 404, 'Digital file is not available on disk.');

        abort_unless(
            $digitalBorrowing->hasActiveAccess($user, $book),
            403,
            'You need an active approved digital borrowing request to view this PDF.',
        );

        $activityLogger->record($request, $book, $digitalFile, DigitalActivityType::View);

        $rangeHeader = $request->headers->get('Range');
        if (! is_string($rangeHeader) || $rangeHeader === '' || preg_match('/^bytes=0-/i', trim($rangeHeader))) {
            app(AuditLogger::class)->record(
                action: 'book.digital_viewed',
                category: AuditActionCategory::Read,
                module: AuditModule::Catalog,
                description: sprintf('%s viewed digital PDF for "%s".', $user->name, $book->title),
                actor: $user,
                subject: $book,
                subjectLabel: $book->title,
                metadata: [
                    'digital_book_file_id' => $digitalFile->id,
                    'original_name' => $digitalFile->original_name,
                ],
                request: $request,
            );
        }

        return Storage::disk('local')->response(
            $digitalFile->file_path,
            $digitalFile->original_name,
            [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => sprintf('inline; filename="%s"', addslashes($digitalFile->original_name)),
                'Cache-Control' => 'no-store, private',
                'X-Content-Type-Options' => 'nosniff',
            ],
        );
    }

    public function manage(Request $request): Response
    {
        $user = $request->user();
        $canWrite = $user->can('write-books');
        $deleted = $request->boolean('deleted') && $user->isAdmin();
        $archived = ! $deleted && $request->boolean('archived');
        $filters = $user->isAdmin() ? $request->validate(['search' => ['nullable', 'string', 'max:255']]) : [];
        $search = trim($filters['search'] ?? '');
        $query = ($deleted ? Book::onlyTrashed() : Book::query())->withCatalogAvailability()->search($search);
        if (! $deleted) {
            $archived ? $query->archived() : $query->active();
        }
        $books = ($deleted ? $query->orderByDesc('deleted_at')->orderBy('title') : $query->orderBy('title')->orderBy('id'))
            ->paginate(20)->withQueryString()->through($this->bookProps(...));
        $canDelete = $archived && $user->isAdmin();

        return Inertia::render('librarian/books/index', [
            'books' => $books,
            'showArchived' => $archived,
            'showDeleted' => $deleted,
            'search' => $search,
            'permissions' => [
                'canCreate' => $canWrite,
                'canEdit' => $canWrite && ! $deleted,
                'canArchive' => $user->can('archive-books') && ! $archived && ! $deleted,
                'canRestore' => $archived && $user->isAdmin(),
                'canDeletePermanently' => $canDelete,
                'canViewDeleted' => $user->isAdmin(),
            ],
            'deletableBookIds' => $canDelete
                ? Book::query()->archived()->withoutBorrowingOrUsageHistory()
                    ->whereKey($books->getCollection()->pluck('id')->all())->pluck('id')->all()
                : [],
            'archivableBookIds' => ($user->can('archive-books') && ! $archived && ! $deleted)
                ? Book::query()->active()->archivable()
                    ->whereKey($books->getCollection()->pluck('id')->all())->pluck('id')->all()
                : [],
            'copyManagementUrls' => $user->can('manage-inventory') && ! $deleted
                ? $books->getCollection()->mapWithKeys(fn (array $book) => [
                    $book['id'] => route('librarian.books.copies.index', $book['id'], absolute: false),
                ])
                : [],
        ]);
    }

    public function create(Request $request): Response
    {
        return Inertia::render('librarian/books/create', [
            'categories' => BookCategory::query()->orderBy('name')->get(['id', 'name']),
            'canManageMedia' => $request->user()->isAdmin(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $book = new Book;
        $this->saveBook($request, $book);

        return to_route('librarian.books.index');
    }

    public function edit(Request $request, Book $book): Response
    {
        $book = Book::query()->withCatalogAvailability()->findOrFail($book->id);
        $canManageMedia = $request->user()->isAdmin();

        return Inertia::render('librarian/books/edit', [
            'book' => $this->bookProps($book),
            'categories' => BookCategory::query()->orderBy('name')->get(['id', 'name']),
            'canManageMedia' => $canManageMedia,
            'hasUploadedCover' => $canManageMedia && CatalogBookMedia::hasUploadedCover($book),
            'currentPdf' => $canManageMedia ? $book->digitalFile?->only('original_name', 'file_size') : null,
        ]);
    }

    public function update(Request $request, Book $book): RedirectResponse
    {
        $this->saveBook($request, $book);

        return to_route('librarian.books.index', $book->is_archived ? ['archived' => 1] : []);
    }

    public function archive(Request $request, Book $book, AuditLogger $auditLogger): RedirectResponse
    {
        $blockers = $book->archiveBlockers();
        if ($blockers !== []) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => sprintf(
                    'Cannot archive "%s" because it has %s.',
                    $book->title,
                    implode(', ', $blockers),
                ),
            ]);

            return back();
        }

        $updated = Book::query()->whereKey($book->id)->active()->update(['archived_at' => now()]);
        if ($updated > 0) {
            $auditLogger->record(
                action: 'book.archived',
                category: AuditActionCategory::Archive,
                module: AuditModule::Catalog,
                description: sprintf('Archived book "%s".', $book->title),
                actor: $request->user(),
                subject: $book,
                subjectLabel: $book->title,
                oldValues: ['is_archived' => false],
                newValues: ['is_archived' => true],
                request: $request,
            );
        }
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Book archived.']);

        return to_route('librarian.books.index');
    }

    public function restore(Request $request, Book $book, AuditLogger $auditLogger): RedirectResponse
    {
        $updated = Book::query()->whereKey($book->id)->archived()->update(['archived_at' => null]);
        if ($updated > 0) {
            $auditLogger->record(
                action: 'book.restored',
                category: AuditActionCategory::Archive,
                module: AuditModule::Catalog,
                description: sprintf('Restored book "%s" to the active catalog.', $book->title),
                actor: $request->user(),
                subject: $book,
                subjectLabel: $book->title,
                oldValues: ['is_archived' => true],
                newValues: ['is_archived' => false],
                request: $request,
            );
        }
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Book restored to the active catalog.']);

        return to_route('librarian.books.index', ['archived' => 1]);
    }

    public function destroy(Request $request, Book $book, CatalogBookMedia $media, AuditLogger $auditLogger): RedirectResponse
    {
        $filters = $request->validate([
            'confirmed' => ['required', 'accepted'],
            'search' => ['nullable', 'string', 'max:255'],
        ]);

        $bookId = $book->id;
        $bookTitle = $book->title;
        $bookAuthor = $book->author;
        $before = $book->only(['title', 'author', 'isbn', 'category_id', 'publication_year', 'description']);

        $media->deleteArchived($book);

        $auditLogger->record(
            action: 'book.deleted',
            category: AuditActionCategory::Delete,
            module: AuditModule::Catalog,
            description: sprintf('Permanently deleted archived book "%s" by %s.', $bookTitle, $bookAuthor),
            actor: $request->user(),
            subjectType: 'Book',
            subjectId: $bookId,
            subjectLabel: $bookTitle,
            oldValues: $before,
            request: $request,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Book permanently deleted.']);

        return to_route('librarian.books.index', ['archived' => 1, 'search' => $filters['search'] ?? null]);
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

    private function saveBook(Request $request, Book $book): void
    {
        $canManageMedia = $request->user()->isAdmin();
        abort_if(! $canManageMedia && $request->hasAny(['cover_image', 'digital_pdf', 'remove_cover', 'remove_pdf']), 403);

        $rules = [
            'title' => ['required', 'string', 'max:255'],
            'author' => ['required', 'string', 'max:255'],
            'isbn' => ['nullable', 'string', 'max:20', 'regex:/\A[0-9X-]+\z/', Rule::unique(Book::class)->ignore($book->id)],
            'category_id' => ['nullable', 'integer', Rule::exists(BookCategory::class, 'id')],
            'publication_year' => ['nullable', 'integer', 'regex:/\A[0-9]+\z/', 'between:1000,9999'],
            'description' => ['nullable', 'string'],
        ];
        if ($canManageMedia) {
            $rules['cover_image'] = ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'];
            $rules['digital_pdf'] = ['nullable', 'file', 'mimes:pdf', 'max:25600'];
            $rules['remove_cover'] = ['sometimes', 'boolean', Rule::prohibitedIf(! $book->exists)];
            $rules['remove_pdf'] = ['sometimes', 'boolean', Rule::prohibitedIf(! $book->exists)];
        }
        $data = $request->validate($rules, [
            'isbn.regex' => 'Use only digits, hyphens, and uppercase X in the ISBN.',
            'publication_year.regex' => 'Use only digits in the publication year.',
        ]);
        /** @var UploadedFile|null $cover */
        $cover = $data['cover_image'] ?? null;
        /** @var UploadedFile|null $pdf */
        $pdf = $data['digital_pdf'] ?? null;
        $removeCover = (bool) ($data['remove_cover'] ?? false);
        $removePdf = (bool) ($data['remove_pdf'] ?? false);
        unset($data['cover_image'], $data['digital_pdf'], $data['remove_cover'], $data['remove_pdf']);

        if ($removeCover && $cover) {
            throw ValidationException::withMessages(['remove_cover' => 'Choose either removal or a replacement cover.']);
        }
        if ($removePdf && $pdf) {
            throw ValidationException::withMessages(['remove_pdf' => 'Choose either removal or a replacement PDF.']);
        }

        $isNew = ! $book->exists;
        $trackedFields = ['title', 'author', 'isbn', 'category_id', 'publication_year', 'description'];
        $before = $isNew ? [] : $book->only($trackedFields);

        try {
            if ($cover || $pdf || $removeCover || $removePdf) {
                app(CatalogBookMedia::class)->save($book, $data, $request->user(), $cover, $pdf, $removeCover, $removePdf);
            } else {
                $book->fill($data)->save();
            }
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['isbn' => 'That ISBN is already in the catalog.']);
        }

        $auditLogger = app(AuditLogger::class);
        $after = $book->only($trackedFields);
        $mediaMetadata = array_filter([
            'cover_uploaded' => $cover !== null ? $cover->getClientOriginalName() : null,
            'cover_removed' => $removeCover ? true : null,
            'pdf_uploaded' => $pdf !== null ? $pdf->getClientOriginalName() : null,
            'pdf_removed' => $removePdf ? true : null,
        ], fn (mixed $value): bool => $value !== null);

        if ($isNew) {
            $auditLogger->record(
                action: 'book.created',
                category: AuditActionCategory::Create,
                module: AuditModule::Catalog,
                description: sprintf('Created book "%s" by %s.', $book->title, $book->author),
                actor: $request->user(),
                subject: $book,
                subjectLabel: $book->title,
                newValues: $after,
                metadata: $mediaMetadata !== [] ? $mediaMetadata : null,
                request: $request,
            );
        } else {
            $diff = $auditLogger->diffAttributes($before, $after);
            if ($diff['old'] !== [] || $diff['new'] !== [] || $mediaMetadata !== []) {
                $auditLogger->record(
                    action: 'book.updated',
                    category: AuditActionCategory::Update,
                    module: AuditModule::Catalog,
                    description: sprintf('Updated book "%s".', $book->title),
                    actor: $request->user(),
                    subject: $book,
                    subjectLabel: $book->title,
                    oldValues: $diff['old'] !== [] ? $diff['old'] : null,
                    newValues: $diff['new'] !== [] ? $diff['new'] : null,
                    metadata: $mediaMetadata !== [] ? $mediaMetadata : null,
                    request: $request,
                );
            }
        }

        if ($cover !== null || $pdf !== null) {
            $uploadedParts = array_values(array_filter([
                $cover !== null ? 'cover image' : null,
                $pdf !== null ? 'digital PDF' : null,
            ]));
            $auditLogger->record(
                action: 'book.media_uploaded',
                category: AuditActionCategory::Upload,
                module: AuditModule::Catalog,
                description: sprintf('Uploaded %s for "%s".', implode(' and ', $uploadedParts), $book->title),
                actor: $request->user(),
                subject: $book,
                subjectLabel: $book->title,
                metadata: array_filter([
                    'cover_filename' => $cover?->getClientOriginalName(),
                    'cover_size' => $cover?->getSize(),
                    'pdf_filename' => $pdf?->getClientOriginalName(),
                    'pdf_size' => $pdf?->getSize(),
                ], fn (mixed $value): bool => $value !== null),
                request: $request,
            );
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Book saved.']);
    }

    private function saveCategory(Request $request, BookCategory $category): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique(BookCategory::class)->ignore($category->id)],
            'description' => ['nullable', 'string', 'max:255'],
        ]);
        $isNew = ! $category->exists;
        $before = $isNew ? [] : $category->only(['name', 'description']);
        $category->fill($data);
        if ($isNew) {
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

        $auditLogger = app(AuditLogger::class);
        $after = $category->only(['name', 'description']);
        if ($isNew) {
            $auditLogger->record(
                action: 'category.created',
                category: AuditActionCategory::Create,
                module: AuditModule::Categories,
                description: sprintf('Created book category "%s".', $category->name),
                actor: $request->user(),
                subject: $category,
                subjectLabel: $category->name,
                newValues: $after,
                request: $request,
            );
        } else {
            $diff = $auditLogger->diffAttributes($before, $after);
            if ($diff['old'] !== [] || $diff['new'] !== []) {
                $auditLogger->record(
                    action: 'category.updated',
                    category: AuditActionCategory::Update,
                    module: AuditModule::Categories,
                    description: sprintf('Updated book category "%s".', $category->name),
                    actor: $request->user(),
                    subject: $category,
                    subjectLabel: $category->name,
                    oldValues: $diff['old'],
                    newValues: $diff['new'],
                    request: $request,
                );
            }
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Category saved.']);

        return to_route('admin.categories.index');
    }

    private function bookProps(Book $book): array
    {
        $available = $book->is_archived ? 0 : (int) $book->available_copies;
        $hasDigitalCopy = ! $book->is_archived
            && $book->digitalFile !== null
            && $book->digitalFile->existsOnDisk();

        return [
            ...$book->only('id', 'title', 'author', 'isbn', 'category_id', 'publication_year', 'description', 'cover_url', 'is_archived', 'archived_at', 'is_confidential', 'allowed_colleges'),
            'category' => $book->category?->only('id', 'name'),
            'available_copies' => $available,
            'total_copies' => (int) $book->total_copies,
            'availability_status' => $available > 0 ? 'available' : 'unavailable',
            'has_digital_copy' => $hasDigitalCopy,
            'digital_file' => $hasDigitalCopy ? [
                'original_name' => $book->digitalFile->original_name,
                'file_size' => $book->digitalFile->file_size,
                'preview_url' => route('books.preview', $book, absolute: false),
            ] : null,
        ];
    }
}
