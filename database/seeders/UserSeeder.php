<?php

namespace Database\Seeders;

use App\Enums\AccountStatus;
use App\Enums\College;
use App\Enums\RoleName;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $adminRoleId = Role::where('name', RoleName::Administrator->value)->value('id');
        $librarianRoleId = Role::where('name', RoleName::Librarian->value)->value('id');
        $borrowerRoleId = Role::where('name', RoleName::Borrower->value)->value('id');

        $password = Hash::make('password');
        $now = now();

        // 1. Default Administrator
        $admin = User::updateOrCreate(
            ['email' => 'admin@plp.edu.ph'],
            [
                'role_id' => $adminRoleId,
                'student_id' => null,
                'name' => 'Library Administrator',
                'password' => $password,
                'email_verified_at' => $now,
                'account_status' => AccountStatus::Active,
                'account_reviewed_by' => null,
                'account_reviewed_at' => $now,
                'rejection_reason' => null,
            ],
        );

        // 2. Default Librarian / Staff
        $librarian = User::updateOrCreate(
            ['email' => 'librarian@plp.edu.ph'],
            [
                'role_id' => $librarianRoleId,
                'student_id' => null,
                'name' => 'Maria Santos',
                'password' => $password,
                'email_verified_at' => $now,
                'account_status' => AccountStatus::Active,
                'account_reviewed_by' => $admin->id,
                'account_reviewed_at' => $now,
                'rejection_reason' => null,
            ],
        );

        // 3. Approved / Active Borrower Accounts
        $borrowers = [
            [
                'email' => 'juan.delacruz@plp.edu.ph',
                'student_id' => '2024-0186',
                'college' => College::CCS,
                'program' => 'BSIT',
                'name' => 'Juan Dela Cruz',
                'account_status' => AccountStatus::Active,
                'account_reviewed_by' => $admin->id,
                'account_reviewed_at' => $now->copy()->subDays(30),
                'rejection_reason' => null,
            ],
            [
                'email' => 'mia.santos@plp.edu.ph',
                'student_id' => '2023-0442',
                'college' => College::CBA,
                'program' => 'BSA',
                'name' => 'Mia Santos',
                'account_status' => AccountStatus::Active,
                'account_reviewed_by' => $admin->id,
                'account_reviewed_at' => $now->copy()->subDays(28),
                'rejection_reason' => null,
            ],
            [
                'email' => 'paolo.reyes@plp.edu.ph',
                'student_id' => '2024-0310',
                'college' => College::CON,
                'program' => 'BSN',
                'name' => 'Paolo Reyes',
                'account_status' => AccountStatus::Active,
                'account_reviewed_by' => $librarian->id,
                'account_reviewed_at' => $now->copy()->subDays(25),
                'rejection_reason' => null,
            ],
            [
                'email' => 'sofia.villanueva@plp.edu.ph',
                'student_id' => '2024-0512',
                'college' => College::CIHM,
                'program' => 'BSHM',
                'name' => 'Sofia Villanueva',
                'account_status' => AccountStatus::Active,
                'account_reviewed_by' => $admin->id,
                'account_reviewed_at' => $now->copy()->subDays(22),
                'rejection_reason' => null,
            ],
            [
                'email' => 'miguel.torres@plp.edu.ph',
                'student_id' => '2024-0618',
                'college' => College::COED,
                'program' => 'BSED-English',
                'name' => 'Miguel Torres',
                'account_status' => AccountStatus::Active,
                'account_reviewed_by' => $admin->id,
                'account_reviewed_at' => $now->copy()->subDays(20),
                'rejection_reason' => null,
            ],
            [
                'email' => 'claire.navarro@plp.edu.ph',
                'student_id' => '2024-0724',
                'college' => College::CAS,
                'program' => 'BSPsych',
                'name' => 'Claire Navarro',
                'account_status' => AccountStatus::Active,
                'account_reviewed_by' => $admin->id,
                'account_reviewed_at' => $now->copy()->subDays(18),
                'rejection_reason' => null,
            ],
            [
                'email' => 'rafael.bautista@plp.edu.ph',
                'student_id' => '2024-0830',
                'college' => College::COE,
                'program' => 'BSECE',
                'name' => 'Rafael Bautista',
                'account_status' => AccountStatus::Active,
                'account_reviewed_by' => $admin->id,
                'account_reviewed_at' => $now->copy()->subDays(15),
                'rejection_reason' => null,
            ],

            // 4. Pending Borrower Registrations (awaiting staff approval)
            [
                'email' => 'ana.cruz@plp.edu.ph',
                'student_id' => '2025-0117',
                'college' => College::CCS,
                'program' => 'BSCS',
                'name' => 'Ana Cruz',
                'account_status' => AccountStatus::Pending,
                'account_reviewed_by' => null,
                'account_reviewed_at' => null,
                'rejection_reason' => null,
            ],
            [
                'email' => 'mark.lim@plp.edu.ph',
                'student_id' => '2025-0121',
                'college' => College::CBA,
                'program' => 'BSBA',
                'name' => 'Mark Lim',
                'account_status' => AccountStatus::Pending,
                'account_reviewed_by' => null,
                'account_reviewed_at' => null,
                'rejection_reason' => null,
            ],

            // 5. Rejected Borrower Registration (retained for administrative tracking)
            [
                'email' => 'carlo.mendoza@plp.edu.ph',
                'student_id' => '2025-0999',
                'college' => College::COE,
                'program' => 'BSECE',
                'name' => 'Carlo Mendoza',
                'account_status' => AccountStatus::Rejected,
                'account_reviewed_by' => $admin->id,
                'account_reviewed_at' => $now->copy()->subDays(2),
                'rejection_reason' => 'Student ID does not match current enrollment records.',
            ],

            // 6. Deactivated / Inactive Borrower Account
            [
                'email' => 'elena.garcia@plp.edu.ph',
                'student_id' => '2021-0088',
                'college' => College::COED,
                'program' => 'BEED',
                'name' => 'Elena Garcia',
                'account_status' => AccountStatus::Inactive,
                'account_reviewed_by' => $admin->id,
                'account_reviewed_at' => $now->copy()->subDays(60),
                'rejection_reason' => null,
            ],
        ];

        foreach ($borrowers as $borrower) {
            User::updateOrCreate(
                ['email' => $borrower['email']],
                [
                    'role_id' => $borrowerRoleId,
                    'student_id' => $borrower['student_id'],
                    'college' => $borrower['college'],
                    'program' => $borrower['program'],
                    'name' => $borrower['name'],
                    'password' => $password,
                    'email_verified_at' => $borrower['account_status'] === AccountStatus::Active ? $now : null,
                    'account_status' => $borrower['account_status'],
                    'account_reviewed_by' => $borrower['account_reviewed_by'],
                    'account_reviewed_at' => $borrower['account_reviewed_at'],
                    'rejection_reason' => $borrower['rejection_reason'],
                ],
            );
        }
    }
}
