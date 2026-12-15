<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Strict dependency order: parent tables must be seeded before child tables
        $this->call([
            RoleSeeder::class,
            UserSeeder::class,
            CatalogSeeder::class,
            BorrowingSeeder::class,
            ProfileUpdateRequestSeeder::class,
            DigitalBookActivitySeeder::class,
            DigitalBorrowingRequestSeeder::class,
        ]);
    }
}
