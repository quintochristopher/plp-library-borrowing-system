<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $meta['title'] }}</title>
    <style>
        @page {
            size: A4 portrait;
            margin: 74px 34px 62px 34px;
        }

        @page :first {
            margin: 0;
        }

        * {
            box-sizing: border-box;
        }

        body {
            font-family: Helvetica, Arial, sans-serif;
            font-size: 8.5pt;
            line-height: 1.45;
            color: #334155;
            margin: 0;
            padding: 0;
        }

        .running-header {
            position: fixed;
            top: -52px;
            left: 0;
            right: 0;
            height: 36px;
            border-bottom: 1.5px solid #166534;
            padding-bottom: 6px;
        }

        .running-header-table {
            width: 100%;
            border-collapse: collapse;
        }

        .running-header-left {
            font-size: 8pt;
            color: #166534;
            text-transform: uppercase;
            letter-spacing: 0.6px;
        }

        .running-header-sub {
            font-size: 7.5pt;
            color: #64748b;
        }

        .running-header-right {
            text-align: right;
            font-size: 7.5pt;
            color: #475569;
        }

        .running-footer {
            position: fixed;
            bottom: -42px;
            left: 0;
            right: 0;
            height: 28px;
            border-top: 1px solid #cbd5e1;
            padding-top: 6px;
            font-size: 7.5pt;
            color: #64748b;
        }

        .cover-page {
            position: relative;
            width: 100%;
            height: 100%;
            background: #ffffff;
            z-index: 10;
            page-break-after: always;
        }

        .cover-top-band {
            height: 18px;
            background-color: #14532d;
            width: 100%;
        }

        .cover-accent-strip {
            height: 4px;
            background-color: #0d9488;
            width: 100%;
        }

        .cover-inner {
            padding: 58px 54px 48px 54px;
        }

        .cover-logos {
            margin-bottom: 24px;
        }

        .cover-logos img {
            height: 64px;
            width: auto;
            vertical-align: middle;
        }

        .cover-institution {
            font-size: 11.5pt;
            color: #14532d;
            letter-spacing: 1.1px;
            text-transform: uppercase;
            margin: 0 0 4px 0;
        }

        .cover-department {
            font-size: 9.5pt;
            color: #475569;
            margin: 0 0 42px 0;
        }

        .cover-eyebrow {
            font-size: 8pt;
            letter-spacing: 1.6px;
            text-transform: uppercase;
            color: #0d9488;
            margin: 0 0 10px 0;
        }

        .cover-title {
            font-size: 23pt;
            color: #0f172a;
            line-height: 1.2;
            margin: 0 0 14px 0;
        }

        .cover-subtitle {
            font-size: 10pt;
            color: #475569;
            margin: 0 0 34px 0;
            max-width: 500px;
        }

        .cover-divider {
            width: 72px;
            height: 3.5px;
            background-color: #166534;
            margin: 0 0 34px 0;
        }

        .cover-meta-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-left: 4px solid #166534;
            border-radius: 4px;
            padding: 18px 22px;
        }

        .cover-meta-table {
            width: 100%;
            border-collapse: collapse;
        }

        .cover-meta-table td {
            padding: 6px 4px;
            vertical-align: top;
            font-size: 9pt;
            border-bottom: 1px solid #e2e8f0;
        }

        .cover-meta-table tr:last-child td {
            border-bottom: none;
        }

        .meta-label {
            width: 34%;
            color: #64748b;
        }

        .meta-value {
            color: #0f172a;
            font-weight: bold;
        }

        .cover-footer {
            position: absolute;
            bottom: 36px;
            left: 54px;
            right: 54px;
            border-top: 1px solid #e2e8f0;
            padding-top: 10px;
            font-size: 7.5pt;
            color: #64748b;
        }

        .section {
            margin-bottom: 20px;
        }

        .section-heading {
            font-size: 11.5pt;
            color: #14532d;
            border-bottom: 1.5px solid #e2e8f0;
            padding-bottom: 4px;
            margin: 0 0 10px 0;
        }

        .narrative-box {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-left: 3px solid #0d9488;
            padding: 10px 14px;
            margin-bottom: 12px;
            font-size: 8.8pt;
            color: #1e293b;
        }

        .kpi-table {
            width: 100%;
            border-collapse: separate;
            border-spacing: 8px 0;
            margin: 0 -8px 12px -8px;
        }

        .kpi-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 4px;
            padding: 10px 12px;
            width: 25%;
        }

        .kpi-label {
            font-size: 7.2pt;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #64748b;
            margin-bottom: 4px;
        }

        .kpi-value {
            font-size: 15pt;
            font-weight: bold;
            color: #0f172a;
        }

        .kpi-value-failed {
            color: #b91c1c;
        }

        table.data-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            margin-top: 6px;
            font-size: 7.6pt;
        }

        table.data-table th {
            background-color: #f1f5f9;
            color: #1e293b;
            text-align: left;
            padding: 5px 6px;
            border: 1px solid #cbd5e1;
            font-weight: bold;
            word-wrap: break-word;
            overflow-wrap: break-word;
        }

        table.data-table td {
            padding: 4.5px 6px;
            border: 1px solid #e2e8f0;
            vertical-align: top;
            word-wrap: break-word;
            overflow-wrap: break-word;
        }

        table.data-table-compact {
            font-size: 7.2pt;
        }

        table.data-table-compact th,
        table.data-table-compact td {
            padding: 4px 5px;
        }

        table.data-table tr:nth-child(even) td {
            background-color: #fafafa;
        }

        .text-right {
            text-align: right;
        }

        .text-center {
            text-align: center;
        }

        .muted {
            color: #64748b;
            font-size: 6.8pt;
            word-wrap: break-word;
        }

        .break-all {
            word-break: break-all;
        }

        .badge {
            display: inline-block;
            padding: 1px 4px;
            border-radius: 3px;
            font-size: 6.6pt;
            font-weight: bold;
            white-space: nowrap;
        }

        .badge-success {
            background-color: #dcfce7;
            color: #166534;
        }

        .badge-failed {
            background-color: #fee2e2;
            color: #991b1b;
        }

        .code {
            font-family: Courier, monospace;
            font-size: 6.7pt;
            color: #334155;
            word-break: break-all;
        }

        .notice {
            margin-top: 6px;
            font-size: 7.5pt;
            color: #64748b;
            font-style: italic;
        }
    </style>
