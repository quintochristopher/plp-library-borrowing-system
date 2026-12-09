import { Head } from '@inertiajs/react';
import {
    ArrowLeft,
    Bell,
    BookMarked,
    BookOpen,
    CalendarDays,
    Check,
    ChevronRight,
    FileText,
    Home,
    Moon,
    Search,
    Sun,
    Users,
    X,
} from 'lucide-react';
import { useState, type ButtonHTMLAttributes, type FormEvent } from 'react';

type Screen =
    | 'login'
    | 'dashboard'
    | 'catalog'
    | 'book'
    | 'borrowings'
    | 'reader'
    | 'staff-login'
    | 'staffDashboard'
    | 'requests'
    | 'circulation'
    | 'overdue'
    | 'books'
    | 'borrowers'
    | 'reports'
    | 'profile';

type Book = {
    id: string;
    title: string;
    author: string;
    category: string;
    year: number;
    type: 'Physical' | 'Digital';
    available: number;
    total: number;
    description: string;
    archived?: boolean;
};

type RequestStatus =
    | 'Pending'
    | 'Approved'
    | 'Rejected'
    | 'Borrowed'
    | 'Returned'
    | 'Cancelled'
    | 'Expired';

type BorrowRequest = {
    id: string;
    borrower: string;
    studentId: string;
    bookId: string;
    requestedAt: string;
    status: RequestStatus;
    copy?: string;
    pickupBy?: string;
    reason?: string;
};

type Loan = {
    id: string;
    borrower: string;
    studentId: string;
    bookId: string;
    borrowedAt: string;
    dueAt: string;
    returnedAt?: string;
    condition?: 'Good' | 'Damaged' | 'Lost';
};

type Member = {
    id: string;
    name: string;
    email: string;
    status: 'Pending Activation' | 'Active' | 'Deactivated';
};

type ModalState = {
    type: 'request' | 'cancel' | 'approve' | 'reject' | 'release' | 'return' | 'activate' | 'archive';
    id: string;
    verified?: boolean;
    condition?: 'Good' | 'Damaged' | 'Lost';
};

const todayISO = () => new Date().toISOString().slice(0, 10);

function dateIn(days: number) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
}

