<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Events\LabelsChanged;
use App\Http\Requests\StoreLabelRequest;
use App\Http\Requests\UpdateLabelRequest;
use App\Models\Label;
use App\Models\Project;
use Illuminate\Http\JsonResponse;

class LabelController extends Controller
{
    public function store(StoreLabelRequest $request, Project $project): JsonResponse
    {
        $project->labels()->create($request->validated());

        return $this->broadcastLabels($project, 201);
    }

    public function update(UpdateLabelRequest $request, Label $label): JsonResponse
    {
        $label->update($request->validated());

        return $this->broadcastLabels($label->project);
    }

    public function destroy(Label $label): JsonResponse
    {
        $this->authorize('update', $label->project);

        $label->delete();

        return $this->broadcastLabels($label->project);
    }

    private function broadcastLabels(Project $project, int $status = 200): JsonResponse
    {
        $labels = $project->labels()->get(['id', 'name', 'color']);

        broadcast(new LabelsChanged((int) $project->getKey(), $labels))->toOthers();

        return response()->json(['labels' => $labels], $status);
    }
}
