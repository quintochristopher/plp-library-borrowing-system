<?php

namespace App\Http\Controllers;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Models\LibrarySetting;
use App\Services\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LibrarySettingController extends Controller
{
    public function edit(): Response
    {
        return Inertia::render('admin/settings/borrowing', [
            'borrowingPeriodDays' => LibrarySetting::current()->borrowing_period_days,
        ]);
    }

    public function update(Request $request, AuditLogger $auditLogger): RedirectResponse
    {
        $data = $request->validate([
            'borrowing_period_days' => [
                'required',
                'integer',
                'between:1,'.LibrarySetting::MAX_BORROWING_PERIOD_DAYS,
            ],
        ]);

        $setting = LibrarySetting::current();
        $previousDays = $setting->borrowing_period_days;
        $setting->update(['borrowing_period_days' => $data['borrowing_period_days']]);

        if ($previousDays !== $setting->borrowing_period_days) {
            $auditLogger->record(
                action: 'library_setting.borrowing_period_updated',
                category: AuditActionCategory::Update,
                module: AuditModule::Circulation,
                description: sprintf(
                    'Updated the physical book loan period from %d to %d days.',
                    $previousDays,
                    $setting->borrowing_period_days,
                ),
                actor: $request->user(),
                subject: $setting,
                subjectLabel: 'Physical book loan period',
                oldValues: ['borrowing_period_days' => $previousDays],
                newValues: ['borrowing_period_days' => $setting->borrowing_period_days],
                request: $request,
            );
        }

        return to_route('admin.settings.borrowing.edit');
    }
}
