<?php

namespace Tests\Feature;

use App\Enums\AccountStatus;
use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\AuditStatus;
use App\Enums\BookCondition;
use App\Enums\CopyStatus;
use App\Enums\RoleName;
use App\Models\AuditLog;
use App\Models\Book;
use App\Models\BookCategory;
use App\Models\DigitalBookFile;
use App\Models\PhysicalBookCopy;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\BorrowingService;
use App\Services\DigitalBorrowingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use LogicException;
use Tests\TestCase;

class AuditTrailTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    public function test_only_authorized_administrators_can_access_audit_trail_page(): void
    {
        $this->get(route('admin.audit-trail.index'))
            ->assertRedirect(route('login'));

        $borrower = User::factory()->create();
        $this->actingAs($borrower)
            ->get(route('admin.audit-trail.index'))
            ->assertForbidden();

        $librarian = User::factory()->librarian()->create();
        $this->actingAs($librarian)
            ->get(route('admin.audit-trail.index'))
            ->assertForbidden();

        $admin = User::factory()->administrator()->create();
        $this->actingAs($admin)
            ->get(route('admin.audit-trail.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/audit-trail/index')
                ->where('capabilities.canViewAuditLogs', true)
                ->where('auditTrailUrl', route('admin.audit-trail.index', absolute: false))
                ->has('logs.data')
                ->has('options.modules')
                ->has('options.categories')
                ->has('options.statuses')
                ->has('summary')
            );
    }

    public function test_audit_log_records_are_immutable(): void
    {
        $admin = User::factory()->administrator()->create();
        $log = app(AuditLogger::class)->record(
            action: 'book.created',
            category: AuditActionCategory::Create,
            module: AuditModule::Catalog,
            description: 'Created sample book.',
            actor: $admin,
        );

        $this->assertNotNull($log);

        $this->expectException(LogicException::class);
        $log->update(['description' => 'Tampered description']);
    }

    public function test_audit_log_records_cannot_be_deleted(): void
    {
        $admin = User::factory()->administrator()->create();
        $log = app(AuditLogger::class)->record(
            action: 'book.created',
            category: AuditActionCategory::Create,
            module: AuditModule::Catalog,
            description: 'Created sample book.',
            actor: $admin,
        );

        $this->assertNotNull($log);

        $this->expectException(LogicException::class);
        $log->delete();
    }

    public function test_audit_logger_strips_sensitive_keys_from_payloads(): void
    {
        $admin = User::factory()->administrator()->create();

        $log = app(AuditLogger::class)->record(
            action: 'account.updated',
            category: AuditActionCategory::Update,
            module: AuditModule::Accounts,
            description: 'Updated account.',
            actor: $admin,
            oldValues: [
                'name' => 'Old Name',
                'password' => 'secret-old',
                'remember_token' => 'tok-old',
            ],
            newValues: [
                'name' => 'New Name',
                'password' => 'secret-new',
                'two_factor_secret' => '2fa-secret',
            ],
            metadata: [
                'reason' => 'Routine update',
                'api_key' => 'do-not-store',
                'nested' => [
                    'safe' => 'ok',
                    'access_token' => 'nope',
                ],
            ],
        );

        $this->assertNotNull($log);
        $this->assertSame(['name' => 'Old Name'], $log->old_values);
        $this->assertSame(['name' => 'New Name'], $log->new_values);
        $this->assertSame([
            'reason' => 'Routine update',
            'nested' => ['safe' => 'ok'],
        ], $log->metadata);
    }

    public function test_authentication_login_failed_login_and_logout_are_logged(): void
    {
        $user = User::factory()->create([
            'email' => 'student@plpasig.edu.ph',
        ]);

        // Failed login
        $this->post(route('login.store'), [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertSessionHasErrors('email');

        $failedLog = AuditLog::query()->where('action', 'auth.login_failed')->latest('id')->first();
        $this->assertNotNull($failedLog);
        $this->assertSame(AuditStatus::Failed, $failedLog->status);
        $this->assertSame(AuditModule::Authentication, $failedLog->module);
        $this->assertSame($user->email, $failedLog->actor_email);
        $this->assertStringNotContainsString('wrong-password', json_encode($failedLog->toArray()) ?: '');

        // Successful login
        $this->post(route('login.store'), [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('dashboard'));

        $loginLog = AuditLog::query()->where('action', 'auth.login')->latest('id')->first();
        $this->assertNotNull($loginLog);
        $this->assertSame($user->id, $loginLog->user_id);
        $this->assertSame(AuditStatus::Success, $loginLog->status);

        // Logout
        $this->post(route('logout'))->assertRedirect('/');

        $logoutLog = AuditLog::query()->where('action', 'auth.logout')->latest('id')->first();
        $this->assertNotNull($logoutLog);
        $this->assertSame($user->id, $logoutLog->user_id);
        $this->assertSame(AuditActionCategory::Auth, $logoutLog->action_category);
    }

    public function test_catalog_category_and_inventory_crud_and_archive_actions_are_logged(): void
    {
        $admin = User::factory()->administrator()->create();
        $librarian = User::factory()->librarian()->create();

        // Category create & update
        $this->actingAs($admin)->post(route('admin.categories.store'), [
            'name' => 'Computer Science',
            'description' => 'CS textbooks',
        ])->assertRedirect(route('admin.categories.index'));

        $category = BookCategory::query()->where('name', 'Computer Science')->sole();
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'category.created',
            'module' => AuditModule::Categories->value,
            'subject_id' => (string) $category->id,
        ]);

        $this->actingAs($admin)->put(route('admin.categories.update', $category), [
            'name' => 'Computing Sciences',
            'description' => 'CS textbooks',
        ])->assertRedirect(route('admin.categories.index'));

        $categoryUpdateLog = AuditLog::query()->where('action', 'category.updated')->latest('id')->first();
        $this->assertNotNull($categoryUpdateLog);
        $this->assertSame(['name' => 'Computer Science'], $categoryUpdateLog->old_values);
        $this->assertSame(['name' => 'Computing Sciences'], $categoryUpdateLog->new_values);

        // Book create, update, archive, restore
        $this->actingAs($admin)->post(route('librarian.books.store'), [
            'title' => 'Clean Architecture',
            'author' => 'Robert C. Martin',
            'category_id' => $category->id,
            'publication_year' => '2017',
        ])->assertRedirect(route('librarian.books.index'));

        $book = Book::query()->where('title', 'Clean Architecture')->sole();
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'book.created',
            'module' => AuditModule::Catalog->value,
            'subject_id' => (string) $book->id,
        ]);

        $this->actingAs($admin)->put(route('librarian.books.update', $book), [
            'title' => 'Clean Architecture (Revised)',
            'author' => 'Robert C. Martin',
            'category_id' => (string) $category->id,
            'publication_year' => '2018',
        ])->assertRedirect(route('librarian.books.index'));

        $bookUpdateLog = AuditLog::query()->where('action', 'book.updated')->latest('id')->first();
        $this->assertNotNull($bookUpdateLog);
        $this->assertSame('Clean Architecture', $bookUpdateLog->old_values['title'] ?? null);
        $this->assertSame('Clean Architecture (Revised)', $bookUpdateLog->new_values['title'] ?? null);
        $this->assertArrayNotHasKey('category_id', $bookUpdateLog->old_values ?? []);
        $this->assertArrayNotHasKey('category_id', $bookUpdateLog->new_values ?? []);

        $this->actingAs($admin)->delete(route('librarian.books.archive', $book))
            ->assertRedirect(route('librarian.books.index'));
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'book.archived',
            'action_category' => AuditActionCategory::Archive->value,
            'subject_id' => (string) $book->id,
        ]);

        $this->actingAs($admin)->patch(route('librarian.books.restore', $book))
            ->assertRedirect(route('librarian.books.index', ['archived' => 1]));
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'book.restored',
            'action_category' => AuditActionCategory::Archive->value,
            'subject_id' => (string) $book->id,
        ]);

        // Archive and permanently delete a book without borrowing/usage history
        $disposableBook = Book::query()->create([
            'title' => 'Disposable Manual',
            'author' => 'Test Author',
            'archived_at' => now(),
        ]);

        $this->actingAs($admin)->delete(route('librarian.books.destroy', $disposableBook), [
            'confirmed' => true,
        ])->assertRedirect(route('librarian.books.index', ['archived' => 1]));

        $deleteLog = AuditLog::query()->where('action', 'book.deleted')->latest('id')->first();
        $this->assertNotNull($deleteLog);
        $this->assertSame($admin->id, $deleteLog->user_id);
        $this->assertSame(AuditActionCategory::Delete, $deleteLog->action_category);
        $this->assertSame(AuditModule::Catalog, $deleteLog->module);
        $this->assertSame((string) $disposableBook->id, $deleteLog->subject_id);
        $this->assertSame('Disposable Manual', $deleteLog->old_values['title'] ?? null);

        // Physical copy create & update by librarian
        $this->actingAs($librarian)->post(route('librarian.books.copies.store', $book), [
            'accession_number' => 'ACC-9001',
        ])->assertRedirect(route('librarian.books.copies.index', $book));

        $copy = PhysicalBookCopy::query()->where('accession_number', 'ACC-9001')->sole();
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $librarian->id,
            'action' => 'inventory.copy_created',
            'module' => AuditModule::Inventory->value,
            'subject_id' => (string) $copy->id,
        ]);

        $this->actingAs($librarian)->patch(route('librarian.books.copies.update', [$book, $copy]), [
            'accession_number' => 'ACC-9001',
            'repair_flagged' => true,
        ])->assertRedirect(route('librarian.books.copies.index', $book));

        $copyUpdateLog = AuditLog::query()->where('action', 'inventory.copy_updated')->latest('id')->first();
        $this->assertNotNull($copyUpdateLog);
        $this->assertSame(['repair_flagged' => false], $copyUpdateLog->old_values);
        $this->assertSame(['repair_flagged' => true], $copyUpdateLog->new_values);
    }

    public function test_account_status_role_changes_and_report_exports_are_logged(): void
    {
        $admin = User::factory()->administrator()->create();
        User::factory()->librarian()->create();
        $pendingBorrower = User::factory()->pending()->create(['name' => 'Pending Student']);

        // Approve pending account
        $this->actingAs($admin)->patch(route('admin.accounts.status', $pendingBorrower), [
            'status' => AccountStatus::Active->value,
        ])->assertRedirect();

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'account.approved',
            'action_category' => AuditActionCategory::Approval->value,
            'module' => AuditModule::Accounts->value,
            'subject_id' => (string) $pendingBorrower->id,
        ]);

        // Change role to librarian
        $this->actingAs($admin)->put(route('admin.accounts.update', $pendingBorrower), [
            'name' => $pendingBorrower->name,
            'email' => $pendingBorrower->email,
            'role' => RoleName::Librarian->value,
        ])->assertRedirect(route('admin.accounts.index'));

        $roleLog = AuditLog::query()->where('action', 'account.role_changed')->latest('id')->first();
        $this->assertNotNull($roleLog);
        $this->assertSame(['role' => RoleName::Borrower->value], $roleLog->old_values);
        $this->assertSame(['role' => RoleName::Librarian->value], $roleLog->new_values);

        // Export borrowing report PDF
        $this->actingAs($admin)->get(route('admin.reports.borrowing.pdf'))
            ->assertOk();

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'report.borrowing_exported',
            'action_category' => AuditActionCategory::Export->value,
            'module' => AuditModule::Reports->value,
        ]);
    }

    public function test_physical_and_digital_borrowing_workflows_are_logged(): void
    {
        Storage::fake('local');

        $librarian = User::factory()->librarian()->create();
        $borrower = User::factory()->create();
        $book = Book::query()->create([
            'title' => 'Algorithms',
            'author' => 'CLRS',
        ]);
        PhysicalBookCopy::query()->create([
            'book_id' => $book->id,
            'accession_number' => 'ALG-001',
            'status' => CopyStatus::Available,
        ]);

        Storage::disk('local')->put('book-pdfs/algorithms.pdf', '%PDF-1.4 sample');
        DigitalBookFile::query()->create([
            'book_id' => $book->id,
            'original_name' => 'algorithms.pdf',
            'file_path' => 'book-pdfs/algorithms.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 15,
            'uploaded_by' => $librarian->id,
        ]);

        $borrowingService = app(BorrowingService::class);
        $request = $borrowingService->submitRequest($borrower, $book);
        $borrowingService->approveRequest($request, $librarian);
        $transaction = $borrowingService->releaseBook($request, $librarian);
        $borrowingService->recordReturn($transaction, $librarian, BookCondition::Good, 'Returned cleanly');

        $this->assertDatabaseHas('audit_logs', ['action' => 'borrowing.request_submitted', 'user_id' => $borrower->id]);
        $this->assertDatabaseHas('audit_logs', ['action' => 'borrowing.request_approved', 'user_id' => $librarian->id]);
        $this->assertDatabaseHas('audit_logs', ['action' => 'borrowing.book_released', 'user_id' => $librarian->id]);
        $this->assertDatabaseHas('audit_logs', ['action' => 'borrowing.book_returned', 'user_id' => $librarian->id]);

        $digitalService = app(DigitalBorrowingService::class);
        $digitalRequest = $digitalService->submitRequest($borrower, $book);
        $digitalService->approveRequest($librarian, $digitalRequest, 5);

        $this->assertDatabaseHas('audit_logs', ['action' => 'digital_borrowing.request_submitted', 'user_id' => $borrower->id]);
        $this->assertDatabaseHas('audit_logs', ['action' => 'digital_borrowing.request_approved', 'user_id' => $librarian->id]);
    }

    public function test_audit_trail_supports_search_filtering_and_pagination(): void
    {
        $admin = User::factory()->administrator()->create(['name' => 'Admin One']);
        $librarian = User::factory()->librarian()->create(['name' => 'Librarian Two']);
        $logger = app(AuditLogger::class);

        $logger->record(
            action: 'book.created',
            category: AuditActionCategory::Create,
            module: AuditModule::Catalog,
            description: 'Created Special Reference Manual.',
            actor: $admin,
            subjectType: 'Book',
            subjectId: 101,
            subjectLabel: 'Special Reference Manual',
        );

        $logger->record(
            action: 'auth.login_failed',
            category: AuditActionCategory::Auth,
            module: AuditModule::Authentication,
            description: 'Failed login attempt for locked@example.com.',
            actor: $librarian,
            status: AuditStatus::Failed,
        );

        // Create 22 extra records to verify server-side pagination (20 per page)
        for ($i = 1; $i <= 22; $i++) {
            $logger->record(
                action: 'inventory.copy_created',
                category: AuditActionCategory::Create,
                module: AuditModule::Inventory,
                description: "Added copy #{$i}.",
                actor: $librarian,
            );
        }

        // Unfiltered pagination check
        $this->actingAs($admin)
            ->get(route('admin.audit-trail.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('logs.total', 24)
                ->where('logs.per_page', 20)
                ->where('logs.last_page', 2)
                ->has('logs.data', 20)
                ->where('summary.failed', 1)
            );

        // Search + Module + User filter
        $this->actingAs($admin)
            ->get(route('admin.audit-trail.index', [
                'search' => 'Special Reference',
                'module' => AuditModule::Catalog->value,
                'user_id' => $admin->id,
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('logs.total', 1)
                ->where('logs.data.0.action', 'book.created')
                ->where('logs.data.0.actor_name', 'Admin One')
            );

        // Status filter
        $this->actingAs($admin)
            ->get(route('admin.audit-trail.index', [
                'status' => AuditStatus::Failed->value,
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('logs.total', 1)
                ->where('logs.data.0.action', 'auth.login_failed')
                ->where('logs.data.0.status', 'failed')
            );
    }

    public function test_only_administrators_can_generate_audit_trail_pdf_report_and_export_is_logged(): void
    {
        $reportUrl = route('admin.audit-trail.report');

        $this->get($reportUrl)->assertRedirect(route('login'));

        $borrower = User::factory()->create();
        $this->actingAs($borrower)->get($reportUrl)->assertForbidden();

        $librarian = User::factory()->librarian()->create();
        $this->actingAs($librarian)->get($reportUrl)->assertForbidden();

        $admin = User::factory()->administrator()->create();
        app(AuditLogger::class)->record(
            action: 'book.created',
            category: AuditActionCategory::Create,
            module: AuditModule::Catalog,
            description: 'Created sample title for report.',
            actor: $admin,
        );

        // Download PDF with custom title, range, and sections
        $downloadResponse = $this->actingAs($admin)->get(route('admin.audit-trail.report', [
            'title' => 'Quarterly Audit Review',
            'range' => '30d',
            'disposition' => 'download',
            'sections' => ['executive_summary', 'module_breakdown', 'detailed_records'],
        ]));

        $downloadResponse->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $downloadResponse->headers->get('Content-Type'));
        $this->assertStringContainsString('attachment;', (string) $downloadResponse->headers->get('Content-Disposition'));
        $this->assertStringStartsWith('%PDF-', (string) $downloadResponse->getContent());

        // Inline preview PDF
        $previewResponse = $this->actingAs($admin)->get(route('admin.audit-trail.report', [
            'range' => 'all',
            'disposition' => 'inline',
            'module' => AuditModule::Catalog->value,
        ]));

        $previewResponse->assertOk();
        $this->assertStringContainsString('inline;', (string) $previewResponse->headers->get('Content-Disposition'));

        // Verify both exports were logged in audit_logs
        $this->assertSame(
            2,
            AuditLog::query()
                ->where('user_id', $admin->id)
                ->where('action', 'report.audit_trail_exported')
                ->where('module', AuditModule::Reports->value)
                ->count(),
        );
    }

    public function test_rejected_borrower_account_can_be_reversed_to_pending_or_active(): void
    {
        $admin = User::factory()->administrator()->create();
        $borrower = User::factory()->create([
            'account_status' => AccountStatus::Rejected,
            'rejection_reason' => 'Accidental rejection',
            'account_reviewed_by' => $admin->id,
            'account_reviewed_at' => now(),
        ]);

        // Reverse rejection back to Pending review
        $this->actingAs($admin)->patch(route('admin.accounts.status', $borrower), [
            'status' => AccountStatus::Pending->value,
        ])->assertRedirect();

        $borrower->refresh();
        $this->assertSame(AccountStatus::Pending, $borrower->account_status);
        $this->assertNull($borrower->rejection_reason);
        $this->assertNull($borrower->account_reviewed_by);

        $pendingReversalLog = AuditLog::query()->where('action', 'account.rejection_reversed')->latest('id')->first();
        $this->assertNotNull($pendingReversalLog);
        $this->assertSame(['account_status' => 'rejected'], $pendingReversalLog->old_values);
        $this->assertSame(['account_status' => 'pending'], $pendingReversalLog->new_values);
        $this->assertSame('Accidental rejection', $pendingReversalLog->metadata['previous_rejection_reason'] ?? null);

        // Reject again, then reverse directly to Active
        $this->actingAs($admin)->patch(route('admin.accounts.status', $borrower), [
            'status' => AccountStatus::Rejected->value,
            'rejection_reason' => 'Second accidental rejection',
        ])->assertRedirect();

        $this->actingAs($admin)->patch(route('admin.accounts.status', $borrower), [
            'status' => AccountStatus::Active->value,
        ])->assertRedirect();

        $borrower->refresh();
        $this->assertSame(AccountStatus::Active, $borrower->account_status);
        $this->assertNull($borrower->rejection_reason);

        $activeReversalLog = AuditLog::query()->where('action', 'account.rejection_reversed')->latest('id')->first();
        $this->assertNotNull($activeReversalLog);
        $this->assertSame(['account_status' => 'active'], $activeReversalLog->new_values);
        $this->assertSame('Second accidental rejection', $activeReversalLog->metadata['previous_rejection_reason'] ?? null);
    }
}
