import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { BookCondition } from '@/types/borrowing';
import { copyConditionLabels, copyStatuses } from '@/types/inventory';
import type { InventoryFilters } from '@/types/inventory';

const conditions = Object.keys(copyConditionLabels) as BookCondition[];
const selectClass =
    'h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';

type Props = {
    filters: InventoryFilters;
    disabled?: boolean;
    canClear: boolean;
    onSearchChange: (search: string) => void;
    onFilterChange: (filters: InventoryFilters) => void;
};

export function InventoryFilterBar({
    filters,
    disabled,
    canClear,
    onSearchChange,
    onFilterChange,
}: Props) {
    const id = useId();

    return (
        <form
            aria-label="Inventory filters"
            onSubmit={(event) => {
                event.preventDefault();
                if (!disabled) onFilterChange(filters);
            }}
        >
            <fieldset
                disabled={disabled}
                className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_auto]"
            >
                <legend className="sr-only">Filter physical copies</legend>
                <div className="space-y-2">
                    <Label htmlFor={`${id}-search`}>
                        Title or accession number
                    </Label>
                    <Input
                        id={`${id}-search`}
                        type="search"
                        name="search"
                        className="h-11"
                        value={filters.search ?? ''}
                        onChange={(event) =>
                            onSearchChange(event.currentTarget.value)
                        }
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${id}-status`}>Copy status</Label>
                    <select
                        id={`${id}-status`}
                        name="status"
                        className={selectClass}
                        value={filters.status ?? ''}
                        onChange={(event) => {
                            const selected = event.currentTarget.value;
                            onFilterChange({
                                ...filters,
                                status: copyStatuses.find(
                                    (value) => value === selected,
                                ),
                            });
                        }}
                    >
                        <option value="">All statuses</option>
                        {copyStatuses.map((value) => (
                            <option key={value} value={value}>
                                {value[0].toUpperCase() + value.slice(1)}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${id}-condition`}>Condition</Label>
                    <select
                        id={`${id}-condition`}
                        name="condition"
                        className={selectClass}
                        value={filters.condition ?? ''}
                        onChange={(event) => {
                            const selected = event.currentTarget.value;
                            onFilterChange({
                                ...filters,
                                condition: conditions.find(
                                    (value) => value === selected,
                                ),
                            });
                        }}
                    >
                        <option value="">All conditions</option>
                        {conditions.map((value) => (
                            <option key={value} value={value}>
                                {copyConditionLabels[value]}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        className="h-11"
                        disabled={!canClear}
                        onClick={() => onFilterChange({})}
                    >
                        Clear
                    </Button>
                </div>
            </fieldset>
        </form>
    );
}
