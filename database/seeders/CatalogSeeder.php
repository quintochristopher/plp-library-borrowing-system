<?php

namespace Database\Seeders;

use App\Enums\College;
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
                'slug' => 'information-technology',
                'name' => 'Information Technology',
                'description' => 'Enterprise IT management, systems analysis, and infrastructure.',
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
                'description' => 'Discrete mathematics, algebra, calculus, and applied statistics.',
            ],
            [
                'slug' => 'business-management',
                'name' => 'Business & Management',
                'description' => 'Accounting, entrepreneurship, marketing, and organizational management.',
            ],
            [
                'slug' => 'hospitality-management',
                'name' => 'Hospitality Management',
                'description' => 'International hospitality, hotel operations, and tourism management.',
            ],
            [
                'slug' => 'nursing',
                'name' => 'Nursing',
                'description' => 'Clinical fundamentals, patient care, and medical-surgical nursing.',
            ],
            [
                'slug' => 'education',
                'name' => 'Education',
                'description' => 'Educational psychology, pedagogy, and instructional design.',
            ],
            [
                'slug' => 'literature-language',
                'name' => 'Literature & Language',
                'description' => 'English and Filipino literature, linguistics, and academic communication.',
            ],
            [
                'slug' => 'electronics-engineering',
                'name' => 'Electronics Engineering',
                'description' => 'Electronic devices, circuit theory, and microelectronic systems.',
            ],
            [
                'slug' => 'confidential-restricted',
                'name' => 'Confidential / Restricted',
                'description' => 'Restricted institutional records accessible only to authorized personnel.',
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

        // 2. Existing Core Seeded Catalog Titles (preserved for borrowing & analytics seeders)
        $cleanCode = Book::withTrashed()->updateOrCreate(
            ['isbn' => '978-0132350884'],
            [
                'category_id' => $categories['computer-science']->id,
                'title' => 'Clean Code',
                'author' => 'Robert C. Martin',
                'publisher' => 'Prentice Hall',
                'publication_year' => 2008,
                'description' => 'A practical guide to writing code that is clear, consistent, and easier to maintain.',
                'cover_image_path' => 'book-covers/clean_code.jpg',
                'allowed_colleges' => [College::CCS->value],
                'archived_at' => null,
            ],
        );

        $dsa = Book::withTrashed()->updateOrCreate(
            ['isbn' => '978-0262033848'],
            [
                'category_id' => $categories['computer-science']->id,
                'title' => 'Data Structures and Algorithms',
                'author' => 'Thomas H. Cormen',
                'publisher' => 'MIT Press',
                'publication_year' => 2009,
                'description' => 'Comprehensive introduction to modern algorithms and data structures.',
                'cover_image_path' => 'book-covers/dsa.jpg',
                'allowed_colleges' => [College::CCS->value],
                'archived_at' => null,
            ],
        );

        $phHistory = Book::withTrashed()->updateOrCreate(
            ['isbn' => '978-9715840002'],
            [
                'category_id' => $categories['history']->id,
                'title' => 'Philippine History',
                'author' => 'Teodoro A. Agoncillo',
                'publisher' => 'C & E Publishing',
                'publication_year' => 1990,
                'description' => 'A foundational history of the Filipino people, events, and movements.',
                'cover_image_path' => 'book-covers/history.jpg',
                'allowed_colleges' => [College::CAS->value, College::COED->value],
                'archived_at' => null,
            ],
        );

        $psychology = Book::withTrashed()->updateOrCreate(
            ['isbn' => '978-1305271555'],
            [
                'category_id' => $categories['social-sciences']->id,
                'title' => 'Introduction to Psychology',
                'author' => 'James W. Kalat',
                'publisher' => 'Cengage Learning',
                'publication_year' => 2016,
                'description' => 'Core concepts in modern psychological science. Available as a downloadable digital PDF.',
                'cover_image_path' => 'book-covers/psych.jpg',
                'allowed_colleges' => [College::CAS->value, College::CON->value, College::COED->value],
                'archived_at' => null,
            ],
        );

        $discreteMath = Book::withTrashed()->updateOrCreate(
            ['isbn' => '978-1259676512'],
            [
                'category_id' => $categories['mathematics']->id,
                'title' => 'Discrete Mathematics and Its Applications',
                'author' => 'Kenneth H. Rosen',
                'publisher' => 'McGraw-Hill Education',
                'publication_year' => 2019,
                'description' => 'Foundations of logic, set theory, combinatorics, and graph theory for BSCS and computing students.',
                'cover_image_path' => 'book-covers/discrete.jfif',
                'allowed_colleges' => [College::CCS->value, College::COE->value],
                'archived_at' => null,
            ],
        );

        $archivedBook = Book::withTrashed()->updateOrCreate(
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

        // 3. Physical Book Copies for Core Titles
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

        // 4. Digital Book Files for Core Titles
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

        // 5. Expanded Program-Specific & Confidential Academic Collection
        //    (Discrete Mathematics and Its Applications is already seeded above.)
        $programBooks = [
            // College of Computer Studies — BSIT
            [
                'slug' => 'information-technology-for-management',
                'program' => 'BSIT',
                'category' => 'information-technology',
                'isbn' => '978-1118890790',
                'title' => 'Information Technology for Management',
                'author' => 'Efraim Turban, Carol Pollard & Gregory Wood',
                'publisher' => 'Wiley',
                'publication_year' => 2018,
                'description' => 'BSIT reference covering digital strategies, enterprise systems, and IT governance for modern organizations.',
                'confidential' => false,
            ],
            [
                'slug' => 'systems-analysis-and-design',
                'program' => 'BSIT',
                'category' => 'information-technology',
                'isbn' => '978-1119496489',
                'title' => 'Systems Analysis and Design',
                'author' => 'Alan Dennis, Barbara Wixom & Roberta Roth',
                'publisher' => 'Wiley',
                'publication_year' => 2018,
                'description' => 'BSIT core textbook on requirements modeling, system architecture, and agile implementation workflows.',
                'confidential' => false,
            ],

            // College of Computer Studies — BSCS
            [
                'slug' => 'introduction-to-algorithms',
                'program' => 'BSCS',
                'category' => 'computer-science',
                'isbn' => '978-0262046305',
                'title' => 'Introduction to Algorithms',
                'author' => 'Thomas H. Cormen et al.',
                'publisher' => 'MIT Press',
                'publication_year' => 2022,
                'description' => 'BSCS standard reference on algorithm design, complexity analysis, graph algorithms, and data structures.',
                'confidential' => false,
            ],

            // College of Business and Accountancy — BSBA
            [
                'slug' => 'principles-of-management',
                'program' => 'BSBA',
                'category' => 'business-management',
                'isbn' => '978-0134527604',
                'title' => 'Principles of Management',
                'author' => 'Stephen P. Robbins & Mary Coulter',
                'publisher' => 'Pearson',
                'publication_year' => 2018,
                'description' => 'BSBA foundational text on planning, organizing, leading, and controlling organizational performance.',
                'confidential' => false,
            ],
            [
                'slug' => 'marketing-management',
                'program' => 'BSBA',
                'category' => 'business-management',
                'isbn' => '978-0133856460',
                'title' => 'Marketing Management',
                'author' => 'Philip Kotler & Kevin Lane Keller',
                'publisher' => 'Pearson',
                'publication_year' => 2016,
                'description' => 'BSBA reference on strategic marketing, brand positioning, consumer behavior, and market analytics.',
                'confidential' => false,
            ],

            // College of Business and Accountancy — BSENT
            [
                'slug' => 'entrepreneurship-successfully-launching-new-ventures',
                'program' => 'BSENT',
                'category' => 'business-management',
                'isbn' => '978-0134729534',
                'title' => 'Entrepreneurship: Successfully Launching New Ventures',
                'author' => 'Bruce R. Barringer & R. Duane Ireland',
                'publisher' => 'Pearson',
                'publication_year' => 2019,
                'description' => 'BSENT guide to feasibility analysis, business model design, venture financing, and growth strategies.',
                'confidential' => false,
            ],
            [
                'slug' => 'the-lean-startup',
                'program' => 'BSENT',
                'category' => 'business-management',
                'isbn' => '978-0307887894',
                'title' => 'The Lean Startup',
                'author' => 'Eric Ries',
                'publisher' => 'Crown Business',
                'publication_year' => 2011,
                'description' => 'BSENT reference on validated learning, rapid experimentation, and iterative product development.',
                'confidential' => false,
            ],

            // College of Business and Accountancy — BSA
            [
                'slug' => 'financial-accounting',
                'program' => 'BSA',
                'category' => 'business-management',
                'isbn' => '978-1119594598',
                'title' => 'Financial Accounting',
                'author' => 'Jerry J. Weygandt, Paul D. Kimmel & Donald E. Kieso',
                'publisher' => 'Wiley',
                'publication_year' => 2020,
                'description' => 'BSA core accounting reference covering financial statements, accounting cycles, and reporting standards.',
                'confidential' => false,
            ],
            [
                'slug' => 'cost-accounting-a-managerial-emphasis',
                'program' => 'BSA',
                'category' => 'business-management',
                'isbn' => '978-0134475585',
                'title' => 'Cost Accounting: A Managerial Emphasis',
                'author' => 'Charles T. Horngren et al.',
                'publisher' => 'Pearson',
                'publication_year' => 2018,
                'description' => 'BSA textbook on cost behavior, budgeting, variance analysis, and managerial decision accounting.',
                'confidential' => false,
            ],

            // College of International Hospitality and Management — BSHM
            [
                'slug' => 'introduction-to-hospitality',
                'program' => 'BSHM',
                'category' => 'hospitality-management',
                'isbn' => '978-0135209813',
                'title' => 'Introduction to Hospitality',
                'author' => 'John R. Walker',
                'publisher' => 'Pearson',
                'publication_year' => 2020,
                'description' => 'BSHM overview of lodging, food and beverage operations, tourism, and event management.',
                'confidential' => false,
            ],
            [
                'slug' => 'hospitality-management-an-introduction',
                'program' => 'BSHM',
                'category' => 'hospitality-management',
                'isbn' => '978-1446267455',
                'title' => 'Hospitality Management: An Introduction',
                'author' => 'Roy C. Wood',
                'publisher' => 'SAGE Publications',
                'publication_year' => 2015,
                'description' => 'BSHM textbook examining service operations, hospitality leadership, and international industry trends.',
                'confidential' => false,
            ],

            // College of Nursing — BSN
            [
                'slug' => 'fundamentals-of-nursing',
                'program' => 'BSN',
                'category' => 'nursing',
                'isbn' => '978-0323677721',
                'title' => 'Fundamentals of Nursing',
                'author' => 'Patricia A. Potter et al.',
                'publisher' => 'Elsevier',
                'publication_year' => 2021,
                'description' => 'BSN foundational clinical guide to nursing processes, patient safety, and evidence-based care.',
                'confidential' => false,
            ],
            [
                'slug' => 'medical-surgical-nursing',
                'program' => 'BSN',
                'category' => 'nursing',
                'isbn' => '978-0323551496',
                'title' => 'Medical-Surgical Nursing',
                'author' => 'Sharon L. Lewis et al.',
                'publisher' => 'Elsevier',
                'publication_year' => 2020,
                'description' => 'BSN clinical reference on assessment and management of acute and chronic adult health conditions.',
                'confidential' => false,
            ],

            // College of Education — BEED
            [
                'slug' => 'educational-psychology',
                'program' => 'BEED',
                'category' => 'education',
                'isbn' => '978-0134774329',
                'title' => 'Educational Psychology',
                'author' => 'Anita Woolfolk',
                'publisher' => 'Pearson',
                'publication_year' => 2019,
                'description' => 'BEED core text on child cognitive development, classroom motivation, and inclusive learning strategies.',
                'confidential' => false,
            ],
            [
                'slug' => 'the-art-and-science-of-teaching',
                'program' => 'BEED',
                'category' => 'education',
                'isbn' => '978-1416605713',
                'title' => 'The Art and Science of Teaching',
                'author' => 'Robert J. Marzano',
                'publisher' => 'ASCD',
                'publication_year' => 2007,
                'description' => 'BEED framework for effective classroom instruction, formative assessment, and student engagement.',
                'confidential' => false,
            ],

            // College of Education — BSED English
            [
                'slug' => 'the-norton-introduction-to-literature',
                'program' => 'BSED-ENG',
                'category' => 'literature-language',
                'isbn' => '978-0393664942',
                'title' => 'The Norton Introduction to Literature',
                'author' => 'Kelly J. Mays',
                'publisher' => 'W. W. Norton & Company',
                'publication_year' => 2019,
                'description' => 'BSED English anthology and critical guide to fiction, poetry, drama, and literary analysis.',
                'confidential' => false,
            ],
            [
                'slug' => 'an-introduction-to-language',
                'program' => 'BSED-ENG',
                'category' => 'literature-language',
                'isbn' => '978-1337559577',
                'title' => 'An Introduction to Language',
                'author' => 'Victoria Fromkin, Robert Rodman & Nina Hyams',
                'publisher' => 'Cengage Learning',
                'publication_year' => 2018,
                'description' => 'BSED English textbook introducing phonetics, syntax, semantics, and sociolinguistics.',
                'confidential' => false,
            ],

            // College of Education — BSED Filipino
            [
                'slug' => 'komunikasyon-sa-akademikong-filipino',
                'program' => 'BSED-FIL',
                'category' => 'literature-language',
                'isbn' => '978-9710190011',
                'title' => 'Komunikasyon sa Akademikong Filipino',
                'author' => 'Lydia M. Lontoc et al.',
                'publisher' => 'Mutya Publishing House',
                'publication_year' => 2014,
                'description' => 'BSED Filipino reference on academic Filipino discourse, rhetoric, and language proficiency.',
                'confidential' => false,
            ],
            [
                'slug' => 'ang-mga-ibong-mandaragit',
                'program' => 'BSED-FIL',
                'category' => 'literature-language',
                'isbn' => '978-9715420013',
                'title' => 'Ang Mga Ibong Mandaragit',
                'author' => 'Amado V. Hernandez',
                'publisher' => 'International Graphic Service',
                'publication_year' => 1969,
                'description' => 'BSED Filipino classic socio-political novel in Philippine literature.',
                'confidential' => false,
            ],

            // College of Education — BSED Mathematics
            [
                'slug' => 'college-algebra',
                'program' => 'BSED-MATH',
                'category' => 'mathematics',
                'isbn' => '978-0134469164',
                'title' => 'College Algebra',
                'author' => 'Robert F. Blitzer',
                'publisher' => 'Pearson',
                'publication_year' => 2018,
                'description' => 'BSED Mathematics reference covering functions, polynomials, matrices, and algebraic modeling.',
                'confidential' => false,
            ],
            [
                'slug' => 'elementary-statistics',
                'program' => 'BSED-MATH',
                'category' => 'mathematics',
                'isbn' => '978-0134462455',
                'title' => 'Elementary Statistics',
                'author' => 'Mario F. Triola',
                'publisher' => 'Pearson',
                'publication_year' => 2018,
                'description' => 'BSED Mathematics textbook on probability, hypothesis testing, correlation, and statistical inference.',
                'confidential' => false,
            ],

            // College of Arts and Sciences — BSPsych
            [
                'slug' => 'psychology-myers-dewall',
                'program' => 'BSPSYCH',
                'category' => 'social-sciences',
                'isbn' => '978-1319132101',
                'title' => 'Psychology',
                'author' => 'David G. Myers & C. Nathan DeWall',
                'publisher' => 'Worth Publishers',
                'publication_year' => 2021,
                'description' => 'BSPsych comprehensive reference on neuroscience, perception, learning, personality, and social psychology.',
                'confidential' => false,
            ],
            [
                'slug' => 'abnormal-psychology',
                'program' => 'BSPSYCH',
                'category' => 'social-sciences',
                'isbn' => '978-1319066949',
                'title' => 'Abnormal Psychology',
                'author' => 'Ronald J. Comer & Jonathan S. Comer',
                'publisher' => 'Worth Publishers',
                'publication_year' => 2018,
                'description' => 'BSPsych textbook exploring psychological disorders, clinical assessment, and therapeutic interventions.',
                'confidential' => false,
            ],

            // College of Engineering — BSECE
            [
                'slug' => 'electronic-devices-and-circuit-theory',
                'program' => 'BSECE',
                'category' => 'electronics-engineering',
                'isbn' => '978-0132622264',
                'title' => 'Electronic Devices and Circuit Theory',
                'author' => 'Robert L. Boylestad & Louis Nashelsky',
                'publisher' => 'Pearson',
                'publication_year' => 2013,
                'description' => 'BSECE core text on semiconductor diodes, BJTs, FETs, amplifiers, and circuit analysis.',
                'confidential' => false,
            ],
            [
                'slug' => 'microelectronic-circuits',
                'program' => 'BSECE',
                'category' => 'electronics-engineering',
                'isbn' => '978-0190853464',
                'title' => 'Microelectronic Circuits',
                'author' => 'Adel S. Sedra & Kenneth C. Smith',
                'publisher' => 'Oxford University Press',
                'publication_year' => 2020,
                'description' => 'BSECE reference on analog and digital integrated circuits, MOSFETs, and operational amplifiers.',
                'confidential' => false,
            ],

            // Confidential Books (Restricted — hidden from public catalog via archived_at and no borrowable physical copies)
            [
                'slug' => 'institutional-strategic-development-and-financial-records',
                'program' => 'CONFIDENTIAL',
                'category' => 'confidential-restricted',
                'isbn' => '978-9719900010',
                'title' => 'Institutional Strategic Development and Financial Records',
                'author' => 'Office of the University Administration',
                'publisher' => 'Pamantasan ng Lungsod ng Pasig',
                'publication_year' => 2025,
                'description' => 'CONFIDENTIAL — Restricted institutional planning and financial records. Hidden from the public catalog; authorized personnel only.',
                'confidential' => true,
            ],
            [
                'slug' => 'student-psychological-assessment-and-clinical-case-records',
                'program' => 'CONFIDENTIAL',
                'category' => 'confidential-restricted',
                'isbn' => '978-9719900027',
                'title' => 'Student Psychological Assessment and Clinical Case Records',
                'author' => 'Guidance and Counseling Department',
                'publisher' => 'Pamantasan ng Lungsod ng Pasig',
                'publication_year' => 2025,
                'description' => 'CONFIDENTIAL — Restricted clinical and psychological case records. Hidden from the public catalog; authorized personnel only.',
                'confidential' => true,
            ],
        ];

        $programCollegeMap = [
            'BSIT' => [College::CCS->value],
            'BSCS' => [College::CCS->value],
            'BSBA' => [College::CBA->value],
            'BSENT' => [College::CBA->value],
            'BSA' => [College::CBA->value],
            'BSHM' => [College::CIHM->value],
            'BSN' => [College::CON->value],
            'BEED' => [College::COED->value],
            'BSED-ENG' => [College::COED->value],
            'BSED-FIL' => [College::COED->value],
            'BSED-MATH' => [College::COED->value],
            'BSPSYCH' => [College::CAS->value],
            'BSECE' => [College::COE->value],
        ];

        $accessionCounter = 101;

        foreach ($programBooks as $item) {
            $coverPath = 'book-covers/'.$item['slug'].'.png';
            $pdfPath = 'book-pdfs/'.$item['slug'].'.pdf';
            $allowedColleges = $item['confidential']
                ? null
                : ($programCollegeMap[$item['program']] ?? null);

            $book = Book::withTrashed()->updateOrCreate(
                ['isbn' => $item['isbn']],
                [
                    'category_id' => $categories[$item['category']]->id,
                    'title' => $item['title'],
                    'author' => $item['author'],
                    'publisher' => $item['publisher'],
                    'publication_year' => $item['publication_year'],
                    'description' => $item['description'],
                    'cover_image_path' => $coverPath,
                    'allowed_colleges' => $allowedColleges,
                    'is_confidential' => $item['confidential'],
                    'archived_at' => null,
                ],
            );

            // Seed 2 available physical copies for each public program book (none for confidential records).
            if (! $item['confidential']) {
                for ($copyIndex = 1; $copyIndex <= 2; $copyIndex++) {
                    $accession = sprintf('PLP-%04d', $accessionCounter++);
                    PhysicalBookCopy::updateOrCreate(
                        ['accession_number' => $accession],
                        [
                            'book_id' => $book->id,
                            'status' => CopyStatus::Available,
                            'notes' => sprintf('Shelf %s-C%d', $item['program'], $copyIndex),
                        ],
                    );
                }
            }

            // Ensure a valid dummy PDF containing the book title exists on the local disk.
            if (! Storage::disk('local')->exists($pdfPath)) {
                Storage::disk('local')->put($pdfPath, $this->buildDummyPdf($item['title']));
            }

            DigitalBookFile::updateOrCreate(
                ['book_id' => $book->id],
                [
                    'original_name' => $item['slug'].'.pdf',
                    'file_path' => $pdfPath,
                    'mime_type' => 'application/pdf',
                    'file_size' => Storage::disk('local')->size($pdfPath),
                    'uploaded_by' => $librarianId,
                ],
            );
        }
    }

    /**
     * Build a minimal valid PDF 1.4 document containing only the book title text.
     */
    private function buildDummyPdf(string $title): string
    {
        $escapedTitle = str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $title);
        $stream = "BT\n/F1 18 Tf\n72 720 Td\n({$escapedTitle}) Tj\nET\n";
        $streamLength = strlen($stream);

        $objects = [
            "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
            "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
            "4 0 obj\n<< /Length {$streamLength} >>\nstream\n{$stream}endstream\nendobj\n",
            "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        ];

        $pdf = "%PDF-1.4\n";
        $offsets = [0];

        foreach ($objects as $object) {
            $offsets[] = strlen($pdf);
            $pdf .= $object;
        }

        $xrefOffset = strlen($pdf);
        $pdf .= "xref\n0 ".(count($objects) + 1)."\n";
        $pdf .= "0000000000 65535 f \n";
        for ($i = 1; $i <= count($objects); $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }

        $pdf .= "trailer\n<< /Size ".(count($objects) + 1)." /Root 1 0 R >>\nstartxref\n{$xrefOffset}\n%%EOF\n";

        return $pdf;
    }
}
