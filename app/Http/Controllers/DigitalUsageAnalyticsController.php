<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\DigitalUsageAnalyticsService;
use App\Services\DigitalUsageReportService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class DigitalUsageAnalyticsController extends Controller
{
    public function index(Request $request, DigitalUsageAnalyticsService $analytics): Response
    {
        $filters = $request->validate([
            'range' => ['nullable', Rule::in(DigitalUsageAnalyticsService::PRESET_RANGES)],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', Rule::when($request->filled('start_date'), 'after_or_equal:start_date')],
            'interval' => ['nullable', Rule::in(DigitalUsageAnalyticsService::INTERVALS)],
            'type' => ['nullable', Rule::in(['all', 'view', 'download'])],
            'search' => ['nullable', 'string', 'max:255'],
            'sort' => ['nullable', Rule::in(DigitalUsageAnalyticsService::SORT_COLUMNS)],
            'direction' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        return Inertia::render('staff/digital-usage-analytics', [
            'analyticsUrl' => route('staff.digital-usage-analytics', absolute: false),
            'reportUrl' => route('staff.digital-usage-analytics.report', absolute: false),
            'analytics' => $analytics->build($filters),
        ]);
    }

    public function exportPdf(Request $request, DigitalUsageReportService $reportService): HttpResponse
    {
        $validated = $request->validate([
            'title' => ['nullable', 'string', 'max:150'],
            'range' => ['nullable', Rule::in(DigitalUsageAnalyticsService::PRESET_RANGES)],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', Rule::when($request->filled('start_date'), 'after_or_equal:start_date')],
            'type' => ['nullable', Rule::in(['all', 'view', 'download'])],
            'sections' => ['nullable', 'array', 'min:1'],
            'sections.*' => ['string', Rule::in(DigitalUsageReportService::SECTIONS)],
            'disposition' => ['nullable', Rule::in(['download', 'inline'])],
        ]);

        /** @var User $user */
        $user = $request->user();

        $reportData = $reportService->build($validated, $user);

        $pdf = Pdf::loadView('reports.digital-usage-pdf', $reportData)
            ->setPaper('a4', 'portrait')
            ->setOption([
                'isPhpEnabled' => true,
                'isHtml5ParserEnabled' => true,
                'isRemoteEnabled' => false,
                'defaultFont' => 'Helvetica',
            ]);

        $filename = (string) $reportData['filename'];
        $disposition = ($validated['disposition'] ?? 'download') === 'inline'
            ? 'inline'
            : 'attachment';

        return response($pdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => sprintf('%s; filename="%s"', $disposition, $filename),
            'Cache-Control' => 'no-store, private',
        ]);
    }
}
