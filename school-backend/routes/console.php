<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

use Illuminate\Support\Facades\Schedule;

Schedule::command('app:refresh-imou-cameras')->hourly();

// Send overdue fee reminders every morning at 9:00.
Schedule::command('fees:notify-overdue')->dailyAt('09:00');
