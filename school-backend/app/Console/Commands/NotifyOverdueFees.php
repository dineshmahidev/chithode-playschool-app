<?php

namespace App\Console\Commands;

use App\Services\OverdueFeeNotifier;
use Illuminate\Console\Command;

class NotifyOverdueFees extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'fees:notify-overdue {--limit=200 : Maximum number of overdue fee records to inspect}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Send push notifications for unpaid fees past their due date';

    /**
     * Execute the console command.
     */
    public function handle(OverdueFeeNotifier $notifier): int
    {
        $sent = $notifier->notify(false, (int) $this->option('limit'));

        $this->info("Overdue fee notifications sent: {$sent}");

        return self::SUCCESS;
    }
}