</head>
<body>
    {{-- Cover Page --}}
    <div class="cover-page">
        <div class="cover-top-band"></div>
        <div class="cover-accent-strip"></div>
        <div class="cover-inner">
            @if (!empty($meta['logo']))
                <div class="cover-logos">
                    <img src="{{ $meta['logo'] }}" alt="Institution Logo">
                </div>
            @endif

            <p class="cover-institution">{{ $meta['institutionName'] }}</p>
            <p class="cover-department">{{ $meta['libraryName'] }}</p>

            <p class="cover-eyebrow">Official Administrative Audit Record</p>
            <h1 class="cover-title">{{ $meta['title'] }}</h1>
            <p class="cover-subtitle">
                Centralized log of authenticated CRUD operations, security events, circulation workflows, and administrative actions recorded by {{ $meta['systemName'] }}.
            </p>
            <div class="cover-divider"></div>

            <div class="cover-meta-card">
                <table class="cover-meta-table">
                    <tr>
                        <td class="meta-label">Reference Number</td>
                        <td class="meta-value">{{ $meta['referenceNumber'] }}</td>
                    </tr>
                    <tr>
                        <td class="meta-label">Reporting Period</td>
                        <td class="meta-value">{{ $meta['periodLabel'] }} ({{ $meta['periodRangeText'] }})</td>
                    </tr>
                    <tr>
                        <td class="meta-label">Prepared By</td>
                        <td class="meta-value">{{ $meta['preparedByName'] }} ({{ $meta['preparedByRole'] }})</td>
                    </tr>
                    <tr>
                        <td class="meta-label">Generated On</td>
                        <td class="meta-value">{{ $meta['generatedAt'] }}</td>
                    </tr>
                    <tr>
                        <td class="meta-label">Applied Filters</td>
                        <td class="meta-value">
                            {{ count($meta['appliedFilters']) > 0 ? implode(' | ', $meta['appliedFilters']) : 'None (all matching events in period)' }}
                        </td>
                    </tr>
                </table>
            </div>
        </div>
        <div class="cover-footer">
            {{ $meta['confidentiality'] }}
        </div>
    </div>

    {{-- Running Header & Footer for Content Pages --}}
    <div class="running-header">
        <table class="running-header-table">
            <tr>
                <td>
                    <div class="running-header-left">{{ $meta['title'] }}</div>
                    <div class="running-header-sub">{{ $meta['institutionName'] }} — {{ $meta['libraryName'] }}</div>
                </td>
                <td class="running-header-right">
                    <div>Ref: {{ $meta['referenceNumber'] }}</div>
                    <div>{{ $meta['periodRangeText'] }}</div>
                </td>
            </tr>
        </table>
    </div>

    <div class="running-footer">
        {{ $meta['confidentiality'] }} &nbsp;|&nbsp; Generated {{ $meta['generatedDateShort'] }}
    </div>

    {{-- Executive Summary --}}
    @if ($sections['executive_summary'])
        <div class="section">
            <h2 class="section-heading">1. Executive Summary</h2>
            <div class="narrative-box">{{ $narrative }}</div>

            <table class="kpi-table">
                <tr>
                    <td class="kpi-card">
                        <div class="kpi-label">Total Events</div>
                        <div class="kpi-value">{{ number_format($summary['total']) }}</div>
                    </td>
                    <td class="kpi-card">
                        <div class="kpi-label">Succeeded</div>
                        <div class="kpi-value">{{ number_format($summary['success']) }}</div>
                    </td>
                    <td class="kpi-card">
                        <div class="kpi-label">Failed Events</div>
                        <div class="kpi-value {{ $summary['failed'] > 0 ? 'kpi-value-failed' : '' }}">{{ number_format($summary['failed']) }}</div>
                    </td>
                    <td class="kpi-card">
                        <div class="kpi-label">Unique Actors</div>
                        <div class="kpi-value">{{ number_format($summary['uniqueActors']) }}</div>
                    </td>
                </tr>
            </table>
        </div>
    @endif

    {{-- Module Breakdown --}}
    @if ($sections['module_breakdown'])
        <div class="section">
            <h2 class="section-heading">Activity by Module</h2>
            @if (count($moduleBreakdown) === 0)
                <p class="muted">No module activity recorded for this reporting period.</p>
            @else
                <table class="data-table">
                    <thead>
                        <tr>
                            <th style="width: 36%;">Module</th>
                            <th style="width: 16%;" class="text-right">Total Events</th>
                            <th style="width: 16%;" class="text-right">Succeeded</th>
                            <th style="width: 16%;" class="text-right">Failed</th>
                            <th style="width: 16%;" class="text-right">Share</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($moduleBreakdown as $row)
                            <tr>
                                <td>{{ $row['label'] }}</td>
                                <td class="text-right">{{ number_format($row['total']) }}</td>
                                <td class="text-right">{{ number_format($row['success']) }}</td>
                                <td class="text-right">{{ number_format($row['failed']) }}</td>
                                <td class="text-right">{{ number_format($row['share'], 1) }}%</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            @endif
        </div>
    @endif

    {{-- Activity Category Breakdown --}}
    @if ($sections['category_breakdown'])
        <div class="section">
            <h2 class="section-heading">Activity by Type</h2>
            @if (count($categoryBreakdown) === 0)
                <p class="muted">No activity categories recorded for this reporting period.</p>
            @else
                <table class="data-table">
                    <thead>
                        <tr>
                            <th style="width: 56%;">Activity Type</th>
                            <th style="width: 22%;" class="text-right">Total Events</th>
                            <th style="width: 22%;" class="text-right">Share</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($categoryBreakdown as $row)
                            <tr>
                                <td>{{ $row['label'] }}</td>
                                <td class="text-right">{{ number_format($row['total']) }}</td>
                                <td class="text-right">{{ number_format($row['share'], 1) }}%</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            @endif
        </div>
    @endif

    {{-- Most Active Users --}}
    @if ($sections['top_actors'])
        <div class="section">
            <h2 class="section-heading">Most Active Users</h2>
            @if (count($topActors) === 0)
                <p class="muted">No user activity recorded for this reporting period.</p>
            @else
                <table class="data-table">
                    <thead>
                        <tr>
                            <th style="width: 25%;">Actor</th>
                            <th style="width: 33%;">Email</th>
                            <th style="width: 16%;">Role</th>
                            <th style="width: 14%;" class="text-right">Total Events</th>
                            <th style="width: 12%;" class="text-right">Failed</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($topActors as $actor)
                            <tr>
                                <td>{{ $actor['name'] }}</td>
                                <td class="break-all">{{ $actor['email'] }}</td>
                                <td>{{ $actor['role'] }}</td>
                                <td class="text-right">{{ number_format($actor['total']) }}</td>
                                <td class="text-right">{{ number_format($actor['failed']) }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            @endif
        </div>
    @endif

    {{-- Failed / Security Events --}}
    @if ($sections['failed_events'])
        <div class="section">
            <h2 class="section-heading">Failed &amp; Security-Alert Events</h2>
            @if (count($failedEvents) === 0)
                <p class="muted">No failed events were recorded during this reporting period.</p>
            @else
                <table class="data-table data-table-compact">
                    <thead>
                        <tr>
                            <th style="width: 15%;">Timestamp (PHT)</th>
                            <th style="width: 22%;">Actor / Email</th>
                            <th style="width: 18%;">Action</th>
                            <th style="width: 32%;">Description</th>
                            <th style="width: 13%;">IP Address</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($failedEvents as $event)
                            <tr>
                                <td>{{ $event['occurred_at'] }}</td>
                                <td>
                                    <div>{{ $event['actor_name'] }}</div>
                                    <div class="muted break-all">{{ $event['actor_email'] }}</div>
                                </td>
                                <td><span class="code">{{ $event['action'] }}</span></td>
                                <td>{{ $event['description'] }}</td>
                                <td class="code">{{ $event['ip_address'] }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
                @if ($failedTruncated)
                    <p class="notice">Showing the 100 most recent failed events. Narrow the date range or filters to inspect older entries.</p>
                @endif
            @endif
        </div>
    @endif

    {{-- Detailed Chronological Log --}}
    @if ($sections['detailed_records'])
        <div class="section">
            <h2 class="section-heading">Detailed Audit Log Records</h2>
            @if (count($detailedRecords) === 0)
                <p class="muted">No audit records match the selected period and filters.</p>
            @else
                <table class="data-table data-table-compact">
                    <thead>
                        <tr>
                            <th style="width: 13%;">Timestamp (PHT)</th>
                            <th style="width: 16%;">Actor</th>
                            <th style="width: 19%;">Module / Action</th>
                            <th style="width: 15%;">Resource</th>
                            <th style="width: 27%;">Description</th>
                            <th style="width: 10%;" class="text-center">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($detailedRecords as $record)
                            <tr>
                                <td>{{ $record['occurred_at'] }}</td>
                                <td>
                                    <div>{{ $record['actor_name'] }}</div>
                                    <div class="muted">{{ $record['actor_role'] }}</div>
                                </td>
                                <td>
                                    <div>{{ $record['module_label'] }}</div>
                                    <div class="code">{{ $record['action'] }}</div>
                                </td>
                                <td>{{ $record['subject'] }}</td>
                                <td>{{ $record['description'] }}</td>
                                <td class="text-center">
                                    <span class="badge {{ $record['status'] === 'failed' ? 'badge-failed' : 'badge-success' }}">
                                        {{ $record['status_label'] }}
                                    </span>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
                @if ($detailedTruncated)
                    <p class="notice">Showing the {{ number_format($maxDetailedRecords) }} most recent matching records. Narrow the reporting period or filters to export older records.</p>
                @endif
            @endif
        </div>
    @endif

    <script type="text/php">
        if (isset($pdf)) {
            $pdf->page_script('
                if ($PAGE_NUM > 1) {
                    $font = $fontMetrics->get_font("Helvetica", "normal");
                    $size = 7.5;
                    $color = array(0.39, 0.45, 0.55);
                    $text = "Page " . ($PAGE_NUM - 1) . " of " . ($PAGE_COUNT - 1);
                    $width = $fontMetrics->get_text_width($text, $font, $size);
                    $pdf->text($pdf->get_width() - 34 - $width, $pdf->get_height() - 36, $text, $font, $size, $color);
                }
            ');
        }
    </script>
</body>
</html>
