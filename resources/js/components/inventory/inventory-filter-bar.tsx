import { useId, useState } from 'react';
import type { FormEvent } from 'react';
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
    onApply: (filters: InventoryFilters) => void;
};

// F27: Start with the server's URL filters and submit only supported query values.
// The parent remounts this form when a navigation changes the applied filters.
export function InventoryFilterBar({ filters, disabled, onApply }: Props) {
    const id = useId();
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [condition, setCondition] = useState(filters.condition ?? '');
    const hasFilters = Boolean(
        search ||
        status ||
        condition ||
        filters.search ||
        filters.status ||
        filters.condition,
    );

    function apply(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (disabled) return;

        onApply({
            search: search.trim() || undefined,
            status: copyStatuses.find((value) => value === status),
            condition: conditions.find((value) => value === condition),
        });
    }

    return (
        <form aria-label="Inventory filters" onSubmit={apply}>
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
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${id}-status`}>Copy status</Label>
                    <select
                        id={`${id}-status`}
                        name="status"
                        className={selectClass}
                        value={status}
                        onChange={(event) => setStatus(event.target.value)}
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
                        value={condition}
                        onChange={(event) => setCondition(event.target.value)}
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
                    <Button type="submit" className="h-11">
                        Apply filters
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        className="h-11"
                        disabled={!hasFilters}
                        onClick={() => {
                            setSearch('');
                            setStatus('');
                            setCondition('');
                            onApply({});
                        }}
                    >
                        Clear
                    </Button>
                </div>
            </fieldset>
        </form>
    );
}
