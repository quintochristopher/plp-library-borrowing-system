<?php

namespace App\Enums;

enum College: string
{
    case CCS = 'ccs';
    case CBA = 'cba';
    case CIHM = 'cihm';
    case CON = 'con';
    case COED = 'coed';
    case CAS = 'cas';
    case COE = 'coe';

    public function label(): string
    {
        return match ($this) {
            self::CCS => 'College of Computer Studies',
            self::CBA => 'College of Business and Accountancy',
            self::CIHM => 'College of International Hospitality and Management',
            self::CON => 'College of Nursing',
            self::COED => 'College of Education',
            self::CAS => 'College of Arts and Sciences',
            self::COE => 'College of Engineering',
        };
    }

    public function code(): string
    {
        return strtoupper($this->value);
    }

    /**
     * @return list<array{value: string, code: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $college): array => [
                'value' => $college->value,
                'code' => $college->code(),
                'label' => $college->label(),
            ],
            self::cases(),
        );
    }
}
