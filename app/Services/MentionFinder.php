<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;

class MentionFinder
{
    /**
     * Finds the workspace members whose full name follows an @ in the text.
     *
     * @return Collection<int, User>
     */
    public function find(string $text, Workspace $workspace): Collection
    {
        if (! str_contains($text, '@')) {
            return new Collection;
        }

        $members = $workspace->users()->get();
        $names = $members->pluck('name')
            ->filter()
            ->sortByDesc(fn (string $name): int => mb_strlen($name))
            ->map(fn (string $name): string => preg_quote($name, '/'))
            ->implode('|');

        // Longer names come first, so "@Anna Maria" does not also mention "Anna".
        preg_match_all("/(?<![\p{L}\p{N}_])@({$names})(?![\p{L}\p{N}_])/iu", $text, $matches);
        $mentioned = array_map(Str::lower(...), $matches[1]);

        return $members
            ->filter(fn (User $member): bool => in_array(Str::lower($member->name), $mentioned, true))
            ->values();
    }
}
