<?php

declare(strict_types=1);

namespace App\Http\Controllers\Concerns;

use Illuminate\Database\Eloquent\Relations\HasMany;

trait ResolvesNeighborPositions
{
    /**
     * Resolve the positions currently surrounding the requested slot. Call this while
     * holding a lock on the parent row: the client's neighbors may already be stale.
     *
     * @return array{0: string|null, 1: string|null}
     */
    private function neighborPositions(HasMany $siblings, ?int $previousId, ?int $nextId): array
    {
        if ($previousId !== null) {
            $previousPosition = $siblings->clone()->whereKey($previousId)->value('position');
            abort_if($previousPosition === null, 422, __('app.errors.stale_position'));

            return [
                $previousPosition,
                $siblings->clone()->where('position', '>', $previousPosition)->min('position'),
            ];
        }

        if ($nextId !== null) {
            $nextPosition = $siblings->clone()->whereKey($nextId)->value('position');
            abort_if($nextPosition === null, 422, __('app.errors.stale_position'));

            return [
                $siblings->clone()->where('position', '<', $nextPosition)->max('position'),
                $nextPosition,
            ];
        }

        return [$siblings->clone()->max('position'), null];
    }
}
