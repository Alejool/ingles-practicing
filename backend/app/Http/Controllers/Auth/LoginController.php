<?php

namespace App\Http\Controllers\Auth;

use App\Http\Requests\LoginRequest;
use App\Http\Support\ApiJson;
use Ruta\Auth\Application\LoginWithPassword;
use Ruta\Auth\Application\RequestLoginLink;
use Symfony\Component\HttpFoundation\Response;

/**
 * `POST /api/auth/login`: entra con correo y contraseña.
 * Orden: 405 → `accounts_off` → cuerpo → `bad_email` → `bad_password` → límites →
 * `invalid_credentials` → `account_blocked`.
 */
final class LoginController
{
    public function __invoke(LoginRequest $request, RequestLoginLink $accounts, LoginWithPassword $useCase): Response
    {
        $request->assertMethod('POST');
        $accounts->assertAccountsEnabled();
        $session = $useCase->handle($request->toCommand());

        return ApiJson::json($request, ['token' => $session->token, 'user' => ['email' => $session->email]]);
    }
}
