<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RoleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Insert multiple rows at once using insert()

        DB::table('roles')->insert([
            [
                'role_name' => 'administrator',
                'description' => 'Manages user accounts, librarian access, categories, and system settings.',
            ],
            [
                'role_name' => 'librarian',
                'description' => 'Manages books, inventory, borrowing requests, releases, and returns.',
            ],
            [
                'role_name' => 'student',
                'description' => 'Browses the catalog, reads digital books, and requests physical books',
            ],
        ]);
    }
}
