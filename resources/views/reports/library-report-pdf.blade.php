<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $title }}</title>
    <style>
        @page { margin: 36pt 42pt 48pt; }
        body { font-family: 'DejaVu Sans', sans-serif; font-size: 9pt; color: #182923; }
        .brand { border-bottom: 2pt solid #185747; padding-bottom: 12pt; margin-bottom: 18pt; }
        .brand img { width: 40pt; height: 40pt; float: left; margin-right: 10pt; }
        .brand p { margin: 3pt 0; }
        .institution { font-weight: bold; font-size: 12pt; color: #185747; }
        .muted { color: #475952; }
        h1 { font-size: 24pt; margin: 0 0 4pt; }
        h2 { font-size: 12pt; margin: 16pt 0 6pt; page-break-after: avoid; }
        p { margin: 0 0 6pt; }
        .filters { background: #eef5f2; padding: 8pt 10pt; margin: 12pt 0; overflow-wrap: break-word; }
        .filters p:last-child { margin-bottom: 0; }
        table { width: 100%; border-collapse: collapse; table-layout: fixed; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th, td { padding: 6pt 4pt; vertical-align: top; text-align: left; overflow-wrap: break-word; }
        th { background: #185747; color: #fff; font-size: 8pt; }
        td { border-bottom: 1px solid #dbe6e0; }
        tbody tr:nth-child(even) { background: #f6f9f7; }
        .number { text-align: right; }
        .summary th { background: #eef5f2; color: #185747; }
        .summary td { font-size: 12pt; font-weight: bold; }
        .inventory-title { width: 30%; }
        .borrowing-title { width: 60%; }
    </style>
</head>
<body>
    <header class="brand">
        @if ($logo)
            <img src="{{ $logo }}" alt="PLP Learning Resource Center">
        @endif
        <p class="institution">Pamantasan ng Lungsod ng Pasig</p>
        <p class="muted">Learning Resource Center — University Library</p>
        <div style="clear: both"></div>
    </header>

    <h1>{{ $title }}</h1>
    <p class="muted">Generated {{ $generatedAt }}</p>
    <p>{{ $scope }}</p>

    @if ($isInventory)
        @php
            $searchTitle = trim($filters['search'] ?? '');
            $copyColumns = [
                'total' => 'Total copies',
                'available' => 'Available status',
                'reserved' => 'Reserved',
                'borrowed' => 'Borrowed',
                'damaged' => 'Damaged',
                'lost' => 'Lost',
            ];
        @endphp
        <div class="filters">
            <p><strong>Book title</strong> {{ $searchTitle === '' ? 'Any title' : $searchTitle }}</p>
            <p><strong>Category</strong> {{ $categoryName }}</p>
            <p><strong>Copy status</strong> {{ isset($filters['status']) ? ucfirst($filters['status']) : 'All statuses' }}</p>
        </div>
        @if (isset($filters['status']))
            <p class="muted">The copy-status filter matches titles with at least one copy in the selected status. Totals and row counts include all copies on those titles.</p>
        @endif

        <h2>Totals across matching titles</h2>
        <table class="summary">
            <thead><tr>
                @foreach ($copyColumns as $label)
                    <th scope="col">{{ $label }}</th>
                @endforeach
            </tr></thead>
            <tbody><tr>
                @foreach ($copyColumns as $key => $label)
                    <td>{{ number_format($summary[$key]) }}</td>
                @endforeach
            </tr></tbody>
        </table>

        <h2>Copies by title</h2>
        <p class="muted">Borrowable copies are available copies on active titles.</p>
        @if ($rows->isEmpty())
            <p>No titles match these filters.</p>
        @else
            <table>
                <thead><tr>
                    <th scope="col" class="inventory-title">Book title</th>
                    @foreach ($copyColumns as $label)
                        <th scope="col" class="number">{{ $label }}</th>
                    @endforeach
                    <th scope="col" class="number">Borrowable</th>
                </tr></thead>
                <tbody>
                    @foreach ($rows as $row)
                        <tr>
                            <td>
                                <strong>{{ $row['book']['title'] }}</strong><br>
                                <span class="muted">
                                    {{ $row['book']['is_archived'] ? 'Archived' : 'Active' }}
                                    @if ($row['category'])
                                        · {{ $row['category'] }}
                                    @endif
                                </span>
                            </td>
                            @foreach ($copyColumns as $key => $label)
                                <td class="number">{{ number_format($row['counts'][$key]) }}</td>
                            @endforeach
                            <td class="number">{{ number_format($row['borrowable_copies']) }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @endif
    @else
        <div class="filters">
            <p><strong>Start date</strong> {{ $period['start_date'] ?? 'Any start date' }}</p>
            <p><strong>End date (inclusive)</strong> {{ $period['end_date'] ?? 'Any end date' }}</p>
        </div>

        <h2>Period totals</h2>
        <table class="summary">
            <thead><tr>
                <th scope="col">Loans released in period</th>
                <th scope="col">Returns recorded in period</th>
            </tr></thead>
            <tbody><tr>
                <td>{{ number_format($totals['released']) }}</td>
                <td>{{ number_format($totals['returned']) }}</td>
            </tr></tbody>
        </table>

        <h2>Current loans across all release dates</h2>
        <table class="summary">
            <thead><tr>
                <th scope="col">Outstanding as of generation</th>
                <th scope="col">Overdue as of generation</th>
            </tr></thead>
            <tbody><tr>
                <td>{{ number_format($totals['current_outstanding']) }}</td>
                <td>{{ number_format($totals['current_overdue']) }}</td>
            </tr></tbody>
        </table>

        <h2>Activity by title</h2>
        @if ($rows->isEmpty())
            <p>No borrowing activity matches this period.</p>
        @else
            <table>
                <thead><tr>
                    <th scope="col" class="borrowing-title">Book title</th>
                    <th scope="col" class="number">Loans released</th>
                    <th scope="col" class="number">Returns recorded</th>
                </tr></thead>
                <tbody>
                    @foreach ($rows as $row)
                        <tr>
                            <td>{{ $row['book']['title'] }}</td>
                            <td class="number">{{ number_format($row['released']) }}</td>
                            <td class="number">{{ number_format($row['returned']) }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @endif
    @endif
</body>
</html>
