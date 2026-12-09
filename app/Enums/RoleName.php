<?php

namespace App\Enums;

/**
 * System roles defined in SDD Section 2 (Users & Roles).
 * Stored in the `roles.role_name` column.
 */
enum RoleName: string
{
    case Administrator = 'administrator';
    case Librarian = 'librarian';
    case Student = 'student';
}
