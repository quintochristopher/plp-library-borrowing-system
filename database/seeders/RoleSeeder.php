<?php

namespace Database\Seeders;

use App\Enums\RoleName;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            [
                'name' => RoleName::Administrator->value,
                'display_name' => 'Administrator',
                'description' => 'Manages user accounts, book catalog records, and administrative operations.',
            ],
            [
                'name' => RoleName::Librarian->value,
                'display_name' => 'Librarian / Staff',
                'description' => 'Handles borrowing requests, book releases, returns, and circulation monitoring.',
            ],
            [
                'name' => RoleName::Borrower->value,
                'display_name' => 'Borrower / Student',
                'description' => 'Browses the catalog, requests physical books, downloads digital PDFs, and manages borrowings.',
            ],
        ];

        foreach ($roles as $role) {
            Role::updateOrCreate(
                ['name' => $role['name']],
                [
                    'display_name' => $role['display_name'],
                    'description' => $role['description'],
                ],
            );
        }
    }
}
