import type { FormEvent } from 'react';
import FormField from '@/components/forms/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type {
    AuditActorOption,
    AuditFilterOption,
    AuditLogFilters,
} from '@/types/audit-log';

type AuditLogFiltersProps = {
    filters: AuditLogFilters;
    options: {
        modules: AuditFilterOption[];
        categories: AuditFilterOption[];
        statuses: AuditFilterOption[];
        actors: AuditActorOption[];
    };
    loading: boolean;
    onSearchChange: (value: string) => void;
    onFilterChange: <K extends keyof AuditLogFilters>(
        key: K,
        value: AuditLogFilters[K],
    ) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onClear: () => void;
};

export function AuditLogFiltersBar({
    filters,
    options,
    loading,
    onSearchChange,
    onFilterChange,
    onSubmit,
    onClear,
}: AuditLogFiltersProps) {
    const hasActiveFilters =
        filters.search.trim() !== '' ||
        filters.user_id !== 'all' ||
        filters.module !== 'all' ||
        filters.action_category !== 'all' ||
        filters.status !== 'all' ||
        filters.start_date !== '' ||
        filters.end_date !== '';

    return (
        <form
            onSubmit={onSubmit}
            className="grid gap-4 rounded-lg border bg-card p-4"
        >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormField id="audit-search" label="Search logs">
                    {(attributes) => (
                        <Input
                            {...attributes}
                            value={filters.search}
                            onChange={(event) =>
                                onSearchChange(event.currentTarget.value)
                            }
                            placeholder="Actor, action, resource, or summary"
                            type="search"
                        />
                    )}
                </FormField>

                <div className="grid min-w-0 gap-2">
                    <label
                        htmlFor="audit-user-filter"
                        className="text-sm font-medium"
                    >
                        User
                    </label>
                    <Select
                        value={filters.user_id}
                        onValueChange={(value) =>
                            onFilterChange('user_id', value)
                        }
                    >
                        <SelectTrigger
                            id="audit-user-filter"
                            className="w-full min-w-0 overflow-hidden [&_[data-slot=select-value]]:truncate"
                        >
                            <SelectValue placeholder="All users" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All users</SelectItem>
                            {options.actors.map((actor) => (
                                <SelectItem
                                    key={actor.id}
                                    value={String(actor.id)}
                                >
                                    {actor.name} ({actor.email})
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid min-w-0 gap-2">
                    <label
                        htmlFor="audit-module-filter"
                        className="text-sm font-medium"
                    >
                        Module
                    </label>
                    <Select
                        value={filters.module}
                        onValueChange={(value) =>
                            onFilterChange('module', value)
                        }
                    >
                        <SelectTrigger
                            id="audit-module-filter"
                            className="w-full min-w-0 overflow-hidden [&_[data-slot=select-value]]:truncate"
                        >
                            <SelectValue placeholder="All modules" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All modules</SelectItem>
                            {options.modules.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                    {item.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid min-w-0 gap-2">
                    <label
                        htmlFor="audit-category-filter"
                        className="text-sm font-medium"
                    >
                        Activity Type
                    </label>
                    <Select
                        value={filters.action_category}
                        onValueChange={(value) =>
                            onFilterChange('action_category', value)
                        }
                    >
                        <SelectTrigger
                            id="audit-category-filter"
                            className="w-full min-w-0 overflow-hidden [&_[data-slot=select-value]]:truncate"
                        >
                            <SelectValue placeholder="All activity types" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">
                                All activity types
                            </SelectItem>
                            {options.categories.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                    {item.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
                <div className="grid min-w-0 gap-2">
                    <label
                        htmlFor="audit-status-filter"
                        className="text-sm font-medium"
                    >
                        Outcome
                    </label>
                    <Select
                        value={filters.status}
                        onValueChange={(value) =>
                            onFilterChange('status', value)
                        }
                    >
                        <SelectTrigger
                            id="audit-status-filter"
                            className="w-full min-w-0 overflow-hidden [&_[data-slot=select-value]]:truncate"
                        >
                            <SelectValue placeholder="All outcomes" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All outcomes</SelectItem>
                            {options.statuses.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                    {item.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <FormField id="audit-start-date" label="From date">
                    {(attributes) => (
                        <Input
                            {...attributes}
                            type="date"
                            value={filters.start_date}
                            max={filters.end_date || undefined}
                            onChange={(event) =>
                                onFilterChange(
                                    'start_date',
                                    event.currentTarget.value,
                                )
                            }
                        />
                    )}
                </FormField>

                <FormField id="audit-end-date" label="To date">
                    {(attributes) => (
                        <Input
                            {...attributes}
                            type="date"
                            value={filters.end_date}
                            min={filters.start_date || undefined}
                            onChange={(event) =>
                                onFilterChange(
                                    'end_date',
                                    event.currentTarget.value,
                                )
                            }
                        />
                    )}
                </FormField>

                <div className="flex items-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClear}
                        disabled={loading || !hasActiveFilters}
                    >
                        Clear filters
                    </Button>
                </div>
            </div>
        </form>
    );
}
