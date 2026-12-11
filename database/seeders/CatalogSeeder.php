<?php

namespace Database\Seeders;

use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\BookCategory;
use App\Models\DigitalBookFile;
use App\Models\PhysicalBookCopy;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $librarianId = User::where('email', 'librarian@plp.edu.ph')->value('id');

        // 1. Book Categories
        $categoryDefinitions = [
            [
                'slug' => 'computer-science',
                'name' => 'Computer Science',
                'description' => 'Programming, software engineering, and algorithms.',
            ],
            [
                'slug' => 'history',
                'name' => 'History',
                'description' => 'Philippine and world history references.',
            ],
            [
                'slug' => 'social-sciences',
                'name' => 'Social Sciences',
                'description' => 'Psychology, sociology, and behavioral studies.',
            ],
            [
                'slug' => 'mathematics',
                'name' => 'Mathematics',
                'description' => 'Discrete mathematics, calculus, and applied statistics.',
            ],
            [
                'slug' => 'business-management',
                'name' => 'Business & Management',
                'description' => 'Accounting, economics, and organizational management.',
            ],
        ];

        $categories = [];
        foreach ($categoryDefinitions as $cat) {
            $categories[$cat['slug']] = BookCategory::updateOrCreate(
                ['slug' => $cat['slug']],
                [
                    'name' => $cat['name'],
                    'description' => $cat['description'],
                ],
            );
        }

        // 2. Centralized Master Catalog Titles
        //    Covers: Both Physical + Digital, Physical Only, Digital Only, and Archived
        $cleanCode = Book::updateOrCreate(
            ['isbn' => '978-0132350884'],
            [
                'category_id' => $categories['computer-science']->id,
                'title' => 'Clean Code',
                'author' => 'Robert C. Martin',
                'publisher' => 'Prentice Hall',
                'publication_year' => 2008,
                'description' => 'A practical guide to writing code that is clear, consistent, and easier to maintain.',
                'cover_image_path' => 'assets/covers/clean_code.jpg',
                'archived_at' => null,
            ],
        );

        $dsa = Book::updateOrCreate(
            ['isbn' => '978-0262033848'],
            [
                'category_id' => $categories['computer-science']->id,
                'title' => 'Data Structures and Algorithms',
                'author' => 'Thomas H. Cormen',
                'publisher' => 'MIT Press',
                'publication_year' => 2009,
                'description' => 'Comprehensive introduction to modern algorithms and data structures.',
                'cover_image_path' => 'assets/covers/dsa.jpg',
                'archived_at' => null,
            ],
        );

        $phHistory = Book::updateOrCreate(
            ['isbn' => '978-9715840002'],
            [
                'category_id' => $categories['history']->id,
                'title' => 'Philippine History',
                'author' => 'Teodoro A. Agoncillo',
                'publisher' => 'C & E Publishing',
                'publication_year' => 1990,
                'description' => 'A foundational history of the Filipino people, events, and movements.',
                'cover_image_path' => 'assets/covers/history.jpg',
                'archived_at' => null,
            ],
        );

        $psychology = Book::updateOrCreate(
            ['isbn' => '978-1305271555'],
            [
                'category_id' => $categories['social-sciences']->id,
                'title' => 'Introduction to Psychology',
                'author' => 'James W. Kalat',
                'publisher' => 'Cengage Learning',
                'publication_year' => 2016,
                'description' => 'Core concepts in modern psychological science. Available as a downloadable digital PDF.',
                'cover_image_path' => 'assets/covers/psych.jpg',
                'archived_at' => null,
            ],
        );

        $discreteMath = Book::updateOrCreate(
            ['isbn' => '978-1259676512'],
            [
                'category_id' => $categories['mathematics']->id,
                'title' => 'Discrete Mathematics and Its Applications',
                'author' => 'Kenneth H. Rosen',
                'publisher' => 'McGraw-Hill Education',
                'publication_year' => 2019,
                'description' => 'Foundations of logic, set theory, combinatorics, and graph theory for computing students.',
                'cover_image_path' => 'assets/covers/discrete.jfif',
                'archived_at' => null,
            ],
        );

        $archivedBook = Book::updateOrCreate(
            ['isbn' => '978-0070000018'],
            [
                'category_id' => $categories['business-management']->id,
                'title' => 'Legacy Accounting Principles',
                'author' => 'Weygandt, Kieso & Kimmel',
                'publisher' => 'Wiley',
                'publication_year' => 1998,
                'description' => 'Superseded edition archived for historical reference only.',
                'cover_image_path' => null,
                'archived_at' => now()->subMonths(3),
            ],
        );

        // 3. Physical Book Copies (multiple copies per title, tracked by accession number)
        $copies = [
            // Clean Code (Both physical & digital)
            ['book_id' => $cleanCode->id, 'accession_number' => 'PLP-0001', 'status' => CopyStatus::Available, 'notes' => 'Shelf CS-A1'],
            ['book_id' => $cleanCode->id, 'accession_number' => 'PLP-0002', 'status' => CopyStatus::Borrowed, 'notes' => 'Shelf CS-A1 (linked to overdue loan)'],
            ['book_id' => $cleanCode->id, 'accession_number' => 'PLP-0003', 'status' => CopyStatus::Available, 'notes' => 'Shelf CS-A1'],

            // Data Structures and Algorithms (Physical only)
            ['book_id' => $dsa->id, 'accession_number' => 'PLP-0010', 'status' => CopyStatus::Borrowed, 'notes' => 'Shelf CS-B2 (linked to active loan)'],
            ['book_id' => $dsa->id, 'accession_number' => 'PLP-0011', 'status' => CopyStatus::Available, 'notes' => 'Shelf CS-B2'],

            // Philippine History (Physical only)
            ['book_id' => $phHistory->id, 'accession_number' => 'PLP-0042', 'status' => CopyStatus::Reserved, 'notes' => 'Hold shelf (approved request awaiting pickup)'],
            ['book_id' => $phHistory->id, 'accession_number' => 'PLP-0043', 'status' => CopyStatus::Damaged, 'notes' => 'Loose spine reported on return'],
            ['book_id' => $phHistory->id, 'accession_number' => 'PLP-0044', 'status' => CopyStatus::Available, 'notes' => 'Shelf HIS-C1'],

            // Discrete Mathematics (Both physical & digital)
            ['book_id' => $discreteMath->id, 'accession_number' => 'PLP-0060', 'status' => CopyStatus::Available, 'notes' => 'Shelf MATH-D1'],
            ['book_id' => $discreteMath->id, 'accession_number' => 'PLP-0061', 'status' => CopyStatus::Lost, 'notes' => 'Reported missing during inventory check'],

            // Archived title copy
            ['book_id' => $archivedBook->id, 'accession_number' => 'PLP-0099', 'status' => CopyStatus::Available, 'notes' => 'Archive storage'],
        ];

        foreach ($copies as $copy) {
            PhysicalBookCopy::updateOrCreate(
                ['accession_number' => $copy['accession_number']],
                [
                    'book_id' => $copy['book_id'],
                    'status' => $copy['status'],
                    'notes' => $copy['notes'],
                ],
            );
        }

        // 4. Digital Book Files (at most ONE downloadable PDF per catalog title)
        $digitalFiles = [
            [
                'book_id' => $cleanCode->id,
                'original_name' => 'clean-code-reference.pdf',
                'file_path' => 'book-pdfs/clean-code-reference.pdf',
                'mime_type' => 'application/pdf',
                'file_size' => 4_820_512,
                'uploaded_by' => $librarianId,
            ],
            [
                'book_id' => $psychology->id,
                'original_name' => 'introduction-to-psychology.pdf',
                'file_path' => 'book-pdfs/introduction-to-psychology.pdf',
                'mime_type' => 'application/pdf',
                'file_size' => 7_340_032,
                'uploaded_by' => $librarianId,
            ],
            [
                'book_id' => $discreteMath->id,
                'original_name' => 'discrete-mathematics-and-applications.pdf',
                'file_path' => 'book-pdfs/discrete-mathematics-and-applications.pdf',
                'mime_type' => 'application/pdf',
                'file_size' => 9_154_200,
                'uploaded_by' => $librarianId,
            ],
        ];

        foreach ($digitalFiles as $file) {
            $fileSize = Storage::disk('local')->exists($file['file_path'])
                ? Storage::disk('local')->size($file['file_path'])
                : $file['file_size'];

            DigitalBookFile::updateOrCreate(
                ['book_id' => $file['book_id']],
                [
                    'original_name' => $file['original_name'],
                    'file_path' => $file['file_path'],
                    'mime_type' => $file['mime_type'],
                    'file_size' => $fileSize,
                    'uploaded_by' => $file['uploaded_by'],
                ],
            );
        }
    }
}
