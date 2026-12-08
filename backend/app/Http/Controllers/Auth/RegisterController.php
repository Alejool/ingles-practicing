<?php

namespace App\Http\Controllers\Auth;

use App\Http\Requests\RegisterRequest;
use App\Http\Support\ApiJson;
use Ruta\Auth\Application\RegisterWithPassword;
use Ruta\Auth\Application\RequestLoginLink;
use Symfony\Component\HttpFoundation\Response;

/**
 * `POST /api/auth/register`: crea la cuenta con contraseña y abre sesión.
 * Orden: 405 → `accounts_off` → cuerpo → `bad_email` → `bad_password` → límite → `email_taken`.
 */
final class RegisterController
{
    public function __invoke(RegisterRequest $request, RequestLoginLink $accounts, RegisterWithPassword $useCase): Response
    {
        $request->assertMethod('POST');
        $accounts->assertAccountsEnabled();
        $session = $useCase->handle($request->toCommand());

        return ApiJson::json($request, ['token' => $session->token, 'user' => ['email' => $session->email]]);
    }
}