function formatDate(value?: string) {
    if (!value) return '—';
    return new Date(`${value}T12:00:00`).toLocaleDateString('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

function Button({
    tone = 'primary',
    className = '',
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
    tone?: 'primary' | 'secondary' | 'danger' | 'ghost';
}) {
    const tones = {
        primary: 'bg-[#126b2c] text-white hover:bg-[#0d5923]',
        secondary:
            'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800',
        danger: 'bg-red-700 text-white hover:bg-red-800',
        ghost: 'text-slate-700 hover:bg-slate-100 dark:text-neutral-200 dark:hover:bg-neutral-800',
    };

    return (
        <button
            {...props}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#126b2c] disabled:cursor-not-allowed disabled:opacity-50 ${tones[tone]} ${className}`}
        />
    );
}

function Card({
    children,
    className = '',
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <section
            className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 ${className}`}
        >
            {children}
        </section>
    );
}

function StatusTag({ status }: { status: string }) {
    const style =
        status === 'Approved' || status === 'Active' || status === 'Returned'
            ? 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200'
            : status === 'Pending' || status === 'Pending Activation' || status === 'On Hold'
                ? 'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-200'
                : status === 'Overdue' || status === 'Rejected' || status === 'Lost'
                    ? 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'
                    : 'bg-slate-100 text-slate-800 dark:bg-neutral-800 dark:text-neutral-200';

    return (
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>
            {status}
        </span>
    );
}

function Field({
    label,
    ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
    return (
        <label className="grid gap-1.5 text-sm font-medium">
            <span>{label}</span>
            <input
                {...props}
                className={`min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-slate-900 outline-none focus:border-[#126b2c] focus:ring-2 focus:ring-green-100 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:ring-green-950 ${props.className ?? ''}`}
            />
        </label>
    );
}

export default function Wireframe() {
    const [screen, setScreen] = useState<Screen>('login');
    const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
    const [borrowTab, setBorrowTab] = useState<'Requests' | 'Borrowed' | 'History'>('Requests');
    const [circulationTab, setCirculationTab] = useState<'Release' | 'Return'>('Release');
    const [bookTab, setBookTab] = useState<'Details' | 'Physical Copies' | 'Digital File'>('Details');
    const [editingBook, setEditingBook] = useState(false);
    const [selectedBookId, setSelectedBookId] = useState('1');
    const [catalogQuery, setCatalogQuery] = useState('');
    const [catalogType, setCatalogType] = useState('All');
    const [queueFilter, setQueueFilter] = useState('Pending');
    const [queueSearch, setQueueSearch] = useState('');
    const [borrowerName, setBorrowerName] = useState('Juan Dela Cruz');
    const [notice, setNotice] = useState('');
    const [notificationOpen, setNotificationOpen] = useState(false);
    const [modal, setModal] = useState<ModalState | null>(null);
    const [rejectReason, setRejectReason] = useState('');
    const [uploadedFile, setUploadedFile] = useState('');
    const [history, setHistory] = useState([
        { title: 'Introduction to Psychology', returnedAt: dateIn(-20), condition: 'Good' },
    ]);

    const [books, setBooks] = useState<Book[]>([
        {
            id: '1',
            title: 'Clean Code',
            author: 'Robert C. Martin',
            category: 'Computer Science',
            year: 2008,
            type: 'Physical',
            available: 2,
            total: 3,
            description: 'A practical guide to writing code that is clear, consistent, and easier to maintain.',
        },
        {
            id: '2',
            title: 'Data Structures and Algorithms',
            author: 'Thomas H. Cormen',
            category: 'Computer Science',
            year: 2009,
            type: 'Physical',
            available: 1,
            total: 3,
            description: 'An introduction to the core ideas behind data structures and algorithms.',
        },
        {
            id: '3',
            title: 'Philippine History',
            author: 'Teodoro A. Agoncillo',
            category: 'History',
            year: 1990,
            type: 'Physical',
            available: 2,
            total: 3,
            description: 'A survey of Philippine history and the people, events, and movements that shaped it.',
        },
        {
            id: '4',
            title: 'Introduction to Psychology',
            author: 'James W. Kalat',
            category: 'Social Sciences',
            year: 2016,
            type: 'Digital',
            available: 0,
            total: 0,
            description: 'A digital reference book. Active accounts can read it online without a loan period.',
        },
    ]);

    const [requests, setRequests] = useState<BorrowRequest[]>([
        {
            id: 'R-1042',
            borrower: 'Juan Dela Cruz',
            studentId: '2024-0186',
            bookId: '3',
            requestedAt: dateIn(-1),
            status: 'Approved',
            copy: 'PLP-0042',
            pickupBy: dateIn(2),
        },
        {
            id: 'R-1043',
            borrower: 'Mia Santos',
            studentId: '2023-0442',
            bookId: '1',
            requestedAt: dateIn(-1),
            status: 'Pending',
        },
        {
            id: 'R-1044',
            borrower: 'Paolo Reyes',
            studentId: '2024-0310',
            bookId: '2',
            requestedAt: todayISO(),
            status: 'Pending',
        },
    ]);

    const [loans, setLoans] = useState<Loan[]>([
        {
            id: 'L-0061',
            borrower: 'Juan Dela Cruz',
            studentId: '2024-0186',
            bookId: '2',
            borrowedAt: dateIn(-3),
            dueAt: dateIn(4),
        },
        {
            id: 'L-0062',
            borrower: 'Mina Garcia',
            studentId: '2022-0201',
            bookId: '1',
            borrowedAt: dateIn(-10),
            dueAt: dateIn(-2),
        },
    ]);

    const [members, setMembers] = useState<Member[]>([
        {
            id: '2025-0117',
            name: 'Ana Cruz',
            email: 'ana.cruz@example.edu',
            status: 'Pending Activation',
        },
        {
            id: '2025-0121',
            name: 'Mark Lim',
            email: 'mark.lim@example.edu',
            status: 'Pending Activation',
        },
        {
            id: '2024-0186',
            name: 'Juan Dela Cruz',
            email: 'juan.delacruz@example.edu',
            status: 'Active',
        },
    ]);

    const selectedBook = books.find((book) => book.id === selectedBookId) ?? books[0];
    const staffScreens: Screen[] = [
        'staffDashboard',
        'requests',
        'circulation',
        'overdue',
        'books',
        'borrowers',
        'reports',
    ];
    const isStaff = staffScreens.includes(screen);
    const loggedIn = screen !== 'login' && screen !== 'staff-login';
    const myLoans = loans.filter((loan) => loan.borrower === borrowerName && !loan.returnedAt);
    const myRequests = requests.filter(
        (request) =>
            request.borrower === borrowerName &&
            ['Pending', 'Approved'].includes(request.status),
    );
    const activeCount = myLoans.length + myRequests.length;
    const pendingCount = requests.filter((request) => request.status === 'Pending').length;
    const approvedCount = requests.filter((request) => request.status === 'Approved').length;
    const overdueLoans = loans.filter(
        (loan) => !loan.returnedAt && loan.dueAt < todayISO(),
    );

    const go = (next: Screen) => {
        setScreen(next);
        setNotice('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const updateBook = (id: string, field: keyof Book, value: string | number) => {
        setBooks((current) =>
            current.map((book) => (book.id === id ? { ...book, [field]: value } : book)),
        );
    };

    const confirmModal = () => {
        if (!modal) return;

        if (modal.type === 'request') {
            if (activeCount >= 3) {
                setNotice('You already have 3 active loans or requests.');
            } else {
                setRequests((current) => [
                    ...current,
                    {
                        id: `R-${Date.now().toString().slice(-4)}`,
                        borrower: borrowerName,
                        studentId: '2024-0186',
                        bookId: modal.id,
                        requestedAt: todayISO(),
                        status: 'Pending',
                    },
                ]);
                setBorrowTab('Requests');
                setScreen('borrowings');
                setNotice('Request sent. You can follow its status in My Borrowings.');
            }
        }

        if (modal.type === 'cancel') {
            setRequests((current) =>
                current.map((request) =>
                    request.id === modal.id ? { ...request, status: 'Cancelled' } : request,
                ),
            );
            setNotice('Request cancelled.');
        }

        if (modal.type === 'approve') {
            const request = requests.find((item) => item.id === modal.id);
            const book = books.find((item) => item.id === request?.bookId);
            if (!request || !book || book.available < 1) {
                setNotice('No copy is available to hold for this request.');
            } else {
                updateBook(book.id, 'available', book.available - 1);
                setRequests((current) =>
                    current.map((item) =>
                        item.id === modal.id
                            ? {
                                ...item,
                                status: 'Approved',
                                copy: `PLP-${String(50 + current.length).padStart(4, '0')}`,
                                pickupBy: dateIn(3),
                            }
                            : item,
                    ),
                );
                setNotice('Request approved. A copy is on hold for 3 days.');
            }
        }

        if (modal.type === 'reject') {
            setRequests((current) =>
                current.map((request) =>
                    request.id === modal.id
                        ? { ...request, status: 'Rejected', reason: rejectReason || 'Not specified' }
                        : request,
                ),
            );
            setRejectReason('');
            setNotice('Request rejected. The reason is saved for the borrower.');
        }

        if (modal.type === 'release') {
            const request = requests.find((item) => item.id === modal.id);
            if (!request || !modal.verified) {
                setNotice('Confirm that you checked the student ID before release.');
            } else {
                setRequests((current) =>
                    current.map((item) =>
                        item.id === modal.id ? { ...item, status: 'Borrowed' } : item,
                    ),
                );
                setLoans((current) => [
                    ...current,
                    {
                        id: `L-${Date.now().toString().slice(-4)}`,
                        borrower: request.borrower,
                        studentId: request.studentId,
                        bookId: request.bookId,
                        borrowedAt: todayISO(),
                        dueAt: dateIn(7),
                    },
                ]);
                setNotice('Book released. The due date is 7 days from today.');
            }
        }

        if (modal.type === 'return') {
            const loan = loans.find((item) => item.id === modal.id);
            if (loan) {
                setLoans((current) =>
                    current.map((item) =>
                        item.id === modal.id
                            ? {
                                ...item,
                                returnedAt: todayISO(),
                                condition: modal.condition ?? 'Good',
                            }
                            : item,
                    ),
                );
                setRequests((current) =>
                    current.map((request) =>
                        request.borrower === loan.borrower &&
                            request.bookId === loan.bookId &&
                            request.status === 'Borrowed'
                            ? { ...request, status: 'Returned' }
                            : request,
                    ),
                );
                if (modal.condition === 'Good' || !modal.condition) {
                    const book = books.find((item) => item.id === loan.bookId);
                    if (book?.type === 'Physical') {
                        updateBook(book.id, 'available', book.available + 1);
                    }
                }
                setHistory((current) => [
                    {
                        title: books.find((book) => book.id === loan.bookId)?.title ?? 'Book',
                        returnedAt: todayISO(),
                        condition: modal.condition ?? 'Good',
                    },
                    ...current,
                ]);
                setNotice(`Return recorded: ${modal.condition ?? 'Good'}.`);
            }
        }

        if (modal.type === 'activate') {
            setMembers((current) =>
                current.map((member) =>
                    member.id === modal.id ? { ...member, status: 'Active' } : member,
                ),
            );
            setNotice('Borrower account activated.');
        }

        if (modal.type === 'archive') {
            setBooks((current) =>
                current.map((book) =>
                    book.id === modal.id ? { ...book, archived: true } : book,
                ),
            );
            setNotice('Book archived.');
            setEditingBook(false);
        }

        setModal(null);
    };

    const handleBorrowerLogin = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (authMode === 'register') {
            setNotice('Account submitted. A librarian will activate it after checking your student ID.');
            setAuthMode('login');
            return;
        }
        go('dashboard');
    };

    const filteredBooks = books.filter((book) => {
        const matchesQuery = `${book.title} ${book.author} ${book.category}`
            .toLowerCase()
            .includes(catalogQuery.toLowerCase());
        const matchesType = catalogType === 'All' || book.type === catalogType;
        return matchesQuery && matchesType && !book.archived;
    });

    const pageTitle = (title: string, description?: string, action?: React.ReactNode) => (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
                {description && (
                    <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
                        {description}
                    </p>
                )}
            </div>
            {action}
        </div>
    );

    const bookCard = (book: Book) => (
        <Card key={book.id} className="flex flex-col">
            <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex h-16 w-14 items-center justify-center rounded-lg bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200">
                    {book.type === 'Digital' ? <FileText /> : <BookOpen />}
                </div>
                <StatusTag status={book.type} />
            </div>
            <h2 className="font-semibold">{book.title}</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
                {book.author} · {book.year}
            </p>
            <p className="mt-3 text-sm text-slate-600 dark:text-neutral-400">{book.category}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm">
                    {book.type === 'Digital'
                        ? 'Read online'
                        : `${book.available} of ${book.total} available`}
                </span>
                <Button
                    tone="secondary"
                    onClick={() => {
                        setSelectedBookId(book.id);
                        go('book');
                    }}
                >
                    View details <ChevronRight size={16} />
                </Button>
            </div>
        </Card>
    );

    const staffNav: { label: string; screen: Screen; icon: React.ReactNode; count?: number }[] = [
        { label: 'Dashboard', screen: 'staffDashboard', icon: <Home size={18} /> },
        { label: 'Requests', screen: 'requests', icon: <BookMarked size={18} />, count: pendingCount },
        { label: 'Circulation', screen: 'circulation', icon: <BookOpen size={18} /> },
        { label: 'Overdue', screen: 'overdue', icon: <CalendarDays size={18} />, count: overdueLoans.length },
        { label: 'Books', screen: 'books', icon: <FileText size={18} /> },
        { label: 'Borrowers', screen: 'borrowers', icon: <Users size={18} /> },
        { label: 'Reports', screen: 'reports', icon: <Search size={18} /> },
    ];

    let content: React.ReactNode = null;

    switch (screen) {
        case 'login':
            content = (
                <div className="mx-auto grid min-h-[70vh] max-w-5xl items-center gap-10 lg:grid-cols-2">
                    <div>
                        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-[#126b2c]">
                            Pamantasan ng Lungsod ng Pasig
                        </p>
                        <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
                            Your library, ready when you are.
                        </h1>
                        <p className="mt-4 max-w-lg text-slate-600 dark:text-neutral-400">
                            Search the catalog, request print books, and keep track of your borrowing.
                        </p>
                    </div>
                    <Card>
                        <div className="mb-5 flex gap-2 border-b border-slate-200 pb-3 dark:border-neutral-800">
                            <button
                                className={`min-h-11 rounded-lg px-4 font-semibold ${authMode === 'login' ? 'bg-green-100 text-green-950 dark:bg-green-950 dark:text-green-100' : ''}`}
                                onClick={() => setAuthMode('login')}
                            >
                                Log in
                            </button>
                            <button
                                className={`min-h-11 rounded-lg px-4 font-semibold ${authMode === 'register' ? 'bg-green-100 text-green-950 dark:bg-green-950 dark:text-green-100' : ''}`}
                                onClick={() => setAuthMode('register')}
                            >
                                Register
                            </button>
                        </div>
                        <form className="grid gap-4" onSubmit={handleBorrowerLogin}>
                            {authMode === 'register' && (
                                <Field label="Full name" name="name" autoComplete="name" required />
                            )}
                            <Field
                                label="Student ID"
                                name="student_id"
                                autoComplete="username"
                                placeholder="e.g. 2024-0186"
                                required
                            />
                            {authMode === 'register' && (
                                <Field
                                    label="Email address"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                />
                            )}
                            <Field
                                label="Password"
                                name="password"
                                type="password"
                                autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                                required
                            />
                            <Button type="submit" className="mt-2 w-full">
                                {authMode === 'login' ? 'Log in' : 'Submit registration'}
                            </Button>
                        </form>
                        <p className="mt-5 text-center text-sm text-slate-600 dark:text-neutral-400">
                            Staff member?{' '}
                            <button
                                className="font-semibold text-[#126b2c] underline underline-offset-4"
                                onClick={() => go('staff-login')}
                            >
                                Go to staff login
                            </button>
                        </p>
                        <p className="mt-3 text-center text-xs text-slate-500">
                            Demo wireframe: sign-in accepts any values.
                        </p>
                    </Card>
                </div>
            );
            break;

        case 'staff-login':
            content = (
                <div className="mx-auto grid min-h-[65vh] max-w-md content-center">
                    <Card>
                        <p className="mb-2 text-sm font-semibold text-[#126b2c]">PLBS staff portal</p>
                        <h1 className="text-2xl font-bold">Staff login</h1>
                        <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
                            Sign in to manage requests, circulation, inventory, and borrower accounts.
                        </p>
                        <form
                            className="mt-6 grid gap-4"
                            onSubmit={(event) => {
                                event.preventDefault();
                                go('staffDashboard');
                            }}
                        >
                            <Field label="Staff email" type="email" required />
                            <Field label="Password" type="password" required />
                            <Button type="submit">Continue to staff dashboard</Button>
                        </form>
                        <p className="mt-4 text-center text-xs text-slate-500">
                            Demo wireframe: sign-in accepts any values.
                        </p>
                    </Card>
                </div>
            );
            break;

        case 'dashboard':
            content = (
                <>
                    {pageTitle(`Welcome, ${borrowerName.split(' ')[0]}!`, 'Here is what needs your attention today.')}
                    <div className="grid gap-4 sm:grid-cols-3">
                        {[
                            { label: 'Currently borrowed', value: myLoans.length, screen: 'borrowings' as Screen },
                            { label: 'Pending requests', value: requests.filter((r) => r.borrower === borrowerName && r.status === 'Pending').length, screen: 'borrowings' as Screen },
                            { label: 'Ready for pickup', value: requests.filter((r) => r.borrower === borrowerName && r.status === 'Approved').length, screen: 'borrowings' as Screen },
                        ].map((item) => (
                            <button
                                key={item.label}
                                className="rounded-2xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#126b2c]"
                                onClick={() => go(item.screen)}
                            >
                                <Card className="h-full hover:border-green-400">
                                    <p className="text-sm text-slate-600 dark:text-neutral-400">{item.label}</p>
                                    <p className="mt-2 text-3xl font-bold">{item.value}</p>
                                    <span className="mt-3 inline-flex items-center text-sm font-semibold text-[#126b2c]">
                                        View details <ChevronRight size={16} />
                                    </span>
                                </Card>
                            </button>
                        ))}
                    </div>
                    <div className="mt-5 grid gap-4 lg:grid-cols-2">
                        <Card>
                            <h2 className="font-semibold">Due date coming up</h2>
                            {myLoans.length ? (
                                <div className="mt-4 flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-amber-950 dark:bg-amber-950 dark:text-amber-100">
                                    <CalendarDays size={20} />
                                    <p className="text-sm">
                                        <strong>{books.find((book) => book.id === myLoans[0].bookId)?.title}</strong>
                                        <br />
                                        Due {formatDate(myLoans[0].dueAt)}
                                    </p>
                                </div>
                            ) : (
                                <p className="mt-3 text-sm text-slate-600">No active loans. Browse the catalog to find a book.</p>
                            )}
                        </Card>
                        <Card>
                            <h2 className="font-semibold">Ready for pickup</h2>
                            {requests.filter((request) => request.borrower === borrowerName && request.status === 'Approved').map((request) => (
                                <div key={request.id} className="mt-4 rounded-xl bg-green-50 p-4 dark:bg-green-950">
                                    <p className="font-semibold">{books.find((book) => book.id === request.bookId)?.title}</p>
                                    <p className="mt-1 text-sm">Claim by {formatDate(request.pickupBy)} · Copy {request.copy}</p>
                                </div>
                            ))}
                            {!requests.some((request) => request.borrower === borrowerName && request.status === 'Approved') && (
                                <p className="mt-3 text-sm text-slate-600 dark:text-neutral-400">No books are waiting for pickup.</p>
                            )}
                        </Card>
                    </div>
                    <Card className="mt-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-semibold">Find your next read</h2>
                                <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Search physical and digital titles in the library.</p>
                            </div>
                            <Button onClick={() => go('catalog')}>Browse catalog</Button>
                        </div>
                    </Card>
                </>
            );
            break;

        case 'catalog':
            content = (
                <>
                    {pageTitle('Browse catalog', 'Search the library collection.')}
                    <Card className="mb-5">
                        <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
                            <label className="relative">
                                <span className="sr-only">Search title, author, or category</span>
                                <Search className="absolute top-3 left-3 text-slate-500" size={18} />
                                <input
                                    className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pr-3 pl-10 dark:border-neutral-700 dark:bg-neutral-950"
                                    placeholder="Search title, author, or category"
                                    value={catalogQuery}
                                    onChange={(event) => setCatalogQuery(event.target.value)}
                                />
                            </label>
                            <label className="grid gap-1 text-sm font-medium">
                                <span>Format</span>
                                <select
                                    className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 dark:border-neutral-700 dark:bg-neutral-950"
                                    value={catalogType}
                                    onChange={(event) => setCatalogType(event.target.value)}
                                >
                                    <option>All</option>
                                    <option>Physical</option>
                                    <option>Digital</option>
                                </select>
                            </label>
                        </div>
                    </Card>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {filteredBooks.map(bookCard)}
                        {!filteredBooks.length && (
                            <Card className="md:col-span-2 xl:col-span-3">
                                <h2 className="font-semibold">No books match those filters.</h2>
                                <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Try a different search or select another format.</p>
                            </Card>
                        )}
                    </div>
                </>
            );
            break;

        case 'book':
            content = (
                <>
                    <Button tone="ghost" className="mb-4 px-2" onClick={() => go('catalog')}>
                        <ArrowLeft size={18} /> Back to catalog
                    </Button>
                    <Card>
                        <div className="grid gap-7 md:grid-cols-[220px_1fr]">
                            <div className="flex min-h-64 items-center justify-center rounded-2xl bg-green-50 text-[#126b2c] dark:bg-green-950 dark:text-green-100">
                                {selectedBook.type === 'Digital' ? <FileText size={64} /> : <BookOpen size={64} />}
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-3">
                                    <h1 className="text-3xl font-bold">{selectedBook.title}</h1>
                                    <StatusTag status={selectedBook.type} />
                                </div>
                                <p className="mt-2 text-slate-600 dark:text-neutral-400">
                                    {selectedBook.author} · {selectedBook.year} · {selectedBook.category}
                                </p>
                                <p className="mt-5 max-w-2xl leading-7 text-slate-700 dark:text-neutral-300">{selectedBook.description}</p>
                                <div className="mt-6">
                                    {selectedBook.type === 'Digital' ? (
                                        <p className="mb-4 text-sm">Digital access has no loan period. Opens are logged for active accounts.</p>
                                    ) : (
                                        <p className="mb-4 text-sm">
                                            Availability: <strong>{selectedBook.available} of {selectedBook.total} copies available</strong>
                                        </p>
                                    )}
                                    <Button
                                        disabled={selectedBook.type === 'Physical' && selectedBook.available === 0}
                                        onClick={() => {
                                            if (selectedBook.type === 'Digital') {
                                                go('reader');
                                            } else {
                                                setModal({ type: 'request', id: selectedBook.id });
                                            }
                                        }}
                                    >
                                        {selectedBook.type === 'Digital' ? 'Read now' : 'Request book'}
                                    </Button>
                                    {selectedBook.type === 'Physical' && selectedBook.available === 0 && (
                                        <p className="mt-2 text-sm text-slate-600">No copies are available right now.</p>
                                    )}
                                    {selectedBook.type === 'Physical' && activeCount >= 3 && (
                                        <p className="mt-2 text-sm text-amber-800">You already have 3 active loans or requests.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </Card>
                </>
            );
            break;

        case 'borrowings':
            content = (
                <>
                    {pageTitle('My borrowings', 'Check request, loan, and return status.')}
                    <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-200 dark:border-neutral-800">
                        {(['Requests', 'Borrowed', 'History'] as const).map((tab) => (
                            <button
                                key={tab}
                                className={`min-h-11 border-b-2 px-4 text-sm font-semibold ${borrowTab === tab ? 'border-[#126b2c] text-[#126b2c]' : 'border-transparent text-slate-600 dark:text-neutral-400'}`}
                                onClick={() => setBorrowTab(tab)}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                    <Card>
                        {borrowTab === 'Requests' && (
                            <div className="divide-y divide-slate-200 dark:divide-neutral-800">
                                {requests.filter((request) => request.borrower === borrowerName).map((request) => (
                                    <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                                        <div>
                                            <p className="font-semibold">{books.find((book) => book.id === request.bookId)?.title}</p>
                                            <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Requested {formatDate(request.requestedAt)}</p>
                                            {request.pickupBy && <p className="mt-1 text-sm">Claim by {formatDate(request.pickupBy)} · {request.copy}</p>}
                                            {request.reason && <p className="mt-1 text-sm text-red-800">Reason: {request.reason}</p>}
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <StatusTag status={request.status} />
                                            {request.status === 'Pending' && (
                                                <Button tone="secondary" onClick={() => setModal({ type: 'cancel', id: request.id })}>Cancel</Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {!requests.some((request) => request.borrower === borrowerName) && (
                                    <div className="py-4">
                                        <p className="font-semibold">No requests yet.</p>
                                        <button className="mt-2 text-sm font-semibold text-[#126b2c] underline" onClick={() => go('catalog')}>Browse the catalog</button>
                                    </div>
                                )}
                            </div>
                        )}
                        {borrowTab === 'Borrowed' && (
                            <div className="divide-y divide-slate-200 dark:divide-neutral-800">
                                {myLoans.map((loan) => (
                                    <div key={loan.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                                        <div>
                                            <p className="font-semibold">{books.find((book) => book.id === loan.bookId)?.title}</p>
                                            <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
                                                Borrowed {formatDate(loan.borrowedAt)} · Due {formatDate(loan.dueAt)}
                                            </p>
                                        </div>
                                        <StatusTag status={loan.dueAt < todayISO() ? 'Overdue' : 'Borrowed'} />
                                    </div>
                                ))}
                                {!myLoans.length && <p>No active loans. Browse the catalog to request a book.</p>}
                            </div>
                        )}
                        {borrowTab === 'History' && (
                            <div className="divide-y divide-slate-200 dark:divide-neutral-800">
                                {history.map((item, index) => (
                                    <div key={`${item.title}-${index}`} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                                        <div>
                                            <p className="font-semibold">{item.title}</p>
                                            <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Returned {formatDate(item.returnedAt)} · Condition: {item.condition}</p>
                                        </div>
                                        <StatusTag status="Returned" />
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </>
            );
            break;

        case 'reader':
            content = (
                <>
                    <Button tone="ghost" className="mb-4 px-2" onClick={() => go('book')}>
                        <ArrowLeft size={18} /> Back to book details
                    </Button>
                    {pageTitle('Digital reader', 'Digital access is logged for this demo account.')}
                    <Card>
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-semibold">{selectedBook.type === 'Digital' ? selectedBook.title : books[3].title}</h2>
                                <p className="text-sm text-slate-600 dark:text-neutral-400">Page 12 of 480</p>
                            </div>
                            <div className="flex gap-2">
                                <Button tone="secondary" aria-label="Previous page">Previous</Button>
                                <Button tone="secondary" aria-label="Next page">Next</Button>
                            </div>
                        </div>
                        <div className="mx-auto grid min-h-[55vh] max-w-3xl place-items-center rounded-xl border border-slate-200 bg-slate-50 p-8 text-center dark:border-neutral-800 dark:bg-neutral-950">
                            <div>
                                <BookOpen className="mx-auto text-[#126b2c]" size={44} />
                                <p className="mt-4 font-semibold">PDF preview placeholder</p>
                                <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-neutral-400">
                                    Connect the private PDF and PDF.js reader when the backend is ready.
                                </p>
                            </div>
                        </div>
                    </Card>
                </>
            );
            break;

        case 'staffDashboard':
            content = (
                <>
                    {pageTitle('Staff dashboard', 'Today’s library activity at a glance.')}
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {[
                            { title: 'Borrowers', value: members.length, screen: 'borrowers' as Screen },
                            { title: 'Catalog titles', value: books.filter((book) => !book.archived).length, screen: 'books' as Screen },
                            { title: 'Pending requests', value: pendingCount, screen: 'requests' as Screen },
                            { title: 'Overdue loans', value: overdueLoans.length, screen: 'overdue' as Screen },
                        ].map((item) => (
                            <button key={item.title} className="text-left" onClick={() => go(item.screen)}>
                                <Card className="h-full hover:border-green-400">
                                    <p className="text-sm text-slate-600 dark:text-neutral-400">{item.title}</p>
                                    <p className="mt-2 text-3xl font-bold">{item.value}</p>
                                    <span className="mt-3 inline-flex items-center text-sm font-semibold text-[#126b2c]">Open list <ChevronRight size={16} /></span>
                                </Card>
                            </button>
                        ))}
                    </div>
                    <Card className="mt-5">
                        <h2 className="font-semibold">Quick actions</h2>
                        <div className="mt-4 flex flex-wrap gap-3">
                            <Button onClick={() => go('requests')}>Review requests</Button>
                            <Button tone="secondary" onClick={() => go('circulation')}>Open circulation desk</Button>
                            <Button tone="secondary" onClick={() => { setEditingBook(false); go('books'); }}>Add or edit a book</Button>
                        </div>
                    </Card>
                </>
            );
            break;

        case 'requests': {
            const visible = requests.filter((request) => {
                const matchesStatus = queueFilter === 'All' || request.status === queueFilter;
                const bookTitle = books.find((book) => book.id === request.bookId)?.title ?? '';
                const matchesSearch = `${request.borrower} ${request.studentId} ${bookTitle}`
                    .toLowerCase()
                    .includes(queueSearch.toLowerCase());
                return matchesStatus && matchesSearch;
            });
            content = (
                <>
                    {pageTitle('Requests queue', 'Approve a request to hold a copy, or reject it with a reason.')}
                    <Card>
                        <div className="mb-5 grid gap-3 sm:grid-cols-[200px_1fr]">
                            <label className="grid gap-1 text-sm font-medium">
                                <span>Status</span>
                                <select className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 dark:border-neutral-700 dark:bg-neutral-950" value={queueFilter} onChange={(event) => setQueueFilter(event.target.value)}>
                                    <option>Pending</option><option>Approved</option><option>Rejected</option><option>All</option>
                                </select>
                            </label>
                            <Field label="Search borrower, student ID, or book" value={queueSearch} onChange={(event) => setQueueSearch(event.target.value)} />
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[720px] text-left text-sm">
                                <thead className="border-b border-slate-200 text-slate-600 dark:border-neutral-800 dark:text-neutral-400">
                                    <tr><th className="py-3 pr-4">Borrower</th><th className="py-3 pr-4">Book</th><th className="py-3 pr-4">Requested</th><th className="py-3 pr-4">Status</th><th className="py-3">Actions</th></tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-neutral-800">
                                    {visible.map((request) => (
                                        <tr key={request.id}>
                                            <td className="py-4 pr-4"><strong>{request.borrower}</strong><br /><span className="text-slate-500">{request.studentId}</span></td>
                                            <td className="py-4 pr-4">{books.find((book) => book.id === request.bookId)?.title}</td>
                                            <td className="py-4 pr-4">{formatDate(request.requestedAt)}</td>
                                            <td className="py-4 pr-4"><StatusTag status={request.status} /></td>
                                            <td className="py-4">
                                                {request.status === 'Pending' ? (
                                                    <div className="flex gap-2">
                                                        <Button onClick={() => setModal({ type: 'approve', id: request.id })}>Approve</Button>
                                                        <Button tone="secondary" onClick={() => setModal({ type: 'reject', id: request.id })}>Reject</Button>
                                                    </div>
                                                ) : <span className="text-slate-500">No action needed</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {!visible.length && <p className="py-8 text-center text-slate-600">No requests match this filter.</p>}
                        </div>
                    </Card>
                </>
            );
            break;
        }

        case 'circulation':
            content = (
                <>
                    {pageTitle('Circulation desk', 'Release approved requests and record book returns in one place.')}
                    <div className="mb-4 flex gap-2">
                        {(['Release', 'Return'] as const).map((tab) => (
                            <Button key={tab} tone={circulationTab === tab ? 'primary' : 'secondary'} onClick={() => setCirculationTab(tab)}>{tab}</Button>
                        ))}
                    </div>
                    <Card>
                        {circulationTab === 'Release' ? (
                            <>
                                <h2 className="font-semibold">Approved requests ready for pickup</h2>
                                <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Verify the borrower’s student ID before releasing the assigned copy.</p>
                                <div className="mt-4 divide-y divide-slate-200 dark:divide-neutral-800">
                                    {requests.filter((request) => request.status === 'Approved').map((request) => (
                                        <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                                            <div>
                                                <p className="font-semibold">{books.find((book) => book.id === request.bookId)?.title}</p>
                                                <p className="text-sm text-slate-600 dark:text-neutral-400">{request.borrower} · {request.studentId} · Copy {request.copy} · Claim by {formatDate(request.pickupBy)}</p>
                                            </div>
                                            <Button onClick={() => setModal({ type: 'release', id: request.id })}>Release book</Button>
                                        </div>
                                    ))}
                                    {!requests.some((request) => request.status === 'Approved') && <p className="py-4">No approved requests are waiting for pickup.</p>}
                                </div>
                            </>
                        ) : (
                            <>
                                <h2 className="font-semibold">Books currently on loan</h2>
                                <div className="mt-4 divide-y divide-slate-200 dark:divide-neutral-800">
                                    {loans.filter((loan) => !loan.returnedAt).map((loan) => (
                                        <div key={loan.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                                            <div>
                                                <p className="font-semibold">{books.find((book) => book.id === loan.bookId)?.title}</p>
                                                <p className="text-sm text-slate-600 dark:text-neutral-400">{loan.borrower} · {loan.studentId} · Due {formatDate(loan.dueAt)}</p>
                                            </div>
                                            <Button tone="secondary" onClick={() => setModal({ type: 'return', id: loan.id, condition: 'Good' })}>Record return</Button>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </Card>
                </>
            );
            break;

        case 'overdue':
            content = (
                <>
                    {pageTitle('Overdue loans', 'Overdue status is computed from the due date and return date.')}
                    <Card>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[650px] text-left text-sm">
                                <thead className="border-b border-slate-200 text-slate-600 dark:border-neutral-800 dark:text-neutral-400">
                                    <tr><th className="py-3 pr-4">Borrower</th><th className="py-3 pr-4">Book</th><th className="py-3 pr-4">Due date</th><th className="py-3">Status</th></tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-neutral-800">
                                    {overdueLoans.map((loan) => (
                                        <tr key={loan.id}>
                                            <td className="py-4 pr-4">{loan.borrower}<br /><span className="text-slate-500">{loan.studentId}</span></td>
                                            <td className="py-4 pr-4">{books.find((book) => book.id === loan.bookId)?.title}</td>
                                            <td className="py-4 pr-4">{formatDate(loan.dueAt)}</td>
                                            <td className="py-4"><StatusTag status="Overdue" /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {!overdueLoans.length && <p className="py-6">No overdue loans. All books are accounted for.</p>}
                        </div>
                    </Card>
                </>
            );
            break;

        case 'books':
            content = (
                <>
                    {pageTitle('Books', 'Manage titles, physical copies, and digital files.', (
                        <Button onClick={() => {
                            const id = String(Date.now());
                            setBooks((current) => [
                                ...current,
                                {
                                    id,
                                    title: 'New book title',
                                    author: 'Author name',
                                    category: 'Category',
                                    year: new Date().getFullYear(),
                                    type: 'Physical',
                                    available: 1,
                                    total: 1,
                                    description: 'Add a short description.',
                                },
                            ]);
                            setSelectedBookId(id);
                            setEditingBook(true);
                            setBookTab('Details');
                        }}>
                            Add book
                        </Button>
                    ))}
                    {!editingBook ? (
                        <Card>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[650px] text-left text-sm">
                                    <thead className="border-b border-slate-200 text-slate-600 dark:border-neutral-800 dark:text-neutral-400">
                                        <tr><th className="py-3 pr-4">Title</th><th className="py-3 pr-4">Type</th><th className="py-3 pr-4">Availability</th><th className="py-3">Action</th></tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200 dark:divide-neutral-800">
                                        {books.filter((book) => !book.archived).map((book) => (
                                            <tr key={book.id}>
                                                <td className="py-4 pr-4"><strong>{book.title}</strong><br /><span className="text-slate-500">{book.author}</span></td>
                                                <td className="py-4 pr-4"><StatusTag status={book.type} /></td>
                                                <td className="py-4 pr-4">{book.type === 'Digital' ? 'Read online' : `${book.available} available`}</td>
                                                <td className="py-4"><Button tone="secondary" onClick={() => { setSelectedBookId(book.id); setEditingBook(true); setBookTab('Details'); }}>Edit</Button></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    ) : (
                        <>
                            <Button tone="ghost" className="mb-4 px-2" onClick={() => setEditingBook(false)}><ArrowLeft size={18} /> Back to books</Button>
                            <div className="mb-4 flex flex-wrap gap-2">
                                {(['Details', 'Physical Copies', 'Digital File'] as const).map((tab) => (
                                    <Button key={tab} tone={bookTab === tab ? 'primary' : 'secondary'} onClick={() => setBookTab(tab)}>{tab}</Button>
                                ))}
                            </div>
                            <Card>
                                {bookTab === 'Details' && (
                                    <div className="grid gap-4 md:grid-cols-2">
                                        <Field label="Title" value={selectedBook.title} onChange={(event) => updateBook(selectedBook.id, 'title', event.target.value)} />
                                        <Field label="Author" value={selectedBook.author} onChange={(event) => updateBook(selectedBook.id, 'author', event.target.value)} />
                                        <Field label="Category" value={selectedBook.category} onChange={(event) => updateBook(selectedBook.id, 'category', event.target.value)} />
                                        <Field label="Publication year" type="number" value={selectedBook.year} onChange={(event) => updateBook(selectedBook.id, 'year', Number(event.target.value))} />
                                        <label className="grid gap-1.5 text-sm font-medium">
                                            <span>Book type</span>
                                            <select className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 dark:border-neutral-700 dark:bg-neutral-950" value={selectedBook.type} onChange={(event) => updateBook(selectedBook.id, 'type', event.target.value)}>
                                                <option>Physical</option><option>Digital</option>
                                            </select>
                                        </label>
                                        <div className="flex items-end gap-2">
                                            <Button onClick={() => setNotice('Book details saved in this demo.')}>Save details</Button>
                                            <Button tone="danger" onClick={() => setModal({ type: 'archive', id: selectedBook.id })}>Archive</Button>
                                        </div>
                                    </div>
                                )}
                                {bookTab === 'Physical Copies' && (
                                    <div>
                                        <h2 className="font-semibold">Copies for {selectedBook.title}</h2>
                                        <div className="mt-4 divide-y divide-slate-200 dark:divide-neutral-800">
                                            {Array.from({ length: Math.max(selectedBook.total, 1) }, (_, index) => (
                                                <div key={index} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                                    <span>PLP-{String(42 + index).padStart(4, '0')}</span>
                                                    <span>{index < selectedBook.available ? 'Available' : index === selectedBook.available ? 'On Hold / Borrowed' : 'Borrowed'}</span>
                                                    <StatusTag status={index < selectedBook.available ? 'Available' : 'On Hold'} />
                                                </div>
                                            ))}
                                        </div>
                                        <Button className="mt-4" onClick={() => {
                                            updateBook(selectedBook.id, 'total', selectedBook.total + 1);
                                            updateBook(selectedBook.id, 'available', selectedBook.available + 1);
                                            setNotice('A physical copy was added.');
                                        }}>Add physical copy</Button>
                                    </div>
                                )}
                                {bookTab === 'Digital File' && (
                                    <div>
                                        <h2 className="font-semibold">Digital book file</h2>
                                        <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Digital books are stored privately and opened through a short-lived signed link.</p>
                                        <label className="mt-4 grid min-h-32 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-slate-300 p-5 text-center dark:border-neutral-700">
                                            <span><FileText className="mx-auto mb-2 text-[#126b2c]" /><strong>Select a PDF</strong><br /><span className="text-sm text-slate-500">{uploadedFile || 'No file selected'}</span></span>
                                            <input className="sr-only" type="file" accept="application/pdf" onChange={(event) => setUploadedFile(event.target.files?.[0]?.name ?? '')} />
                                        </label>
                                    </div>
                                )}
                            </Card>
                        </>
                    )}
                </>
            );
            break;

        case 'borrowers':
            content = (
                <>
                    {pageTitle('Borrowers', 'Activate new accounts after checking the student ID.')}
                    <Card>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[650px] text-left text-sm">
                                <thead className="border-b border-slate-200 text-slate-600 dark:border-neutral-800 dark:text-neutral-400">
                                    <tr><th className="py-3 pr-4">Borrower</th><th className="py-3 pr-4">Student ID</th><th className="py-3 pr-4">Email</th><th className="py-3 pr-4">Status</th><th className="py-3">Action</th></tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-neutral-800">
                                    {members.map((member) => (
                                        <tr key={member.id}>
                                            <td className="py-4 pr-4 font-semibold">{member.name}</td>
                                            <td className="py-4 pr-4">{member.id}</td>
                                            <td className="py-4 pr-4">{member.email}</td>
                                            <td className="py-4 pr-4"><StatusTag status={member.status} /></td>
                                            <td className="py-4">
                                                {member.status === 'Pending Activation' ? (
                                                    <Button onClick={() => setModal({ type: 'activate', id: member.id })}>Activate</Button>
                                                ) : <span className="text-slate-500">No action needed</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </>
            );
            break;

        case 'reports':
            content = (
                <>
                    {pageTitle('Reports', 'A demo summary of borrowing and inventory activity.')}
                    <div className="grid gap-4 md:grid-cols-3">
                        <Card><p className="text-sm text-slate-600 dark:text-neutral-400">Active loans</p><p className="mt-2 text-3xl font-bold">{loans.filter((loan) => !loan.returnedAt).length}</p></Card>
                        <Card><p className="text-sm text-slate-600 dark:text-neutral-400">Pending requests</p><p className="mt-2 text-3xl font-bold">{pendingCount}</p></Card>
                        <Card><p className="text-sm text-slate-600 dark:text-neutral-400">Overdue loans</p><p className="mt-2 text-3xl font-bold">{overdueLoans.length}</p></Card>
                    </div>
                    <Card className="mt-5">
                        <h2 className="font-semibold">Inventory by format</h2>
                        <div className="mt-5 grid gap-4">
                            {(['Physical', 'Digital'] as const).map((type) => {
                                const count = books.filter((book) => book.type === type && !book.archived).length;
                                return (
                                    <div key={type}>
                                        <div className="mb-1 flex justify-between text-sm"><span>{type}</span><span>{count} titles</span></div>
                                        <div className="h-3 rounded-full bg-slate-100 dark:bg-neutral-800"><div className="h-3 rounded-full bg-[#1ba243]" style={{ width: `${Math.max(count * 25, 15)}%` }} /></div>
                                    </div>
                                );
                            })}
                        </div>
                    </Card>
                </>
            );
            break;

        case 'profile':
            content = (
                <>
                    {pageTitle('My profile', 'Manage your borrower details.')}
                    <Card className="max-w-2xl">
                        <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); setNotice('Profile saved in this demo.'); }}>
                            <Field label="Student ID" value="2024-0186" readOnly />
                            <Field label="Full name" value={borrowerName} onChange={(event) => setBorrowerName(event.target.value)} required />
                            <Field label="Email address" type="email" value="juan.delacruz@example.edu" readOnly />
                            <Button type="submit">Save profile</Button>
                        </form>
                    </Card>
                </>
            );
            break;

        default:
            content = null;
    }

    const modalTitle = modal
        ? {
            request: 'Request this book?',
            cancel: 'Cancel this request?',
            approve: 'Approve this request?',
            reject: 'Reject this request?',
            release: 'Release this book?',
            return: 'Record this return?',
            activate: 'Activate this account?',
            archive: 'Archive this book?',
        }[modal.type]
        : '';

    const modalMessage = modal
        ? {
            request: 'A librarian will review your request. If approved, claim the book within 3 days.',
            cancel: 'This request will no longer be active.',
            approve: 'A copy will be placed on hold for 3 days. Availability will update now.',
            reject: 'Add a short reason that the borrower can see.',
            release: 'The loan period is 7 days. Confirm the borrower’s student ID first.',
            return: 'Choose the condition of the returned copy.',
            activate: 'The borrower can sign in after activation.',
            archive: 'This title will be removed from the active catalog.',
        }[modal.type]
        : '';

    return (
        <>
            <Head title="PLBS Wireframe" />
            <div className="min-h-screen bg-slate-50 text-slate-950 dark:bg-neutral-950 dark:text-neutral-100">
                <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/95">
                    <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
                        <button className="flex min-h-11 items-center gap-2 font-bold" onClick={() => go(loggedIn ? (isStaff ? 'staffDashboard' : 'dashboard') : 'login')}>
                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#126b2c] text-white"><BookOpen size={20} /></span>
                            <span>PLP Library</span>
                        </button>

                        {loggedIn && !isStaff && (
                            <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Borrower navigation">
                                {[
                                    ['Dashboard', 'dashboard'],
                                    ['Catalog', 'catalog'],
                                    ['My Borrowings', 'borrowings'],
                                ].map(([label, target]) => (
                                    <button key={target} className={`min-h-11 whitespace-nowrap rounded-lg px-3 text-sm font-semibold ${screen === target ? 'bg-green-100 text-green-950 dark:bg-green-950 dark:text-green-100' : 'text-slate-700 hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-neutral-800'}`} onClick={() => go(target as Screen)}>{label}</button>
                                ))}
                            </nav>
                        )}

                        <div className="flex items-center gap-1">
                            <button
                                className="grid h-11 w-11 place-items-center rounded-xl hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#126b2c] dark:hover:bg-neutral-800"
                                aria-label="Toggle light or dark mode"
                                onClick={() => document.documentElement.classList.toggle('dark')}
                            >
                                <Sun className="hidden dark:block" size={19} />
                                <Moon className="dark:hidden" size={19} />
                            </button>
                            {loggedIn && (
                                <div className="relative">
                                    <button
                                        className="grid h-11 w-11 place-items-center rounded-xl hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#126b2c] dark:hover:bg-neutral-800"
                                        aria-label="Notifications"
                                        aria-expanded={notificationOpen}
                                        onClick={() => setNotificationOpen((open) => !open)}
                                    >
                                        <Bell size={19} />
                                    </button>
                                    {notificationOpen && (
                                        <div className="absolute right-0 z-30 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                                            <p className="font-semibold">Notifications</p>
                                            <p className="mt-3 text-sm">Your request statuses are shown in My Borrowings.</p>
                                            <button className="mt-2 text-sm font-semibold text-[#126b2c] underline" onClick={() => { setNotificationOpen(false); go('borrowings'); }}>View borrowings</button>
                                        </div>
                                    )}
                                </div>
                            )}
                            {!loggedIn && screen === 'login' && (
                                <Button tone="secondary" onClick={() => go('staff-login')}>Staff login</Button>
                            )}
                            {loggedIn && (
                                <Button tone="ghost" className="hidden sm:inline-flex" onClick={() => go(isStaff ? 'staff-login' : 'profile')}>
                                    {isStaff ? 'Staff' : borrowerName.split(' ')[0]}
                                </Button>
                            )}
                        </div>
                    </div>
                </header>

                {notice && (
                    <div role="status" className="mx-auto mt-4 flex max-w-7xl items-start justify-between gap-3 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-950 dark:border-green-900 dark:bg-green-950 dark:text-green-100">
                        <span>{notice}</span>
                        <button aria-label="Dismiss message" onClick={() => setNotice('')}><X size={18} /></button>
                    </div>
                )}

                {isStaff ? (
                    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[220px_1fr]">
                        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
                            <p className="px-3 py-2 text-xs font-bold uppercase tracking-wide text-slate-500">Staff workspace</p>
                            <nav className="grid gap-1" aria-label="Staff navigation">
                                {staffNav.map((item) => (
                                    <button key={item.screen} className={`flex min-h-11 items-center justify-between rounded-xl px-3 text-left text-sm font-semibold ${screen === item.screen ? 'bg-green-100 text-green-950 dark:bg-green-950 dark:text-green-100' : 'text-slate-700 hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-neutral-800'}`} onClick={() => go(item.screen)}>
                                        <span className="flex items-center gap-3">{item.icon}{item.label}</span>
                                        {!!item.count && <span className="rounded-full bg-white px-2 py-0.5 text-xs dark:bg-neutral-900">{item.count}</span>}
                                    </button>
                                ))}
                            </nav>
                            <Button tone="secondary" className="mt-4 w-full" onClick={() => go('login')}>Borrower view</Button>
                        </aside>
                        <main className="min-w-0 py-1">{content}</main>
                    </div>
                ) : (
                    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{content}</main>
                )}

                <footer className="mx-auto max-w-7xl px-4 py-8 text-xs text-slate-500 sm:px-6">
                    PLBS clickable wireframe · Demo data only
                </footer>

                {modal && (
                    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
                        <section role="dialog" aria-modal="true" aria-labelledby="modal-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-neutral-900">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <h2 id="modal-title" className="text-xl font-bold">{modalTitle}</h2>
                                    <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">{modalMessage}</p>
                                </div>
                                <button aria-label="Close dialog" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800" onClick={() => setModal(null)}><X size={18} /></button>
                            </div>

                            {modal.type === 'reject' && (
                                <label className="mt-4 grid gap-1.5 text-sm font-medium">
                                    <span>Reason for rejection</span>
                                    <textarea
                                        className="min-h-24 rounded-xl border border-slate-300 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-950"
                                        value={rejectReason}
                                        onChange={(event) => setRejectReason(event.target.value)}
                                        placeholder="For example: no copies available."
                                    />
                                </label>
                            )}

                            {modal.type === 'release' && (
                                <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
                                    <input type="checkbox" checked={modal.verified ?? false} onChange={(event) => setModal({ ...modal, verified: event.target.checked })} />
                                    I verified the borrower’s student ID
                                </label>
                            )}

                            {modal.type === 'return' && (
                                <label className="mt-4 grid gap-1.5 text-sm font-medium">
                                    <span>Copy condition</span>
                                    <select className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 dark:border-neutral-700 dark:bg-neutral-950" value={modal.condition ?? 'Good'} onChange={(event) => setModal({ ...modal, condition: event.target.value as ModalState['condition'] })}>
                                        <option>Good</option><option>Damaged</option><option>Lost</option>
                                    </select>
                                </label>
                            )}

                            <div className="mt-6 flex justify-end gap-2">
                                <Button tone="secondary" onClick={() => setModal(null)}>Cancel</Button>
                                <Button
                                    tone={modal.type === 'reject' || modal.type === 'archive' ? 'danger' : 'primary'}
                                    disabled={modal.type === 'release' && !modal.verified}
                                    onClick={confirmModal}
                                >
                                    {modal.type === 'request' ? 'Send request' : 'Confirm'}
                                </Button>
                            </div>
                        </section>
                    </div>
                )}
            </div>
        </>
    );
}