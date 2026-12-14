<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $meta['title'] }}</title>
    <style>
        @page {
            size: A4 portrait;
            margin: 74px 44px 62px 44px;
        }

        @page :first {
            margin: 0;
        }

        * {
            box-sizing: border-box;
        }

        body {
            font-family: Helvetica, Arial, sans-serif;
            font-size: 9pt;
            line-height: 1.5;
            color: #334155;
            margin: 0;
            padding: 0;
        }

        /* Running Header & Footer (appear on pages 2..N; cover hides them with white overlay or z-index) */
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
            font-weight: normal;
            color: #166534;
            text-transform: uppercase;
            letter-spacing: 0.6px;
        }

        .running-header-sub {
            font-size: 7.5pt;
            font-weight: normal;
            color: #64748b;
            text-transform: none;
            letter-spacing: 0;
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

        /* Page 1 Cover */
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
            margin-right: 12px;
        }

        .cover-institution {
            font-size: 11.5pt;
            font-weight: normal;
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
            font-weight: normal;
            letter-spacing: 1.6px;
            text-transform: uppercase;
            color: #0d9488;
            margin: 0 0 10px 0;
        }

        .cover-title {
            font-size: 23pt;
            font-weight: normal;
            color: #0f172a;
            line-height: 1.2;
            letter-spacing: -0.2px;
            margin: 0 0 14px 0;
        }

        .cover-subtitle {
            font-size: 10.5pt;
            color: #475569;
            margin: 0 0 36px 0;
            max-width: 500px;
        }

        .cover-divider {
            width: 72px;
            height: 3.5px;
            background-color: #166534;
            margin: 0 0 36px 0;
        }

        .cover-meta-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-left: 4px solid #166534;
            border-radius: 4px;
            padding: 18px 22px;
            margin-top: 10px;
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

        .cover-meta-label {
            width: 34%;
            color: #64748b;
            font-weight: normal;
            text-transform: uppercase;
            font-size: 7.5pt;
            letter-spacing: 0.6px;
            padding-top: 8px;
        }

        .cover-meta-value {
            width: 66%;
            color: #0f172a;
            font-weight: normal;
        }

        .cover-footer {
            position: absolute;
            bottom: 36px;
            left: 54px;
            right: 54px;
            border-top: 1px solid #e2e8f0;
            padding-top: 12px;
            font-size: 8pt;
            color: #64748b;
        }

        /* Section Layout */
        .section-page {
            page-break-before: always;
        }

        .section-page.first-content-page {
            page-break-before: avoid;
        }

        .section-eyebrow {
            font-size: 7.5pt;
            font-weight: normal;
            text-transform: uppercase;
            letter-spacing: 1.2px;
            color: #0d9488;
            margin: 0 0 3px 0;
        }

        .section-title {
            font-size: 14.5pt;
            font-weight: normal;
            color: #0f172a;
            margin: 0 0 6px 0;
            padding-bottom: 7px;
            border-bottom: 1.5px solid #166534;
        }

        .section-intro {
            font-size: 8.8pt;
            color: #475569;
            margin: 8px 0 16px 0;
        }

        .subsection-title {
            font-size: 10.5pt;
            font-weight: normal;
            color: #14532d;
            margin: 18px 0 8px 0;
            letter-spacing: 0.1px;
        }

        /* KPI Summary Grid */
        .kpi-grid {
            width: 100%;
            border-collapse: separate;
            border-spacing: 8px;
            margin: 0 -8px 14px -8px;
        }

        .kpi-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-top: 3px solid #166534;
            border-radius: 4px;
            padding: 12px 14px;
            vertical-align: top;
            width: 33.33%;
        }

        .kpi-card.teal {
            border-top-color: #0d9488;
        }

        .kpi-card-label {
            font-size: 7.2pt;
            font-weight: normal;
            text-transform: uppercase;
            letter-spacing: 0.6px;
            color: #64748b;
            margin: 0 0 6px 0;
        }

        .kpi-card-value {
            font-size: 17pt;
            font-weight: normal;
            color: #0f172a;
            margin: 0 0 4px 0;
        }

        .kpi-card-sub {
            font-size: 7.8pt;
            color: #64748b;
            margin: 0;
        }

        .delta-up {
            color: #15803d;
            font-weight: normal;
        }

        .delta-down {
            color: #b91c1c;
            font-weight: normal;
        }

        /* Callout / Narrative Boxes */
        .narrative-box {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-left: 3.5px solid #166534;
            border-radius: 4px;
            padding: 14px 18px;
            margin: 12px 0 16px 0;
        }

        .narrative-box p {
            margin: 0 0 8px 0;
            font-size: 9.2pt;
            color: #1e293b;
            text-align: justify;
        }

        .narrative-box p:last-child {
            margin-bottom: 0;
        }

        /* Data Tables */
        table.data-table {
            width: 100%;
            border-collapse: collapse;
            margin: 8px 0 16px 0;
            font-size: 8.5pt;
        }

        table.data-table thead {
            display: table-header-group;
        }

        table.data-table tr {
            page-break-inside: avoid;
        }

        table.data-table th {
            background-color: #14532d;
            color: #ffffff;
            font-weight: normal;
            text-align: left;
            padding: 7px 9px;
            font-size: 7.5pt;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            border: 1px solid #14532d;
        }

        table.data-table th.num,
        table.data-table td.num {
            text-align: right;
        }

        table.data-table th.center,
        table.data-table td.center {
            text-align: center;
        }

        table.data-table td {
            padding: 7px 9px;
            border-bottom: 1px solid #e2e8f0;
            border-left: 1px solid #f1f5f9;
            border-right: 1px solid #f1f5f9;
            vertical-align: top;
            color: #1e293b;
        }

        table.data-table tbody tr:nth-child(even) {
            background-color: #f8fafc;
        }

        .cell-primary {
            font-weight: normal;
            color: #0f172a;
        }

        .cell-muted {
            font-size: 7.5pt;
            color: #64748b;
            display: block;
            margin-top: 1px;
        }

        .badge {
            display: inline-block;
            padding: 2px 7px;
            border-radius: 3px;
            font-size: 7.4pt;
            font-weight: normal;
        }

        .badge-view {
            background-color: #dcfce7;
            color: #166534;
        }

        .badge-download {
            background-color: #ccfbf1;
            color: #0f766e;
        }

        /* Chart Frames */
        .chart-frame {
            border: 1px solid #e2e8f0;
            border-radius: 4px;
            padding: 12px 14px;
            margin: 0 0 14px 0;
            background-color: #ffffff;
            page-break-inside: avoid;
        }

        .chart-title {
            font-size: 9.5pt;
            font-weight: normal;
            color: #0f172a;
            margin: 0 0 2px 0;
        }

        .chart-caption {
            font-size: 7.8pt;
            color: #64748b;
            margin: 0 0 8px 0;
        }

        .chart-img {
            width: 100%;
            height: auto;
            display: block;
        }

        .empty-state {
            border: 1px dashed #cbd5e1;
            background-color: #f8fafc;
            border-radius: 4px;
            padding: 18px;
            text-align: center;
            color: #64748b;
            font-size: 8.8pt;
            margin: 8px 0 14px 0;
        }

        /* Insights & Recommendations */
        .insight-block {
            border: 1px solid #e2e8f0;
            border-radius: 4px;
            padding: 12px 16px;
            margin: 0 0 14px 0;
            page-break-inside: avoid;
        }

        .insight-block.observations {
            border-left: 4px solid #166534;
            background-color: #ffffff;
        }

        .insight-block.recommendations {
            border-left: 4px solid #0d9488;
            background-color: #f8fafc;
        }

        .insight-block-title {
            font-size: 9.5pt;
            font-weight: normal;
            color: #14532d;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin: 0 0 8px 0;
        }

        .insight-list {
            margin: 0;
            padding-left: 16px;
        }

        .insight-list li {
            margin-bottom: 5px;
            font-size: 8.8pt;
            color: #334155;
        }

        .insight-list li:last-child {
            margin-bottom: 0;
        }

        .signoff-box {
            margin-top: 24px;
            border-top: 1.5px solid #cbd5e1;
            padding-top: 14px;
            page-break-inside: avoid;
        }

        .signoff-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 8.2pt;
            color: #475569;
        }

        .signoff-table td {
            vertical-align: top;
            padding: 2px 4px;
        }
    </style>
