<?php

namespace App\Enums;

enum AuditModule: string
{
    case Authentication = 'authentication';
    case Accounts = 'accounts';
    case ProfileRequests = 'profile_requests';
    case Catalog = 'catalog';
    case Categories = 'categories';
    case Inventory = 'inventory';
    case Circulation = 'circulation';
    case DigitalBorrowing = 'digital_borrowing';
    case Reports = 'reports';
    case Profile = 'profile';
    case Security = 'security';

    public function label(): string
    {
        return match ($this) {
            self::Authentication => 'Authentication',
            self::Accounts => 'Accounts',
            self::ProfileRequests => 'Profile Requests',
            self::Catalog => 'Catalog',
            self::Categories => 'Categories',
            self::Inventory => 'Inventory',
            self::Circulation => 'Circulation',
            self::DigitalBorrowing => 'Digital Borrowing',
            self::Reports => 'Reports',
            self::Profile => 'Profile',
            self::Security => 'Security',
        };
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $module): array => [
                'value' => $module->value,
                'label' => $module->label(),
            ],
            self::cases(),
        );
    }
}
