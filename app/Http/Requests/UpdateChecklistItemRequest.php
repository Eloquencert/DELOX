<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\ChecklistItem;
use Illuminate\Foundation\Http\FormRequest;

class UpdateChecklistItemRequest extends FormRequest
{
    /**
     * The assignee may tick items off, but only a project manager may reword them.
     */
    public function authorize(): bool
    {
        $item = $this->route('checklistItem');
        $ability = $this->has('title') ? 'update' : 'completeChecklist';

        return $item instanceof ChecklistItem
            && ($this->user()?->can($ability, $item->task) ?? false);
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'is_completed' => ['sometimes', 'required', 'boolean'],
        ];
    }
}
