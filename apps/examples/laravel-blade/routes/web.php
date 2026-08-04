<?php

declare(strict_types=1);

use App\Http\Controllers\CourseCatalogController;
use App\Http\Controllers\CourseRegistrationController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Two routes, because WayneUI has two templates
|--------------------------------------------------------------------------
|
|   /          internal application   compact bar, WSU shield, full-bleed
|   /catalog   publicly reachable     official wayne.edu masthead and footer
|
| Both are application templates. The difference is who can reach them, and
| therefore how much university identity they carry, not what they are for.
|
| POST /override exists so the form on / has a real server to fail against. The
| WayneUI form components read Laravel's error bag themselves, so a redirect
| back with errors is all it takes to get the message, the aria-describedby
| wiring and the error summary.
|
*/

Route::get('/', [CourseRegistrationController::class, 'index'])->name('registration.index');
Route::post('/override', [CourseRegistrationController::class, 'store'])->name('registration.override');

Route::get('/catalog', [CourseCatalogController::class, 'index'])->name('catalog.index');
