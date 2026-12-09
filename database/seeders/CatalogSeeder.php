<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        // 1. Insert book categories and capture their category_id values
        $csId = DB::table('book_categories')->insertGetId([
            'category_name' => 'Computer Science',
            'description' => 'Programming, software engineering, and algorithms.',
        ], 'category_id');

        $historyId = DB::table('book_categories')->insertGetId([
            'category_name' => 'History',
            'description' => 'Philippine and world history references.',
        ], 'category_id');

        $socialId = DB::table('book_categories')->insertGetId([
            'category_name' => 'Social Sciences',
            'description' => 'Psychology, sociology, and behavioral studies.',
        ], 'category_id');

        // 2. Insert books linked to those categories
        $cleanCodeId = DB::table('books')->insertGetId([
            'category_id' => $csId,
            'title' => 'Clean Code',
            'author' => 'Robert C. Martin',
            'publisher' => 'Prentice Hall',
            'isbn' => '978-0132350884',
            'publication_year' => 2008,
            'description' => 'A practical guide to writing code that is clear, consistent, and easier to maintain.',
            'book_status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ], 'book_id');

        $dsaId = DB::table('books')->insertGetId([
            'category_id' => $csId,
            'title' => 'Data Structures and Algorithms',
            'author' => 'Thomas H. Cormen',
            'publisher' => 'MIT Press',
            'isbn' => '978-0262033848',
            'publication_year' => 2009,
            'description' => 'Comprehensive introduction to modern algorithms and data structures.',
            'book_status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ], 'book_id');

        $phHistoryId = DB::table('books')->insertGetId([
            'category_id' => $historyId,
            'title' => 'Philippine History',
            'author' => 'Teodoro A. Agoncillo',
            'publisher' => 'C & E Publishing',
            'isbn' => '978-9715840002',
            'publication_year' => 1990,
            'description' => 'A foundational history of the Filipino people.',
            'book_status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ], 'book_id');

        $psychId = DB::table('books')->insertGetId([
            'category_id' => $socialId,
            'title' => 'Introduction to Psychology',
            'author' => 'James W. Kalat',
            'publisher' => 'Cengage Learning',
            'isbn' => '978-1305271555',
            'publication_year' => 2016,
            'description' => 'Core concepts in modern psychological science.',
            'book_status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ], 'book_id');

        // 3. Insert physical copies for the physical books
        DB::table('physical_book_copies')->insert([
            [
                'book_id' => $cleanCodeId,
                'accession_number' => 'PLP-0001',
                'copy_status' => 'available',
                'condition' => 'good',
                'created_at' => $now,
            ],
            [
                'book_id' => $cleanCodeId,
                'accession_number' => 'PLP-0002',
                'copy_status' => 'borrowed', // Will be linked to an overdue transaction
                'condition' => 'good',
                'created_at' => $now,
            ],
            [
                'book_id' => $dsaId,
                'accession_number' => 'PLP-0010',
                'copy_status' => 'borrowed', // Will be linked to an active borrowed transaction
                'condition' => 'good',
                'created_at' => $now,
            ],
            [
                'book_id' => $dsaId,
                'accession_number' => 'PLP-0011',
                'copy_status' => 'available',
                'condition' => 'good',
                'created_at' => $now,
            ],
            [
                'book_id' => $phHistoryId,
                'accession_number' => 'PLP-0042',
                'copy_status' => 'available',
                'condition' => 'good',
                'created_at' => $now,
            ],
            [
                'book_id' => $phHistoryId,
                'accession_number' => 'PLP-0043',
                'copy_status' => 'damaged', // Example damaged copy (excluded from available inventory)
                'condition' => 'damaged',
                'created_at' => $now,
            ],
        ]);

        // 4. Insert digital book files (PDFs)
        DB::table('digital_book_files')->insert([
            [
                'book_id' => $psychId,
                'file_name' => 'introduction-to-psychology.pdf',
                'file_path' => 'digital-books/introduction-to-psychology.pdf',
                'file_format' => 'PDF',
                'access_status' => 'available',
                'uploaded_at' => $now,
            ],
            [
                'book_id' => $cleanCodeId,
                'file_name' => 'clean-code-reference.pdf',
                'file_path' => 'digital-books/clean-code-reference.pdf',
                'file_format' => 'PDF',
                'access_status' => 'available',
                'uploaded_at' => $now,
            ],
        ]);
    }
}