</head>
<body>
    @php
        $formatDelta = function (array $metric): string {
            if ($metric['changePercent'] === null) {
                return 'No prior baseline';
            }
            $prefix = $metric['changePercent'] > 0 ? '+' : '';
            return $prefix . number_format((float) $metric['changePercent'], 1) . '%';
        };
        $firstSectionRendered = false;
    @endphp

    {{-- Running Header & Footer for Content Pages --}}
    <div class="running-header">
        <table class="running-header-table">
            <tr>
                <td>
                    <div class="running-header-left">{{ $meta['institutionName'] }}</div>
                    <div class="running-header-sub">{{ $meta['libraryName'] }}</div>
                </td>
                <td class="running-header-right">
                    <div style="color: #0f172a;">{{ $meta['title'] }}</div>
                    <div>Ref: {{ $meta['referenceNumber'] }} &middot; {{ $meta['periodLabel'] }}</div>
                </td>
            </tr>
        </table>
    </div>

    <div class="running-footer">
        {{ $meta['confidentiality'] }} &middot; Generated {{ $meta['generatedDateShort'] }}
    </div>

    {{-- ===================================================================== --}}
    {{-- PAGE 1: OFFICIAL REPORT COVER                                         --}}
    {{-- ===================================================================== --}}
    <div class="cover-page">
        <div class="cover-top-band"></div>
        <div class="cover-accent-strip"></div>

        <div class="cover-inner">
            @if ($meta['logo'])
                <div class="cover-logos">
                    <img src="{{ $meta['logo'] }}" alt="PLP Learning Resource Center Logo">
                </div>
            @endif

            <p class="cover-institution">{{ $meta['institutionName'] }}</p>
            <p class="cover-department">{{ $meta['libraryName'] }}</p>

            <p class="cover-eyebrow">Official Institutional Analytics Report</p>
            <h1 class="cover-title">{{ $meta['title'] }}</h1>
            <p class="cover-subtitle">
                Comprehensive assessment of digital book PDF viewing, downloading, user engagement,
                and collection utilization recorded by the {{ $meta['systemName'] }}.
            </p>
            <div class="cover-divider"></div>

            <div class="cover-meta-card">
                <table class="cover-meta-table">
                    <tr>
                        <td class="cover-meta-label">Reference Number</td>
                        <td class="cover-meta-value" style="color: #0f172a;">{{ $meta['referenceNumber'] }}</td>
                    </tr>
                    <tr>
                        <td class="cover-meta-label">Reporting Period</td>
                        <td class="cover-meta-value">
                            {{ $meta['periodLabel'] }}<br>
                            <span style="color: #64748b; font-size: 8.4pt;">{{ $meta['periodRangeText'] }}</span>
                        </td>
                    </tr>
                    <tr>
                        <td class="cover-meta-label">Activity Scope</td>
                        <td class="cover-meta-value">{{ $meta['activityTypeLabel'] }}</td>
                    </tr>
                    <tr>
                        <td class="cover-meta-label">Date &amp; Time Generated</td>
                        <td class="cover-meta-value">{{ $meta['generatedAt'] }}</td>
                    </tr>
                    <tr>
                        <td class="cover-meta-label">Prepared By</td>
                        <td class="cover-meta-value">
                            {{ $meta['preparedByName'] }}
                            <span style="color: #64748b;">({{ $meta['preparedByRole'] }})</span>
                        </td>
                    </tr>
                </table>
            </div>
        </div>

        <div class="cover-footer">
            <strong>{{ $meta['institutionName'] }}</strong> &mdash; {{ $meta['libraryName'] }}<br>
            {{ $meta['confidentiality'] }}
        </div>
    </div>

    {{-- ===================================================================== --}}
    {{-- PAGE 2: EXECUTIVE SUMMARY                                             --}}
    {{-- ===================================================================== --}}
    @if ($sections['executive_summary'])
        <div class="section-page {{ ! $firstSectionRendered ? 'first-content-page' : '' }}">
            @php $firstSectionRendered = true; @endphp
            <p class="section-eyebrow">Section 01</p>
            <h2 class="section-title">Executive Summary</h2>
            <p class="section-intro">
                Summary of digital resource engagement recorded between <strong>{{ $meta['periodRangeText'] }}</strong>
                under filter scope: <strong>{{ $meta['activityTypeLabel'] }}</strong>.
            </p>

            <table class="kpi-grid">
                <tr>
                    <td class="kpi-card">
                        <p class="kpi-card-label">Total Digital Views</p>
                        <p class="kpi-card-value">{{ number_format($summary['totalViews']['value']) }}</p>
                        <p class="kpi-card-sub">
                            @if ($summary['totalViews']['changePercent'] !== null)
                                <span class="{{ $summary['totalViews']['changePercent'] >= 0 ? 'delta-up' : 'delta-down' }}">
                                    {{ $formatDelta($summary['totalViews']) }}
                                </span> vs. prior period
                            @else
                                Recorded PDF view events
                            @endif
                        </p>
                    </td>
                    <td class="kpi-card teal">
                        <p class="kpi-card-label">Total PDF Downloads</p>
                        <p class="kpi-card-value">{{ number_format($summary['totalDownloads']['value']) }}</p>
                        <p class="kpi-card-sub">
                            @if ($summary['totalDownloads']['changePercent'] !== null)
                                <span class="{{ $summary['totalDownloads']['changePercent'] >= 0 ? 'delta-up' : 'delta-down' }}">
                                    {{ $formatDelta($summary['totalDownloads']) }}
                                </span> vs. prior period
                            @else
                                Successful PDF downloads
                            @endif
                        </p>
                    </td>
                    <td class="kpi-card">
                        <p class="kpi-card-label">Unique Users</p>
                        <p class="kpi-card-value">{{ number_format($summary['uniqueUsers']['value']) }}</p>
                        <p class="kpi-card-sub">
                            @if ($summary['uniqueUsers']['changePercent'] !== null)
                                <span class="{{ $summary['uniqueUsers']['changePercent'] >= 0 ? 'delta-up' : 'delta-down' }}">
                                    {{ $formatDelta($summary['uniqueUsers']) }}
                                </span> vs. prior period
                            @else
                                Distinct active accounts
                            @endif
                        </p>
                    </td>
                </tr>
            </table>

            <div class="narrative-box">
                @foreach ($narrative as $paragraph)
                    <p>{{ $paragraph }}</p>
                @endforeach
            </div>

            <h3 class="subsection-title">Key Highlights</h3>
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 30%;">Highlight</th>
                        <th>Recorded Result</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td class="cell-primary">Most Accessed Digital Book</td>
                        <td>
                            @if ($summary['mostAccessedBook'])
                                <strong>{{ $summary['mostAccessedBook']['title'] }}</strong>
                                by {{ $summary['mostAccessedBook']['author'] }}
                                ({{ number_format($summary['mostAccessedBook']['views']) }} views)
                            @else
                                No digital book views recorded in this period.
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td class="cell-primary">Most Downloaded Digital Book</td>
                        <td>
                            @if ($summary['mostDownloadedBook'])
                                <strong>{{ $summary['mostDownloadedBook']['title'] }}</strong>
                                by {{ $summary['mostDownloadedBook']['author'] }}
                                ({{ number_format($summary['mostDownloadedBook']['downloads']) }} downloads)
                            @else
                                No PDF downloads recorded in this period.
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td class="cell-primary">Digital Collection Engagement</td>
                        <td>
                            @if ($insights['engagementRate'] !== null)
                                <strong>{{ number_format((float) $insights['engagementRate'], 1) }}%</strong>
                                ({{ number_format($insights['engagedDigitalBooks']) }} of {{ number_format($insights['totalDigitalBooks']) }} active digital titles accessed)
                            @else
                                No active digital titles currently cataloged.
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td class="cell-primary">Download Conversion Rate</td>
                        <td>
                            @if ($insights['downloadConversionRate'] !== null)
                                <strong>{{ number_format((float) $insights['downloadConversionRate'], 1) }}%</strong>
                                (downloads relative to total digital PDF views)
                            @else
                                Not applicable (no digital views recorded in period).
                            @endif
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    @endif

    {{-- ===================================================================== --}}
    {{-- PAGE 3: STATISTICAL OVERVIEW                                          --}}
    {{-- ===================================================================== --}}
    @if ($sections['overview_statistics'])
        <div class="section-page {{ ! $firstSectionRendered ? 'first-content-page' : '' }}">
            @php $firstSectionRendered = true; @endphp
            <p class="section-eyebrow">Section 02</p>
            <h2 class="section-title">Statistical Overview</h2>
            <p class="section-intro">
                Quantitative metrics for <strong>{{ $meta['periodRangeText'] }}</strong> compared against the immediately
                preceding equivalent period (<strong>{{ $meta['previousPeriodText'] }}</strong>).
            </p>

            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 24%;">Metric</th>
                        <th style="width: 34%;">Description &amp; Basis</th>
                        <th class="num" style="width: 14%;">Current</th>
                        <th class="num" style="width: 14%;">Prior</th>
                        <th class="num" style="width: 14%;">Change</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td class="cell-primary">Total Views</td>
                        <td>
                            Total recorded digital book viewing activities
                            <span class="cell-muted">Basis: Activity count</span>
                        </td>
                        <td class="num cell-primary">{{ number_format($summary['totalViews']['value']) }}</td>
                        <td class="num">{{ number_format($summary['totalViews']['previous']) }}</td>
                        <td class="num">
                            @if ($summary['totalViews']['changePercent'] !== null)
                                <span class="{{ $summary['totalViews']['changePercent'] >= 0 ? 'delta-up' : 'delta-down' }}">
                                    {{ $formatDelta($summary['totalViews']) }}
                                </span>
                            @else
                                <span style="color: #64748b;">N/A</span>
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td class="cell-primary">Total Downloads</td>
                        <td>
                            Total successful PDF file downloads
                            <span class="cell-muted">Basis: Activity count</span>
                        </td>
                        <td class="num cell-primary">{{ number_format($summary['totalDownloads']['value']) }}</td>
                        <td class="num">{{ number_format($summary['totalDownloads']['previous']) }}</td>
                        <td class="num">
                            @if ($summary['totalDownloads']['changePercent'] !== null)
                                <span class="{{ $summary['totalDownloads']['changePercent'] >= 0 ? 'delta-up' : 'delta-down' }}">
                                    {{ $formatDelta($summary['totalDownloads']) }}
                                </span>
                            @else
                                <span style="color: #64748b;">N/A</span>
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td class="cell-primary">Unique Users</td>
                        <td>
                            Distinct authenticated users who accessed digital resources
                            <span class="cell-muted">Basis: Distinct user IDs</span>
                        </td>
                        <td class="num cell-primary">{{ number_format($summary['uniqueUsers']['value']) }}</td>
                        <td class="num">{{ number_format($summary['uniqueUsers']['previous']) }}</td>
                        <td class="num">
                            @if ($summary['uniqueUsers']['changePercent'] !== null)
                                <span class="{{ $summary['uniqueUsers']['changePercent'] >= 0 ? 'delta-up' : 'delta-down' }}">
                                    {{ $formatDelta($summary['uniqueUsers']) }}
                                </span>
                            @else
                                <span style="color: #64748b;">N/A</span>
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td class="cell-primary">Total Activities</td>
                        <td>
                            Combined recorded digital views and PDF downloads
                            <span class="cell-muted">Basis: Total interactions</span>
                        </td>
                        <td class="num cell-primary">{{ number_format($summary['totalActivities']['value']) }}</td>
                        <td class="num">{{ number_format($summary['totalActivities']['previous']) }}</td>
                        <td class="num">
                            @if ($summary['totalActivities']['changePercent'] !== null)
                                <span class="{{ $summary['totalActivities']['changePercent'] >= 0 ? 'delta-up' : 'delta-down' }}">
                                    {{ $formatDelta($summary['totalActivities']) }}
                                </span>
                            @else
                                <span style="color: #64748b;">N/A</span>
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td class="cell-primary">Most Accessed Book</td>
                        <td>
                            Digital book with the highest number of recorded views
                            <span class="cell-muted">Basis: Ranked view total</span>
                        </td>
                        <td class="num" colspan="3" style="text-align: left;">
                            @if ($summary['mostAccessedBook'])
                                <strong>{{ $summary['mostAccessedBook']['title'] }}</strong>
                                ({{ number_format($summary['mostAccessedBook']['views']) }} views)
                            @else
                                <span style="color: #64748b;">None recorded</span>
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td class="cell-primary">Most Downloaded Book</td>
                        <td>
                            Digital book with the highest number of PDF downloads
                            <span class="cell-muted">Basis: Ranked download total</span>
                        </td>
                        <td class="num" colspan="3" style="text-align: left;">
                            @if ($summary['mostDownloadedBook'])
                                <strong>{{ $summary['mostDownloadedBook']['title'] }}</strong>
                                ({{ number_format($summary['mostDownloadedBook']['downloads']) }} downloads)
                            @else
                                <span style="color: #64748b;">None recorded</span>
                            @endif
                        </td>
                    </tr>
                </tbody>
            </table>

            <p style="font-size: 8pt; color: #64748b; margin-top: 6px;">
                Note: Percentage change is displayed as "N/A" when the prior equivalent reporting period recorded zero activity
                for the corresponding metric. All date boundaries are evaluated in Philippine Time (Asia/Manila, UTC+8).
            </p>
        </div>
    @endif

    {{-- ===================================================================== --}}
    {{-- PAGE 4: DIGITAL ACTIVITY TRENDS (CHARTS)                              --}}
    {{-- ===================================================================== --}}
    @if ($sections['activity_trends'])
        <div class="section-page {{ ! $firstSectionRendered ? 'first-content-page' : '' }}">
            @php $firstSectionRendered = true; @endphp
            <p class="section-eyebrow">Section 03</p>
            <h2 class="section-title">Digital Activity Trends</h2>
            <p class="section-intro">
                Visual analysis of digital book engagement grouped by <strong>{{ strtolower($meta['intervalLabel']) }}</strong> intervals
                for {{ $meta['periodLabel'] }}.
            </p>

            <div class="chart-frame">
                <p class="chart-title">1. Digital Activity Over Time ({{ $meta['intervalLabel'] }})</p>
                <p class="chart-caption">Recorded views and downloads across the selected reporting period.</p>
                @if ($charts['trends'])
                    <img src="{{ $charts['trends'] }}" alt="Digital Activity Over Time" class="chart-img">
                @else
                    <div class="empty-state">No time-series activity data available for this reporting period.</div>
                @endif
            </div>

            <div class="chart-frame">
                <p class="chart-title">2. Views vs. Downloads by Book</p>
                <p class="chart-caption">Comparison of viewing and downloading volumes across top digital titles.</p>
                @if ($charts['viewsVsDownloads'])
                    <img src="{{ $charts['viewsVsDownloads'] }}" alt="Views vs Downloads" class="chart-img">
                @else
                    <div class="empty-state">No book-level view or download comparisons available for this period.</div>
                @endif
            </div>

            <div class="chart-frame">
                <p class="chart-title">3. Activity Distribution</p>
                <p class="chart-caption">Proportion of digital book views relative to PDF downloads.</p>
                @if ($charts['distribution'])
                    <img src="{{ $charts['distribution'] }}" alt="Activity Distribution" class="chart-img" style="max-width: 480px; margin: 0 auto;">
                @else
                    <div class="empty-state">No digital activities recorded to compute distribution.</div>
                @endif
            </div>
        </div>
    @endif

    {{-- ===================================================================== --}}
    {{-- PAGE 5: POPULAR DIGITAL RESOURCES                                     --}}
    {{-- ===================================================================== --}}
    @if ($sections['most_accessed_books'] || $sections['most_downloaded_books'])
        <div class="section-page {{ ! $firstSectionRendered ? 'first-content-page' : '' }}">
            @php $firstSectionRendered = true; @endphp
            <p class="section-eyebrow">Section 04</p>
            <h2 class="section-title">Popular Digital Resources</h2>
            <p class="section-intro">
                Ranked titles based on recorded digital engagement during <strong>{{ $meta['periodRangeText'] }}</strong>.
            </p>

            @if ($sections['most_accessed_books'])
                <h3 class="subsection-title">Most Accessed Books (by Views)</h3>
                @if (count($mostAccessedBooks) > 0)
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th class="center" style="width: 8%;">Rank</th>
                                <th style="width: 44%;">Book Title</th>
                                <th style="width: 24%;">Author</th>
                                <th class="num" style="width: 12%;">Views</th>
                                <th class="num" style="width: 12%;">Downloads</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach ($mostAccessedBooks as $book)
                                <tr>
                                    <td class="center cell-primary">#{{ $book['rank'] }}</td>
                                    <td class="cell-primary">{{ $book['title'] }}</td>
                                    <td>{{ $book['author'] }}</td>
                                    <td class="num cell-primary">{{ number_format($book['views']) }}</td>
                                    <td class="num">{{ number_format($book['downloads']) }}</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                @else
                    <div class="empty-state">No digital book views were recorded under the selected filters.</div>
                @endif
            @endif

            @if ($sections['most_downloaded_books'])
                <h3 class="subsection-title">Most Downloaded Books (by Downloads)</h3>
                @if (count($mostDownloadedBooks) > 0)
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th class="center" style="width: 8%;">Rank</th>
                                <th style="width: 44%;">Book Title</th>
                                <th style="width: 24%;">Author</th>
                                <th class="num" style="width: 12%;">Downloads</th>
                                <th class="num" style="width: 12%;">Views</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach ($mostDownloadedBooks as $book)
                                <tr>
                                    <td class="center cell-primary">#{{ $book['rank'] }}</td>
                                    <td class="cell-primary">{{ $book['title'] }}</td>
                                    <td>{{ $book['author'] }}</td>
                                    <td class="num cell-primary">{{ number_format($book['downloads']) }}</td>
                                    <td class="num">{{ number_format($book['views']) }}</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                @else
                    <div class="empty-state">No PDF downloads were recorded under the selected filters.</div>
                @endif
            @endif
        </div>
    @endif

    {{-- ===================================================================== --}}
    {{-- PAGE 6+: DETAILED ACTIVITY RECORDS                                    --}}
    {{-- ===================================================================== --}}
    @if ($sections['detailed_records'])
        <div class="section-page {{ ! $firstSectionRendered ? 'first-content-page' : '' }}">
            @php $firstSectionRendered = true; @endphp
            <p class="section-eyebrow">Section 05</p>
            <h2 class="section-title">Detailed Activity Records</h2>
            <p class="section-intro">
                Complete log of all <strong>{{ number_format(count($records)) }}</strong> matching digital resource
                {{ count($records) === 1 ? 'record' : 'records' }} for {{ $meta['periodRangeText'] }}
                ({{ $meta['activityTypeLabel'] }}).
            </p>

            @if (count($records) > 0)
                <table class="data-table">
                    <thead>
                        <tr>
                            <th class="center" style="width: 7%;">No.</th>
                            <th style="width: 35%;">Book Title</th>
                            <th style="width: 24%;">User</th>
                            <th class="center" style="width: 13%;">Activity Type</th>
                            <th class="num" style="width: 21%;">Date and Time</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($records as $record)
                            <tr>
                                <td class="center">{{ $record['no'] }}</td>
                                <td>
                                    <span class="cell-primary">{{ $record['book_title'] }}</span>
                                    @if ($record['book_author'] !== '')
                                        <span class="cell-muted">{{ $record['book_author'] }}</span>
                                    @endif
                                </td>
                                <td>
                                    <span class="cell-primary">{{ $record['user_name'] }}</span>
                                    <span class="cell-muted">{{ $record['user_meta'] }}</span>
                                </td>
                                <td class="center">
                                    <span class="badge {{ $record['activity_type'] === 'Download' ? 'badge-download' : 'badge-view' }}">
                                        {{ $record['activity_type'] }}
                                    </span>
                                </td>
                                <td class="num" style="white-space: nowrap;">{{ $record['occurred_at'] }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            @else
                <div class="empty-state">
                    No digital book activity records matched the selected reporting period and activity type filter.
                </div>
            @endif
        </div>
    @endif

    {{-- ===================================================================== --}}
    {{-- FINAL SECTION: ANALYTICAL INSIGHTS AND RECOMMENDATIONS                --}}
    {{-- ===================================================================== --}}
    @if ($sections['analytical_insights'])
        <div class="section-page {{ ! $firstSectionRendered ? 'first-content-page' : '' }}">
            @php $firstSectionRendered = true; @endphp
            <p class="section-eyebrow">Final Section</p>
            <h2 class="section-title">Analytical Insights &amp; Recommendations</h2>
            <p class="section-intro">
                Evidence-based findings derived directly from recorded database statistics, separating factual
                observations from suggested library management actions.
            </p>

            <div class="insight-block observations">
                <p class="insight-block-title">Factual Observations</p>
                <ul class="insight-list">
                    @foreach ($observations as $item)
                        <li>{{ $item }}</li>
                    @endforeach
                </ul>
            </div>

            <div class="insight-block recommendations">
                <p class="insight-block-title">Suggested Actions &amp; Recommendations</p>
                <ul class="insight-list">
                    @foreach ($recommendations as $item)
                        <li>{{ $item }}</li>
                    @endforeach
                </ul>
            </div>

            @if (count($insights['highViewsLowDownloads']) > 0)
                <h3 class="subsection-title">Titles with High Views &amp; Comparatively Low Downloads</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th style="width: 44%;">Book Title</th>
                            <th style="width: 26%;">Author</th>
                            <th class="num" style="width: 10%;">Views</th>
                            <th class="num" style="width: 10%;">Downloads</th>
                            <th class="num" style="width: 10%;">Rate</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($insights['highViewsLowDownloads'] as $book)
                            <tr>
                                <td class="cell-primary">{{ $book['title'] }}</td>
                                <td>{{ $book['author'] }}</td>
                                <td class="num">{{ number_format($book['views']) }}</td>
                                <td class="num">{{ number_format($book['downloads']) }}</td>
                                <td class="num">{{ number_format((float) $book['downloadRate'], 0) }}%</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            @endif

            @if ($insights['zeroEngagementCount'] > 0)
                <h3 class="subsection-title">
                    Active Digital Titles Without Engagement ({{ number_format($insights['zeroEngagementCount']) }})
                </h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th style="width: 60%;">Book Title</th>
                            <th style="width: 40%;">Author</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($insights['zeroEngagementBooks'] as $book)
                            <tr>
                                <td class="cell-primary">{{ $book['title'] }}</td>
                                <td>{{ $book['author'] }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            @endif

            <div class="signoff-box">
                <table class="signoff-table">
                    <tr>
                        <td style="width: 50%;">
                            <strong>Prepared by:</strong> {{ $meta['preparedByName'] }} ({{ $meta['preparedByRole'] }})<br>
                            <strong>Department:</strong> {{ $meta['libraryName'] }}
                        </td>
                        <td style="width: 50%; text-align: right;">
                            <strong>Report Reference:</strong> {{ $meta['referenceNumber'] }}<br>
                            <strong>Generated:</strong> {{ $meta['generatedAt'] }}
                        </td>
                    </tr>
                </table>
            </div>
        </div>
    @endif

    {{-- Exact Page X of Y numbering on pages 2..N via DomPDF canvas script --}}
    <script type="text/php">
        if (isset($pdf)) {
            $pdf->page_script('
                if ($PAGE_NUM > 1) {
                    $font = $fontMetrics->get_font("Helvetica", "normal");
                    $size = 7.5;
                    $text = "Page " . $PAGE_NUM . " of " . $PAGE_COUNT;
                    $width = $fontMetrics->get_text_width($text, $font, $size);
                    $x = $pdf->get_width() - 44 - $width;
                    $y = $pdf->get_height() - 36;
                    $pdf->text($x, $y, $text, $font, $size, [0.39, 0.45, 0.55]);
                }
            ');
        }
    </script>
</body>
</html>
