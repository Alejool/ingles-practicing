<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateProfileRequest;
use App\Http\Support\ApiJson;
use App\Http\Support\ClientContext;
use Ruta\Auth\Application\ResolveSession;
use Ruta\Profile\Application\GetProfile;
use Ruta\Profile\Application\SaveProfile;
use Symfony\Component\HttpFoundation\Response;

/**
 * `/api/profile` (solo Laravel): GET lee y PUT guarda el perfil del usuario de la
 * sesión. La sesión va antes que el 405 y que el cuerpo, como en /api/progress.
 */
final class ProfileController
{
    public function __invoke(UpdateProfileRequest $request, ResolveSession $session, GetProfile $get, SaveProfile $save): Response
    {
        $user = $session->require(ClientContext::bearer($request));

        if ($request->isMethod('GET')) {
            return ApiJson::json($request, ['profile' => $get->handle($user)?->toArray()]);
        }
        $request->assertMethod('PUT');

        return ApiJson::json($request, ['profile' => $save->handle($user, $request->toProfile())->toArray()]);
    }
}
