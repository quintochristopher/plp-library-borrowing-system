<?php

namespace Database\Seeders;

use App\Enums\ProfileUpdateRequestStatus;
use App\Models\ProfileUpdateRequest;
use App\Models\User;
use Illuminate\Database\Seeder;

class ProfileUpdateRequestSeeder extends Seeder
{
    public function run(): void
    {
        $adminId = User::where('email', 'admin@plp.edu.ph')->value('id');
        $juan = User::where('email', 'juan.delacruz@plp.edu.ph')->first();
        $mia = User::where('email', 'mia.santos@plp.edu.ph')->first();
        $paolo = User::where('email', 'paolo.reyes@plp.edu.ph')->first();

        $now = now();

        // 1. Pending profile update request (visible on Borrowers page for review)
        if ($juan !== null) {
            ProfileUpdateRequest::firstOrCreate(
                [
                    'user_id' => $juan->id,
                    'status' => ProfileUpdateRequestStatus::Pending,
                ],
                [
                    'requested_student_id' => null,
                    'requested_name' => 'Juan M. Dela Cruz',
                    'requested_email' => null,
                    'current_student_id' => $juan->student_id,
                    'current_name' => $juan->name,
                    'current_email' => $juan->email,
                    'reason' => 'Add middle initial to match my official student ID.',
                    'reviewed_by' => null,
                    'reviewed_at' => null,
                    'rejection_reason' => null,
                ],
            );
        }

        // 2. Approved profile update request (historical audit trail)
        if ($mia !== null) {
            ProfileUpdateRequest::firstOrCreate(
                [
                    'user_id' => $mia->id,
                    'status' => ProfileUpdateRequestStatus::Approved,
                ],
                [
                    'requested_student_id' => null,
                    'requested_name' => $mia->name,
                    'requested_email' => null,
                    'current_student_id' => $mia->student_id,
                    'current_name' => 'Mia L. Santos',
                    'current_email' => $mia->email,
                    'reason' => 'Standardize display name.',
                    'reviewed_by' => $adminId,
                    'reviewed_at' => $now->copy()->subDays(10),
                    'rejection_reason' => null,
                ],
            );
        }

        // 3. Rejected profile update request (retained with reason)
        if ($paolo !== null) {
            ProfileUpdateRequest::firstOrCreate(
                [
                    'user_id' => $paolo->id,
                    'status' => ProfileUpdateRequestStatus::Rejected,
                ],
                [
                    'requested_student_id' => '2024-0311',
                    'requested_name' => null,
                    'requested_email' => null,
                    'current_student_id' => $paolo->student_id,
                    'current_name' => $paolo->name,
                    'current_email' => $paolo->email,
                    'reason' => 'Corrected typo in student ID.',
                    'reviewed_by' => $adminId,
                    'reviewed_at' => $now->copy()->subDays(5),
                    'rejection_reason' => 'Requested Student ID does not match registrar records.',
                ],
            );
        }
    }
}
