<?php

namespace Tests\Feature;

use App\Enums\BorrowingRequestStatus;
use App\Enums\BorrowingTransactionStatus;
use App\Enums\CopyStatus;
use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Book;
use App\Models\BookCategory;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class LibraryWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_administrator_can_change_default_loan_period_for_new_releases(): void
    {
        $administrator = User::factory()->administrator()->create();
        $librarian = User::factory()->librarian()->create();
        $borrower = User::factory()->create();
        $this->actingAs($administrator);
        $settingsUrl = route('admin.settings.borrowing.edit');

        $this->inertiaGet($settingsUrl)->assertJsonPath('props.borrowingPeriodDays', 7);
        $this->actingAs($librarian)->getJson($settingsUrl)->assertForbidden();
        $this->actingAs($administrator)
            ->patchJson(route('admin.settings.borrowing.update'), ['borrowing_period_days' => 0])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('borrowing_period_days');
        $this->patch(route('admin.settings.borrowing.update'), ['borrowing_period_days' => 14])
            ->assertRedirect($settingsUrl)
            ->assertSessionHasNoErrors();

        $book = Book::query()->create(['title' => 'Dynamic Loan Period', 'author' => 'Author']);
        $copy = $book->physicalCopies()->create([
            'accession_number' => 'DYNAMIC-1',
            'status' => CopyStatus::Reserved,
        ]);
        $request = BorrowingRequest::query()->create([
            'user_id' => $borrower->id,
            'book_id' => $book->id,
            'physical_book_copy_id' => $copy->id,
            'status' => BorrowingRequestStatus::Approved,
            'requested_at' => now(),
            'reviewed_by' => $librarian->id,
            'reviewed_at' => now(),
            'pickup_deadline' => now()->addDays(3)->toDateString(),
        ]);

        $this->actingAs($librarian);
        $this->inertiaGet(route('librarian.circulation.index'))
            ->assertJsonPath('props.borrowingDays', 14);
        $this->postJson(route('librarian.requests.release', $request), ['borrowing_days' => 91])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('borrowing_days');
        $this->post(route('librarian.requests.release', $request), ['borrowing_days' => 21])
            ->assertSessionHasNoErrors();

        $loan = BorrowingTransaction::query()->sole();
        $this->assertSame(
            $loan->released_at->copy()->addDays(21)->toDateTimeString(),
            $loan->due_at->toDateTimeString(),
        );
    }

    public function test_catalog_availability_reflects_admin_titles_and_librarian_copy_updates(): void
    {
        $administrator = User::factory()->administrator()->create();
        $librarian = User::factory()->librarian()->create();
        $borrower = User::factory()->create();

        $this->actingAs($administrator)->post(route('admin.categories.store'), ['name' => 'Reference'])
            ->assertRedirect(route('admin.categories.index'))->assertSessionHasNoErrors();
        $category = BookCategory::query()->firstOrFail();
        $this->inertiaGet(route('admin.categories.index'))->assertJsonPath('props.categories.0.id', $category->id);

        $this->post(route('librarian.books.store'), [
            'title' => 'Practical Library Science',
            'author' => 'A. Author',
            'category_id' => $category->id,
            'publication_year' => 2025,
        ])->assertRedirect(route('librarian.books.index'))->assertSessionHasNoErrors();
        $book = Book::query()->firstOrFail();
        $this->inertiaGet(route('librarian.books.create'))->assertJsonPath('props.categories.0.id', $category->id);
        $this->inertiaGet(route('librarian.books.edit', $book))->assertJsonPath('props.book.id', $book->id);
        $this->inertiaGet(route('librarian.books.index'))->assertJsonPath('props.books.data.0.id', $book->id);

        $this->actingAs($librarian);
        $this->inertiaGet(route('librarian.books.index'))
            ->assertJsonPath('props.permissions.canCreate', false)
            ->assertJsonPath('props.permissions.canEdit', false)
            ->assertJsonPath('props.permissions.canArchive', true);
        $this->inertiaGet(route('books.show', $book))
            ->assertJsonPath('props.permissions.canEdit', false)
            ->assertJsonPath('props.permissions.canArchive', true);

        $copiesUrl = route('librarian.books.copies.index', $book);
        $this->post(route('librarian.books.copies.store', $book), ['accession_number' => 'PLP-0042'])
            ->assertRedirect($copiesUrl)->assertSessionHasNoErrors();
        $copy = $book->physicalCopies()->firstOrFail();
        $this->patch(route('librarian.books.copies.update', [$book, $copy]), ['accession_number' => 'PLP-0043'])
            ->assertRedirect($copiesUrl)->assertSessionHasNoErrors();
        $this->inertiaGet($copiesUrl)->assertJsonPath('props.copies.0.accession_number', 'PLP-0043');

        $this->actingAs($borrower);
        $this->inertiaGet(route('books.index', ['search' => 'Library', 'availability' => 'available']))
            ->assertJsonPath('props.books.total', 1)
            ->assertJsonPath('props.books.data.0.available_copies', 1);
        $this->inertiaGet(route('books.show', $book))->assertJsonPath('props.book.availability_status', 'available');
        $this->getJson(route('librarian.books.index'))->assertForbidden();
        $this->getJson(route('librarian.inventory.index'))->assertForbidden();
    }

    public function test_admin_manage_books_search_filters_before_pagination_and_preserves_archived_view(): void
    {
        $administrator = User::factory()->administrator()->create();
        for ($index = 1; $index <= 21; $index++) {
            Book::query()->create(['title' => "Catalog book {$index}", 'author' => 'Author']);
        }
        $archived = Book::query()->create([
            'title' => 'Catalog book archived',
            'author' => 'Author',
            'archived_at' => now(),
        ]);

        $this->actingAs($administrator);
        $this->inertiaGet(route('librarian.books.index', ['search' => 'catalog']))
            ->assertJsonPath('props.books.total', 21)
            ->assertJsonCount(20, 'props.books.data')
            ->assertJsonPath('props.search', 'catalog');
        $this->inertiaGet(route('librarian.books.index', ['search' => 'catalog', 'page' => 2]))
            ->assertJsonCount(1, 'props.books.data');
        $this->inertiaGet(route('librarian.books.index', ['search' => 'book 21']))
            ->assertJsonPath('props.books.data.0.title', 'Catalog book 21');
        $this->inertiaGet(route('librarian.books.index', ['search' => 'missing']))
            ->assertJsonPath('props.books.total', 0);
        $this->inertiaGet(route('librarian.books.index'))
            ->assertJsonPath('props.books.total', 21);
        $this->inertiaGet(route('librarian.books.index', ['search' => 'catalog', 'archived' => 1]))
            ->assertJsonPath('props.books.total', 1)
            ->assertJsonPath('props.books.data.0.id', $archived->id);

        $this->actingAs(User::factory()->librarian()->create());
        $this->inertiaGet(route('librarian.books.index', ['search' => 'missing']))
            ->assertJsonPath('props.books.total', 21);
    }

    public function test_inventory_filters_reserved_copies_and_rejects_mismatched_book_and_copy(): void
    {
        $librarian = User::factory()->librarian()->create();
        $book = Book::query()->create(['title' => 'Book', 'author' => 'Author']);
        $otherBook = Book::query()->create(['title' => 'Other Book', 'author' => 'Author']);
        $copy = $book->physicalCopies()->create(['accession_number' => 'RES-1', 'status' => CopyStatus::Reserved]);

        $this->actingAs($librarian);
        $this->inertiaGet(route('librarian.inventory.index', ['status' => 'reserved', 'condition' => 'good']))
            ->assertJsonPath('props.summary.reserved', 1)
            ->assertJsonPath('props.copies.data.0.id', $copy->id);
        $this->patchJson(route('librarian.books.copies.update', [$otherBook, $copy]), ['accession_number' => 'INVALID'])
            ->assertNotFound();
        $this->assertSame('RES-1', $copy->fresh()->accession_number);
    }

    public function test_archived_book_stays_in_staff_records_and_is_hidden_from_borrower(): void
    {
        $librarian = User::factory()->librarian()->create();
        $borrower = User::factory()->create();
        $book = Book::query()->create(['title' => 'Book', 'author' => 'Author']);

        $this->actingAs($librarian)->delete(route('librarian.books.archive', $book))
            ->assertRedirect(route('librarian.books.index'));
        $this->inertiaGet(route('librarian.books.index', ['archived' => 1]))
            ->assertJsonPath('props.books.data.0.id', $book->id);

        $this->actingAs($borrower)->getJson(route('books.show', $book))->assertNotFound();
        $this->inertiaGet(route('books.index'))->assertJsonPath('props.books.total', 0);
    }

    public function test_physical_loan_workflow_preserves_reservations_ownership_and_returns(): void
    {
        $firstBorrower = User::factory()->create();
        $secondBorrower = User::factory()->create();
        $librarian = User::factory()->librarian()->create();
        $book = Book::query()->create(['title' => 'Physical Book', 'author' => 'Author']);
        $copy = $book->physicalCopies()->create(['accession_number' => 'LOAN-1']);
        $details = route('books.show', $book);

        $this->actingAs($firstBorrower);
        $this->inertiaGet($details)->assertJsonPath('props.borrowing.canRequest', true);
        $this->from($details)->post(route('books.requests.store', $book))->assertSessionHasNoErrors();
        $first = $firstBorrower->borrowingRequests()->firstOrFail();
        $this->postJson(route('books.requests.store', $book))->assertUnprocessable()->assertJsonValidationErrors('request');

        $this->actingAs($secondBorrower)->patchJson(route('borrower.requests.cancel', $first))->assertNotFound();
        $this->from($details)->post(route('books.requests.store', $book))->assertSessionHasNoErrors();
        $second = $secondBorrower->borrowingRequests()->firstOrFail();
        $this->inertiaGet(route('borrower.requests.index'))
            ->assertJsonPath('props.requests.total', 1)
            ->assertJsonPath('props.requests.data.0.id', $second->id);

        $this->actingAs($librarian);
        $queue = route('librarian.requests.index');
        $this->inertiaGet($queue)->assertJsonPath('props.requests.total', 2);
        $this->inertiaGet(route('librarian.requests.index', ['search' => $firstBorrower->student_id]))
            ->assertJsonPath('props.requests.total', 1)
            ->assertJsonPath('props.requests.data.0.id', $first->id);
        $this->from($queue)->post(route('librarian.requests.approve', $first))->assertSessionHasNoErrors();
        $this->assertSame(CopyStatus::Reserved, $copy->fresh()->status);
        $this->postJson(route('librarian.requests.approve', $second))->assertUnprocessable()->assertJsonValidationErrors('request');
        $this->assertSame(BorrowingRequestStatus::Pending, $second->fresh()->status);
        $this->from($queue)->post(route('librarian.requests.reject', $second), ['reason' => 'No other copy available'])
            ->assertSessionHasNoErrors();
        $this->assertSame(BorrowingRequestStatus::Rejected, $second->fresh()->status);

        $circulation = route('librarian.circulation.index');
        $this->inertiaGet($circulation)->assertJsonPath('props.approvedRequests.0.id', $first->id);
        $administrator = User::factory()->administrator()->create();
        $this->actingAs($administrator);
        $this->inertiaGet(route('librarian.circulation.index', ['search' => $firstBorrower->student_id]))
            ->assertJsonPath('props.approvedRequests.0.id', $first->id);
        $this->inertiaGet(route('librarian.circulation.index', ['search' => 'missing']))
            ->assertJsonPath('props.pagination.total', 0);
        $this->inertiaGet($circulation)->assertJsonPath('props.pagination.total', 1);
        $this->actingAs($librarian);
        $this->delete(route('librarian.books.archive', $book))->assertRedirect(route('librarian.books.index'));
        $this->from($circulation)->post(route('librarian.requests.release', $first), ['borrowing_days' => 7])
            ->assertSessionHasNoErrors();
        $loan = BorrowingTransaction::query()->firstOrFail();
        $this->assertSame(CopyStatus::Borrowed, $copy->fresh()->status);
        $this->assertSame(BorrowingRequestStatus::Released, $first->fresh()->status);

        $this->travel(8)->days();
        $overdue = route('librarian.circulation.index', ['tab' => 'return', 'timing' => 'overdue']);
        $this->inertiaGet($overdue)->assertJsonPath('props.activeTransactions.0.transaction_status', 'overdue');
        $this->inertiaGet(route('staff.dashboard'))
            ->assertJsonPath('props.dashboardData.summary.overdue_loans', 1)
            ->assertJsonPath('props.dashboardData.links.overdue', '/librarian/circulation?tab=return&timing=overdue');
        $this->actingAs($administrator);
        $this->inertiaGet(route('librarian.circulation.index', ['tab' => 'return', 'timing' => 'overdue', 'search' => 'loan-1']))
            ->assertJsonPath('props.activeTransactions.0.id', $loan->id);
        $this->inertiaGet(route('librarian.circulation.index', ['tab' => 'return', 'timing' => 'on-time', 'search' => 'Physical Book']))
            ->assertJsonPath('props.pagination.total', 0);
        $this->actingAs($librarian);
        $this->get(route('librarian.overdue.index'))->assertRedirect('/librarian/circulation?tab=return&timing=overdue');
        $returnUrl = route('librarian.transactions.return', $loan);
        $this->from($overdue)->post($returnUrl, ['book_condition' => 'good'])->assertSessionHasNoErrors();
        $this->assertSame(BorrowingTransactionStatus::Returned, $loan->fresh()->status);
        $this->assertSame(CopyStatus::Available, $copy->fresh()->status);
        $this->postJson($returnUrl, ['book_condition' => 'lost'])->assertUnprocessable()->assertJsonValidationErrors('book_condition');
        $this->assertSame(CopyStatus::Available, $copy->fresh()->status);

        $this->actingAs($administrator);
        $this->inertiaGet(route('librarian.requests.index', ['status' => 'released', 'search' => 'Physical Book']))
            ->assertJsonPath('props.requests.total', 1)
            ->assertJsonPath('props.requests.data.0.id', $first->id);
        $this->inertiaGet(route('admin.history.index', ['search' => 'LOAN-1', 'status' => 'returned']))
            ->assertJsonPath('component', 'admin/history/index')
            ->assertJsonPath('props.libraryHistoryUrl', '/admin/history')
            ->assertJsonPath('props.transactions.data.0.borrower.id', $firstBorrower->id);
        $this->inertiaGet(route('admin.reports.borrowing', ['start_date' => now()->toDateString()]))
            ->assertJsonPath('component', 'admin/reports/borrowing')
            ->assertJsonPath('props.reportUrl', '/admin/reports/borrowing')
            ->assertJsonPath('props.totals.released', 0)
            ->assertJsonPath('props.totals.returned', 1)
            ->assertJsonPath('props.rows.data.0.returned', 1);
        $this->inertiaGet(route('admin.reports.inventory', ['status' => 'available']))
            ->assertJsonPath('component', 'admin/reports/inventory')
            ->assertJsonPath('props.reportUrl', '/admin/reports/inventory')
            ->assertJsonPath('props.summary.total', 1)
            ->assertJsonPath('props.rows.data.0.borrowable_copies', 0);
        $this->getJson(route('borrower.history.index'))->assertForbidden();

        $this->actingAs($firstBorrower);
        $this->inertiaGet(route('borrower.requests.index', ['status' => 'released']))
            ->assertJsonPath('props.requests.data.0.transaction.transaction_status', 'returned');
        $this->inertiaGet(route('borrower.history.index'))
            ->assertJsonPath('props.transactions.data.0.id', $loan->id)
            ->assertJsonMissingPath('props.transactions.data.0.borrower');

        $this->actingAs($secondBorrower);
        $this->inertiaGet(route('borrower.history.index'))->assertJsonPath('props.transactions.total', 0);
        foreach ([$secondBorrower, $librarian] as $user) {
            $this->actingAs($user);
            foreach (['admin.history.index', 'admin.reports.borrowing', 'admin.reports.inventory'] as $report) {
                $this->getJson(route($report))->assertForbidden();
            }
        }
        $this->inertiaGet(route('staff.dashboard'))
            ->assertJsonPath('props.libraryHistoryUrl', null)
            ->assertJsonPath('props.borrowingReportUrl', null)
            ->assertJsonPath('props.inventoryReportUrl', null);
        foreach (['/librarian/history', '/librarian/reports/borrowing', '/librarian/reports/inventory'] as $oldUrl) {
            $this->getJson($oldUrl)->assertNotFound();
        }
    }

    public function test_borrower_cancellation_releases_an_approved_copy(): void
    {
        $borrower = User::factory()->create();
        $librarian = User::factory()->librarian()->create();
        $book = Book::query()->create(['title' => 'Book', 'author' => 'Author']);
        $copy = $book->physicalCopies()->create(['accession_number' => 'CANCEL-1']);
        $this->actingAs($borrower)->from(route('books.show', $book))->post(route('books.requests.store', $book))
            ->assertSessionHasNoErrors();
        $request = $borrower->borrowingRequests()->firstOrFail();
        $this->actingAs($librarian)->from(route('librarian.requests.index'))->post(route('librarian.requests.approve', $request))
            ->assertSessionHasNoErrors();

        $this->actingAs($borrower)->from(route('borrower.requests.index'))->patch(route('borrower.requests.cancel', $request))
            ->assertSessionHasNoErrors();
        $this->assertSame(BorrowingRequestStatus::Cancelled, $request->fresh()->status);
        $this->assertSame(CopyStatus::Available, $copy->fresh()->status);
    }

    public function test_borrower_cannot_have_more_than_three_open_requests(): void
    {
        $borrower = User::factory()->create();

        foreach (range(1, 3) as $number) {
            $book = Book::query()->create([
                'title' => 'Policy Book '.$number,
                'author' => 'Author',
            ]);
            $book->physicalCopies()->create(['accession_number' => 'POLICY-'.$number]);

            $this->actingAs($borrower)
                ->post(route('books.requests.store', $book))
                ->assertSessionHasNoErrors();
        }

        $fourthBook = Book::query()->create([
            'title' => 'Policy Book 4',
            'author' => 'Author',
        ]);
        $fourthBook->physicalCopies()->create(['accession_number' => 'POLICY-4']);

        $this->actingAs($borrower)
            ->from(route('books.show', $fourthBook))
            ->post(route('books.requests.store', $fourthBook))
            ->assertSessionHasErrors('request');

        $this->assertSame(3, $borrower->borrowingRequests()->open()->count());
    }

    private function inertiaGet(string $url): TestResponse
    {
        $version = app(HandleInertiaRequests::class)->version(Request::create($url));

        return $this->get($url, ['X-Inertia' => 'true', 'X-Inertia-Version' => $version ?? ''])->assertOk();
    }
}
