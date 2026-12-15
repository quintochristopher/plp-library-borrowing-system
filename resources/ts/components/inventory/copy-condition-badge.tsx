import { Badge } from '@/components/ui/badge';
import type { BookCondition } from '@/types/borrowing';
import { copyConditionLabels } from '@/types/inventory';

// F26/F27: Read the condition stored by the server. Condition entry belongs
// to the existing circulation return form.
export function CopyConditionBadge({
    condition,
}: {
    condition: BookCondition;
}) {
    return <Badge variant="outline">{copyConditionLabels[condition]}</Badge>;
}
