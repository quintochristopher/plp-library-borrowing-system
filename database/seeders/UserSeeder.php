<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $now = now();

        // Fetch role IDs as a key-valye map: ['administrator' => 1, 'librarian' => 2, 'student' => 3]
        $roles = DB::table('roles')->pluck('role_id', 'role_name');

        // Hash::make() securely hashes passwords with bcrypt (all sample accounts use "password")
        $password = Hash::make('password');

        // Insert each user and capture its generated 'user_id' (2nd arg required by PostgreSQL!)
        $adminId = DB::table('users')->insertGetId([
            'student_id' => null,
            'full_name' => 'Admin User',
            'email' => 'admin@plp.edu.ph',
            'password_hash' => $password,
            'account_status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ], 'user_id');

        $librarianId = DB::table('users')->insertGetId([
            'student_id' => 'EMP-001',
            'full_name' => 'Maria Santos',
            'email' => 'librarian@plp.edu.ph',
            'password_hash' => $password,
            'account_status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ], 'user_id');

        $juanId = DB::table('users')->insertGetId([
            'student_id' => '2024-0186',
            'full_name' => 'Juan Dela Cruz',
            'email' => 'juan.delacruz@plp.edu.ph',
            'password_hash' => $password,
            'account_status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ], 'user_id');

        $miaId = DB::table('users')->insertGetId([
            'student_id' => '2023-0442',
            'full_name' => 'Mia Santos',
            'email' => 'mia.santos@plp.edu.ph',
            'password_hash' => $password,
            'account_status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ], 'user_id');

        $anaId = DB::table('users')->insertGetId([
            'student_id' => '2025-0117',
            'full_name' => 'Ana Cruz',
            'email' => 'ana.cruz@plp.edu.ph',
            'password_hash' => $password,
            'account_status' => 'inactive', // Useful for testing inactive account checks
            'created_at' => $now,
            'updated_at' => $now,
        ], 'user_id');

        // Link each user to their role in the user_roles pivot table
        DB::table('user_roles')->insert([
            ['user_id' => $adminId, 'role_id' => $roles['administrator']],
            ['user_id' => $librarianId, 'role_id' => $roles['librarian']],
            ['user_id' => $juanId, 'role_id' => $roles['student']],
            ['user_id' => $miaId, 'role_id' => $roles['student']],
            ['user_id' => $anaId, 'role_id' => $roles['student']],
        ]);
    }
}
