<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Physical inventory: one row per physical copy of a catalog title.
     *
     * A title may have many copies; each copy is tracked individually by its
     * accession number so circulation knows exactly which copy is out.
     */
    public function up(): void
    {
        Schema::create('physical_book_copies', function (Blueprint $table) {
            $table->id();

            // Parent catalog title. Copies are removed with the title, but the
            // RESTRICT foreign keys from borrowing tables block deleting any copy
            // (and therefore any title) that already has circulation history.
            $table->foreignId('book_id')
                ->constrained('books')
                ->cascadeOnDelete();

            // Unique library accession / barcode number (e.g., PLP-0042)
            $table->string('accession_number', 50)->unique();

            // Circulation status of this copy
            //   available -> on the shelf, can be reserved for a request
            //   reserved  -> held for an approved request awaiting pickup
            //   borrowed  -> released to a borrower (active loan)
            //   damaged   -> out of circulation (returned damaged / found damaged)
            //   lost      -> out of circulation (reported lost)
            $table->enum('status', ['available', 'reserved', 'borrowed', 'damaged', 'lost'])
                ->default('available');

            // Optional staff notes (shelf location, damage details, etc.)
            $table->string('notes')->nullable();

            $table->timestamps();

            // Fast "available copies of book X" lookups for the catalog
            $table->index(['book_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('physical_book_copies');
    }
};
