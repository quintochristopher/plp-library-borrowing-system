<?php

namespace App\Enums;

enum AuditActionCategory: string
{
    case Create = 'create';
    case Read = 'read';
    case Update = 'update';
    case Delete = 'delete';
    case Auth = 'auth';
    case Approval = 'approval';
    case Circulation = 'circulation';
    case Export = 'export';
    case Upload = 'upload';
    case Archive = 'archive';
    case Security = 'security';

    public function label(): string
    {
        return match ($this) {
            self::Create => 'Create',
            self::Read => 'Access / View',
            self::Update => 'Update',
            self::Delete => 'Delete',
            self::Auth => 'Authentication',
            self::Approval => 'Approval',
            self::Circulation => 'Circulation',
            self::Export => 'Export / Report',
            self::Upload => 'Upload',
            self::Archive => 'Archive / Restore',
            self::Security => 'Security',
        };
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $category): array => [
                'value' => $category->value,
                'label' => $category->label(),
            ],
            self::cases(),
        );
    }
}
