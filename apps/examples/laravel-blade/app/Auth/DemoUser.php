<?php

declare(strict_types=1);

namespace App\Auth;

use Illuminate\Contracts\Auth\Authenticatable;

/**
 * The signed-in person, without a database.
 *
 * A WSU application behind AccessID gets its user from single sign-on, not from
 * a users table, so the example does the same thing: a plain object handed to
 * the guard for the duration of the request. There is no migration to run and
 * no seeded password to leak into version control.
 *
 * The property is called `accessid` on purpose. `config('wayne-ui.user.attributes')`
 * tries accessid, access_id, username, email and name in that order, and the bar
 * shows the first one present, because the AccessID is what people cross-reference
 * between systems.
 */
final class DemoUser implements Authenticatable
{
    public function __construct(
        public string $accessid = 'ee6515',
        public string $name = 'Erin Ellis',
        public string $email = 'ee6515@wayne.edu',
    ) {}

    public function getAuthIdentifierName(): string
    {
        return 'accessid';
    }

    public function getAuthIdentifier(): string
    {
        return $this->accessid;
    }

    public function getAuthPasswordName(): string
    {
        return 'password';
    }

    public function getAuthPassword(): string
    {
        return '';
    }

    public function getRememberToken(): string
    {
        return '';
    }

    public function setRememberToken($value): void
    {
        //
    }

    public function getRememberTokenName(): string
    {
        return '';
    }
}
