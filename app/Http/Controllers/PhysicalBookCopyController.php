<?php

namespace App\Http\Controllers;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\BookCondition;
use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\PhysicalBookCopy;
use App\Services\AuditLogger;
use App\Services\InventoryService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PhysicalBookCopyController extends Controller
{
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
        $copies = PhysicalBookCopy::query()->whereHas('book')->with('book:id,title')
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

    private function saveCopy(Request $request, Book $book, PhysicalBookCopy $copy): RedirectResponse
    {
        $data = $request->validate([
            'accession_number' => ['required', 'string', 'max:50', Rule::unique(PhysicalBookCopy::class)->ignore($copy->id)],
            'repair_flagged' => ['sometimes', 'boolean'],
        ]);

        $isNew = ! $copy->exists;
        $before = $isNew ? [] : [
            'accession_number' => $copy->accession_number,
            'repair_flagged' => $copy->repair_flagged,
        ];

        try {
            $copy->fill($data)->save();
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['accession_number' => 'This accession number already exists.']);
        }

        $auditLogger = app(AuditLogger::class);
        $after = [
            'accession_number' => $copy->accession_number,
            'repair_flagged' => (bool) $copy->repair_flagged,
        ];

        if ($isNew) {
            $auditLogger->record(
                action: 'inventory.copy_created',
                category: AuditActionCategory::Create,
                module: AuditModule::Inventory,
                description: sprintf('Added physical copy %s for "%s".', $copy->accession_number, $book->title),
                actor: $request->user(),
                subject: $copy,
                subjectLabel: sprintf('%s (%s)', $book->title, $copy->accession_number),
                newValues: $after,
                metadata: ['book_id' => $book->id],
                request: $request,
            );
        } else {
            $diff = $auditLogger->diffAttributes($before, $after);
            if ($diff['old'] !== [] || $diff['new'] !== []) {
                $auditLogger->record(
                    action: 'inventory.copy_updated',
                    category: AuditActionCategory::Update,
                    module: AuditModule::Inventory,
                    description: sprintf('Updated physical copy %s for "%s".', $copy->accession_number, $book->title),
                    actor: $request->user(),
                    subject: $copy,
                    subjectLabel: sprintf('%s (%s)', $book->title, $copy->accession_number),
                    oldValues: $diff['old'],
                    newValues: $diff['new'],
                    metadata: ['book_id' => $book->id],
                    request: $request,
                );
            }
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Physical copy saved.']);

        return to_route('librarian.books.copies.index', $book);
    }

    private function copyProps(PhysicalBookCopy $copy, Book $book, bool $editable = false): array
    {
        return [
            ...$copy->only('id', 'accession_number', 'created_at'),
            'book' => ['id' => $book->id, 'title' => $book->title],
            'copy_status' => $copy->status->value,
            'condition' => $copy->condition()->value,
            'repair_flagged' => $copy->repair_flagged,
            'update_url' => $editable ? route('librarian.books.copies.update', [$book, $copy], absolute: false) : null,
        ];
    }
}
