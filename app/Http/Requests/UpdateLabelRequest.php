<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\Label;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLabelRequest extends FormRequest
{
    public function authorize(): bool
    {
        $label = $this->route('label');

        return $label instanceof Label
            && ($this->user()?->can('update', $label->project) ?? false);
    }

    public function rules(): array
    {
        /** @var Label $label */
        $label = $this->route('label');

        return [
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:50',
                Rule::unique('labels', 'name')
                    ->where('project_id', $label->project_id)
                    ->ignore($label),
            ],
            'color' => ['sometimes', 'required', Rule::in(Label::COLORS)],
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
