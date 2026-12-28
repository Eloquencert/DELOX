<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\Label;
use App\Models\Project;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLabelRequest extends FormRequest
{
    public function authorize(): bool
    {
        $project = $this->route('project');

        return $project instanceof Project
            && ($this->user()?->can('update', $project) ?? false);
    }

    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');

        return [
            'name' => [
                'required',
                'string',
                'max:50',
                Rule::unique('labels', 'name')->where('project_id', $project->getKey()),
            ],
            'color' => ['required', Rule::in(Label::COLORS)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['name.unique' => __('app.errors.label_exists')];
    }
}
