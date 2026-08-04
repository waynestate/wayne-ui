<?php

declare(strict_types=1);

use WSU\WayneUi\Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test case
|--------------------------------------------------------------------------
|
| Feature and Unit tests run against a booted Testbench application with only
| the WayneUI provider registered.
|
| StandaloneTest.php, at the root of this directory, deliberately gets none of
| that. It covers php/standalone/wayne-ui.php, which has to work with no
| Composer, no autoloader and no framework at all. If any assertion in it ever
| needed a booted Laravel application to pass, the file it is testing would have
| stopped being framework-free and the audience it exists for would have quietly
| lost it again. Binding this test case to the whole directory would have hidden
| exactly that.
|
*/

uses(TestCase::class)->in(__DIR__.'/Feature', __DIR__.'/Unit');
